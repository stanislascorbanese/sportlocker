import { randomUUID } from 'node:crypto'
import { eq } from 'drizzle-orm'
import Stripe from 'stripe'

import { env } from '../config/env.js'
import { db } from '../db/client.js'
import { users } from '../db/schema.js'
import { requireStripe } from './stripe.js'

/**
 * La carte enregistrée et les débits du libre-service.
 *
 * Décision du 18/09 : une carte enregistrée une fois (SetupIntent, 3-D Secure
 * au moment de l'enregistrer), puis des débits hors session — le tarif à
 * l'emprunt, la caution seulement si l'article ne revient pas. Rien n'est gelé
 * sur le compte du vacancier tant qu'il rend ce qu'il emprunte.
 *
 * Deux fournisseurs, comme pour les locations : `stripe` en production,
 * `simulate` partout ailleurs (PAYMENTS_PROVIDER). En simulé, la carte se
 * « confirme » sans étape bancaire, et un débit réussit toujours — sauf pour
 * la carte dont les quatre derniers chiffres sont 0341, le numéro de test
 * Stripe « refusée », pour que les écrans d'échec puissent être exercés.
 */

export const CARTE_SIMULEE_REFUSEE = '0341'

export interface CarteEnregistree {
  brand: string
  last4: string
}

export interface CarteASaisir {
  provider: 'stripe' | 'simulate'
  setupIntentId: string
  clientSecret: string | null
}

export type ResultatDebit =
  | { ok: true; paymentIntentId: string }
  | { ok: false; code: string; message: string }

interface UtilisateurCarte {
  id: string
  email: string
  displayName: string | null
  stripeCustomerId: string | null
  stripePaymentMethodId: string | null
  cardLast4: string | null
}

async function chargerUtilisateur(userId: string): Promise<UtilisateurCarte | null> {
  const [u] = await db
    .select({
      id: users.id,
      email: users.email,
      displayName: users.displayName,
      stripeCustomerId: users.stripeCustomerId,
      stripePaymentMethodId: users.stripePaymentMethodId,
      cardLast4: users.cardLast4,
    })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1)
  return u ?? null
}

/** Le client Stripe du vacancier, créé au premier besoin. */
async function clientStripe(stripe: Stripe, u: UtilisateurCarte): Promise<string> {
  if (u.stripeCustomerId) return u.stripeCustomerId
  const customer = await stripe.customers.create(
    { email: u.email, ...(u.displayName ? { name: u.displayName } : {}), metadata: { userId: u.id } },
    { idempotencyKey: `customer_${u.id}` },
  )
  await db
    .update(users)
    .set({ stripeCustomerId: customer.id, updatedAt: new Date() })
    .where(eq(users.id, u.id))
  return customer.id
}

/**
 * Prépare l'enregistrement d'une carte : un SetupIntent à confirmer côté
 * client (Stripe Elements), avec 3-D Secure si l'émetteur l'exige.
 */
export async function demanderCarte(userId: string): Promise<CarteASaisir> {
  const u = await chargerUtilisateur(userId)
  if (!u) throw new Error('user_not_found')

  if (env.PAYMENTS_PROVIDER === 'simulate') {
    return { provider: 'simulate', setupIntentId: `seti_sim_${randomUUID()}`, clientSecret: null }
  }

  /* v8 ignore start — appels Stripe réels, couverts en test manuel avec une clé sk_test */
  const stripe = requireStripe()
  const customer = await clientStripe(stripe, u)
  const intent = await stripe.setupIntents.create({
    customer,
    usage: 'off_session',
    payment_method_types: ['card'],
    metadata: { userId: u.id },
  })
  return { provider: 'stripe', setupIntentId: intent.id, clientSecret: intent.client_secret }
  /* v8 ignore stop */
}

/**
 * Après confirmation côté client : relit le SetupIntent, vérifie qu'il est
 * bien réussi et qu'il appartient à ce client, puis retient le moyen de
 * paiement. En simulé, `seti_sim_<last4>_…` permet de choisir la carte —
 * dont la carte refusée.
 */
export async function confirmerCarte(
  userId: string,
  setupIntentId: string,
): Promise<CarteEnregistree | null> {
  const u = await chargerUtilisateur(userId)
  if (!u) throw new Error('user_not_found')

  let carte: CarteEnregistree
  let paymentMethodId: string

  if (env.PAYMENTS_PROVIDER === 'simulate') {
    if (!setupIntentId.startsWith('seti_sim_')) return null
    const last4 = /^seti_sim_(\d{4})_/.exec(setupIntentId)?.[1] ?? '4242'
    carte = { brand: 'visa', last4 }
    paymentMethodId = `pm_sim_${last4}`
  } else {
    /* v8 ignore start */
    const stripe = requireStripe()
    const intent = await stripe.setupIntents.retrieve(setupIntentId, { expand: ['payment_method'] })
    if (intent.status !== 'succeeded') return null
    if (!u.stripeCustomerId || intent.customer !== u.stripeCustomerId) return null
    const pm = intent.payment_method
    if (!pm || typeof pm === 'string' || !pm.card) return null
    carte = { brand: pm.card.brand, last4: pm.card.last4 }
    paymentMethodId = pm.id
    /* v8 ignore stop */
  }

  await db
    .update(users)
    .set({
      stripePaymentMethodId: paymentMethodId,
      cardBrand: carte.brand,
      cardLast4: carte.last4,
      cardSavedAt: new Date(),
      updatedAt: new Date(),
    })
    .where(eq(users.id, u.id))

  return carte
}

export interface DemandeDebit {
  userId: string
  amountCents: number
  /** Ce que le vacancier lira sur son relevé. */
  description: string
  /** Clé d'idempotence : un même emprunt ne débite jamais deux fois. */
  idempotencyKey: string
  /** Compte Connect de l'établissement, pour le tarif ; absent pour la caution. */
  destinationAccountId?: string | null
  metadata?: Record<string, string>
}

/**
 * Débite la carte enregistrée, hors session. Ne lève pas pour un refus :
 * l'appelant décide quoi en faire (refuser l'emprunt, marquer la caution en
 * échec). Lève seulement si l'utilisateur n'a pas de carte.
 */
export async function debiter(demande: DemandeDebit): Promise<ResultatDebit> {
  const u = await chargerUtilisateur(demande.userId)
  if (!u) throw new Error('user_not_found')
  if (!u.stripePaymentMethodId) throw new Error('card_required')

  if (env.PAYMENTS_PROVIDER === 'simulate') {
    if (u.cardLast4 === CARTE_SIMULEE_REFUSEE) {
      return { ok: false, code: 'card_declined', message: 'Carte refusée (simulation).' }
    }
    return { ok: true, paymentIntentId: `pi_sim_${randomUUID()}` }
  }

  /* v8 ignore start */
  const stripe = requireStripe()
  try {
    const intent = await stripe.paymentIntents.create(
      {
        amount: demande.amountCents,
        currency: 'eur',
        ...(u.stripeCustomerId ? { customer: u.stripeCustomerId } : {}),
        payment_method: u.stripePaymentMethodId,
        off_session: true,
        confirm: true,
        description: demande.description,
        metadata: { userId: u.id, ...(demande.metadata ?? {}) },
        ...(demande.destinationAccountId
          ? { transfer_data: { destination: demande.destinationAccountId } }
          : {}),
      },
      { idempotencyKey: demande.idempotencyKey },
    )
    if (intent.status === 'succeeded') return { ok: true, paymentIntentId: intent.id }
    return { ok: false, code: intent.status, message: `Paiement non abouti (${intent.status}).` }
  } catch (err) {
    if (err instanceof Stripe.errors.StripeCardError) {
      return { ok: false, code: err.code ?? 'card_declined', message: err.message }
    }
    throw err
  }
  /* v8 ignore stop */
}
