/**
 * Parcours vacancier — les cinq routes de `docs/API-VACANCIER.md`.
 *
 * Ce sont les seules routes du produit qu'un client final touche, et elles
 * n'ont ni compte, ni mot de passe, ni paiement. Ce qui fait foi est le couple
 * (numéro de séjour, nom de famille), que le camping a vérifié au check-in
 * pièce d'identité en main. On s'appuie sur cette vérification-là plutôt que
 * d'en inventer une deuxième.
 *
 * Le `stayId` renvoyé par /identify n'est pas un secret fort et n'a pas à
 * l'être : le seul pouvoir qu'il confère est d'ouvrir un casier de matériel de
 * sport, devant lequel il faut physiquement se trouver. Il est court (30 min),
 * lié à la borne, et meurt avec le séjour.
 *
 * Le serveur ne renvoie jamais de message utilisateur — seulement un code.
 * Les libellés français vivent dans l'app (apps/citizen/src/lib/contract.ts),
 * ce qui évite d'avoir deux endroits où corriger une tournure.
 */
import { randomUUID } from 'node:crypto'
import { and, eq, isNull, sql } from 'drizzle-orm'
import type { FastifyInstance, FastifyRequest } from 'fastify'
import { z } from 'zod'

import {
  Carte,
  CarteASaisir,
  Compte,
  Identity,
  Kiosk,
  Loan,
  PreuvePresence,
  RAYON_PRESENCE_M,
  ReturnResult,
} from '@sportlocker/types'

import { db } from '../db/client.js'
import {
  communes,
  distributors,
  itemTypes,
  items,
  loans,
  lockers,
  stays,
  users,
} from '../db/schema.js'
import { confirmerCarte, debiter, demanderCarte } from '../lib/caution.js'
import { signDeviceToken, verifyDeviceToken } from '../lib/jwt-device.js'
import { kindOf, normalizeName } from '../lib/item-kind.js'
import { LockerStuckError, openLocker } from '../lib/locker-open.js'

/** Durée de vie du `stayId` : le temps de choisir un ballon, pas davantage. */
const STAY_TOKEN_TTL_SEC = 30 * 60

/**
 * Pictogramme affiché par l'app. Il ne pilote que le dessin, jamais une règle
 * métier : un type inconnu tombe sur `autre` et reste empruntable.
 */

const err = <T extends string>(code: T) => z.object({ error: z.literal(code) })

/** Claims du `stayId`. Il est lié à une borne : il ne vaut pas ailleurs. */
interface StayTokenClaims {
  stayId: string
  distributorId: string
}

async function signStayToken(claims: StayTokenClaims): Promise<string> {
  // On réutilise la signature device : même secret, même vérification, et une
  // audience déjà comprise par le reste du code. Les champs sont détournés de
  // leur nom d'origine, d'où ce commentaire plutôt qu'un troisième schéma JWT.
  return signDeviceToken(
    { reservationId: claims.stayId, lockerId: claims.stayId, distributorId: claims.distributorId },
    STAY_TOKEN_TTL_SEC,
  )
}

async function readStayToken(token: string): Promise<StayTokenClaims | null> {
  try {
    const payload = await verifyDeviceToken(token)
    return { stayId: payload.reservationId, distributorId: payload.distributorId }
  } catch {
    return null
  }
}

/**
 * Le compte connecté, s'il y en a un : `Authorization: Bearer <session>`, le
 * jeton de session émis par POST /v1/auth/register. Null sinon — les routes
 * du parcours par séjour n'en ont pas besoin, celles du libre-service oui.
 */
async function lireCompte(req: FastifyRequest): Promise<string | null> {
  if (!req.headers.authorization) return null
  try {
    await req.jwtVerify()
    return req.user.sub
  } catch {
    return null
  }
}

/** Distance à vol d'oiseau, en mètres (haversine). */
function distanceM(a: { latitude: number; longitude: number }, b: { latitude: number; longitude: number }): number {
  const R = 6_371_000
  const rad = (deg: number) => (deg * Math.PI) / 180
  const dLat = rad(b.latitude - a.latitude)
  const dLon = rad(b.longitude - a.longitude)
  const h = Math.sin(dLat / 2) ** 2
    + Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.sin(dLon / 2) ** 2
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)))
}

/** La carte enregistrée d'un compte, telle qu'on l'affiche. */
async function carteDe(userId: string): Promise<z.infer<typeof Carte> | null> {
  const [u] = await db
    .select({ brand: users.cardBrand, last4: users.cardLast4, pm: users.stripePaymentMethodId })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1)
  if (!u || !u.pm || !u.brand || !u.last4) return null
  return { brand: u.brand, last4: u.last4 }
}

/** Le format d'emprunt renvoyé par trois routes sur cinq. */
async function loadLoanView(loanId: string): Promise<z.infer<typeof Loan> | null> {
  const [row] = await db
    .select({
      id: loans.id,
      borrowedAt: loans.borrowedAt,
      returnedAt: loans.returnedAt,
      position: lockers.position,
      typeName: itemTypes.name,
      typeSlug: itemTypes.slug,
      serial: distributors.serialNumber,
      siteName: distributors.name,
    })
    .from(loans)
    .innerJoin(lockers, eq(lockers.id, loans.lockerId))
    .innerJoin(items, eq(items.id, loans.itemId))
    .innerJoin(itemTypes, eq(itemTypes.id, items.itemTypeId))
    .innerJoin(distributors, eq(distributors.id, loans.distributorId))
    .where(eq(loans.id, loanId))
    .limit(1)

  if (!row || row.returnedAt !== null) return null

  return {
    id: row.id,
    itemLabel: row.typeName,
    kind: kindOf(row.typeSlug, row.typeName),
    // Le numéro peint sur la porte, pas la position en base : les casiers sont
    // stockés en 0..N-1 et étiquetés 1..N sur la machine.
    lockerNumber: row.position + 1,
    borrowedAt: row.borrowedAt.toISOString(),
    serial: row.serial,
    siteName: row.siteName,
  }
}

export async function kioskRoutes(app: FastifyInstance): Promise<void> {
  // ─── GET /:serial ────────────────────────────────────────────────────────
  app.get('/:serial', {
    schema: {
      tags: ['Kiosk'],
      summary: 'État public d\'une borne — ce qu\'elle contient, en un coup d\'œil.',
      params: z.object({ serial: z.string().min(1) }),
      response: { 200: Kiosk, 404: err('kiosk_not_found') },
    },
  }, async (req, reply) => {
    const { serial } = req.params as { serial: string }

    const [kiosk] = await db
      .select({
        id: distributors.id,
        serial: distributors.serialNumber,
        name: distributors.name,
        // Le régime, le tarif et le délai sont ceux de l'établissement : la
        // borne n'a pas de réglage à elle (décision du 15/09, point 6).
        regime: communes.accessRegime,
        feeCents: communes.loanFeeCents,
        chargeDelayHours: communes.chargeDelayHours,
      })
      .from(distributors)
      .innerJoin(communes, eq(communes.id, distributors.communeId))
      .where(eq(distributors.serialNumber, serial))
      .limit(1)

    if (!kiosk) return reply.code(404).send({ error: 'kiosk_not_found' as const })

    // Un type d'article présent dans au moins un casier de cette borne, avec le
    // nombre d'exemplaires réellement posés. Les types à 0 sont renvoyés quand
    // même : l'app les grise, ce qui vaut mieux que de laisser croire qu'ils
    // n'existent pas — un vacancier qui ne voit pas « raquette » suppose que la
    // borne n'en propose pas, et n'y revient pas.
    const rows = await db
      .select({
        itemTypeId: itemTypes.id,
        label: itemTypes.name,
        slug: itemTypes.slug,
        cautionCents: itemTypes.cautionCents,
        available: sql<number>`count(${items.id})::int`,
      })
      .from(itemTypes)
      .leftJoin(
        items,
        and(
          eq(items.itemTypeId, itemTypes.id),
          sql`${items.currentLockerId} IN (SELECT id FROM lockers WHERE distributor_id = ${kiosk.id})`,
        ),
      )
      .groupBy(itemTypes.id, itemTypes.name, itemTypes.slug, itemTypes.cautionCents)
      .orderBy(itemTypes.name)

    return {
      serial: kiosk.serial,
      siteName: kiosk.name,
      regime: kiosk.regime,
      feeCents: kiosk.feeCents,
      chargeDelayHours: kiosk.chargeDelayHours,
      items: rows.map((r) => ({
        itemTypeId: r.itemTypeId,
        label: r.label,
        kind: kindOf(r.slug, r.label),
        available: r.available,
        cautionCents: r.cautionCents,
      })),
    }
  })

  // ─── POST /:serial/identify ──────────────────────────────────────────────
  app.post('/:serial/identify', {
    config: {
      // Un numéro d'emplacement se devine en trois chiffres. La limite est par
      // IP et volontairement basse : un vacancier légitime s'identifie une fois
      // par emprunt, pas vingt fois par minute.
      rateLimit: { max: 10, timeWindow: '1 minute' },
    },
    schema: {
      tags: ['Kiosk'],
      summary: 'Échange (numéro de séjour, nom) contre un stayId de courte durée.',
      params: z.object({ serial: z.string().min(1) }),
      body: z.object({
        stayRef: z.string().min(1).max(32),
        lastName: z.string().min(1).max(120),
      }),
      response: {
        200: Identity,
        404: err('stay_not_found'),
      },
    },
  }, async (req, reply) => {
    const { serial } = req.params as { serial: string }
    const { stayRef, lastName } = req.body as { stayRef: string; lastName: string }

    const [kiosk] = await db
      .select({ id: distributors.id, communeId: distributors.communeId })
      .from(distributors)
      .where(eq(distributors.serialNumber, serial))
      .limit(1)

    if (!kiosk) return reply.code(404).send({ error: 'kiosk_not_found' as const })

    // On filtre en SQL sur la référence (indexée), et on compare le nom en
    // mémoire : la normalisation accents/apostrophes est plus lisible en JS
    // qu'en SQL, et il n'y a jamais qu'une poignée de lignes par référence.
    const today = new Date().toISOString().slice(0, 10)
    const candidates = await db
      .select({
        id: stays.id,
        lastName: stays.lastName,
        firstName: stays.firstName,
      })
      .from(stays)
      .where(and(
        eq(stays.communeId, kiosk.communeId),
        eq(stays.stayRef, stayRef.trim()),
        // Séjour encore en cours : un client parti ne rouvre plus de casier.
        sql`${stays.departsOn} >= ${today}`,
        sql`${stays.arrivesOn} <= ${today}`,
      ))

    const wanted = normalizeName(lastName)
    const stay = candidates.find((c) => normalizeName(c.lastName) === wanted)
    if (!stay) return reply.code(404).send({ error: 'stay_not_found' as const })

    const [live] = await db
      .select({ id: loans.id })
      .from(loans)
      .where(and(eq(loans.stayId, stay.id), isNull(loans.returnedAt)))
      .limit(1)

    return {
      stayId: await signStayToken({ stayId: stay.id, distributorId: kiosk.id }),
      guestName: [stay.firstName, stay.lastName].filter(Boolean).join(' '),
      activeLoan: live ? await loadLoanView(live.id) : null,
    }
  })

  // ─── Libre-service : le compte ───────────────────────────────────────────
  //
  // Trois routes qui supposent un compte connecté. Elles ne remplacent pas le
  // parcours par séjour, elles s'ajoutent : c'est le régime de l'établissement
  // (GET /:serial → regime) qui dit à l'app lequel proposer.

  app.get('/me', {
    schema: {
      tags: ['Kiosk'],
      summary: 'Le compte connecté : carte enregistrée et emprunt en cours.',
      security: [{ bearerAuth: [] }],
      response: { 200: Compte, 401: err('account_required') },
    },
  }, async (req, reply) => {
    const userId = await lireCompte(req)
    if (!userId) return reply.code(401).send({ error: 'account_required' as const })

    const [u] = await db
      .select({ email: users.email, displayName: users.displayName })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1)
    if (!u) return reply.code(401).send({ error: 'account_required' as const })

    const [live] = await db
      .select({ id: loans.id })
      .from(loans)
      .where(and(eq(loans.userId, userId), isNull(loans.returnedAt)))
      .limit(1)

    return {
      email: u.email,
      displayName: u.displayName,
      carte: await carteDe(userId),
      activeLoan: live ? await loadLoanView(live.id) : null,
    }
  })

  app.post('/me/carte', {
    config: { rateLimit: { max: 10, timeWindow: '1 minute' } },
    schema: {
      tags: ['Kiosk'],
      summary: 'Prépare l\'enregistrement d\'une carte (SetupIntent Stripe).',
      security: [{ bearerAuth: [] }],
      response: { 200: CarteASaisir, 401: err('account_required') },
    },
  }, async (req, reply) => {
    const userId = await lireCompte(req)
    if (!userId) return reply.code(401).send({ error: 'account_required' as const })
    return demanderCarte(userId)
  })

  app.post('/me/carte/confirmer', {
    config: { rateLimit: { max: 10, timeWindow: '1 minute' } },
    schema: {
      tags: ['Kiosk'],
      summary: 'Retient la carte une fois le SetupIntent confirmé côté client.',
      security: [{ bearerAuth: [] }],
      body: z.object({ setupIntentId: z.string().min(1).max(255) }),
      response: { 200: Carte, 401: err('account_required'), 402: err('card_not_saved') },
    },
  }, async (req, reply) => {
    const userId = await lireCompte(req)
    if (!userId) return reply.code(401).send({ error: 'account_required' as const })
    const { setupIntentId } = req.body as { setupIntentId: string }
    const carte = await confirmerCarte(userId, setupIntentId)
    if (!carte) return reply.code(402).send({ error: 'card_not_saved' as const })
    return carte
  })

  // ─── POST /:serial/loans ─────────────────────────────────────────────────
  //
  // Deux façons d'être quelqu'un devant la borne :
  //   - un `stayId` (parcours par séjour, régime « clients ») ;
  //   - un compte connecté (libre-service, régime « ouvert »), avec une preuve
  //     de présence — le secret du QR ou une position à moins de 150 m — et
  //     une carte enregistrée pour la caution.
  app.post('/:serial/loans', {
    schema: {
      tags: ['Kiosk'],
      summary: 'Ouvre un casier contenant l\'article demandé et enregistre l\'emprunt.',
      params: z.object({ serial: z.string().min(1) }),
      body: z.object({
        stayId: z.string().min(1).optional(),
        itemTypeId: z.string().uuid(),
        preuve: PreuvePresence.optional(),
      }),
      response: {
        200: Loan,
        401: z.union([err('stay_not_found'), err('account_required')]),
        402: z.union([err('card_required'), err('payment_failed')]),
        403: z.union([err('regime_clients'), err('presence_required')]),
        404: err('kiosk_not_found'),
        409: z.union([err('item_unavailable'), err('loan_already_active')]),
        502: err('locker_stuck'),
        503: err('payment_unavailable'),
      },
    },
  }, async (req, reply) => {
    const { serial } = req.params as { serial: string }
    const { stayId, itemTypeId, preuve } = req.body as {
      stayId?: string
      itemTypeId: string
      preuve?: z.infer<typeof PreuvePresence>
    }

    const [kiosk] = await db
      .select({
        id: distributors.id,
        communeId: distributors.communeId,
        name: distributors.name,
        latitude: distributors.latitude,
        longitude: distributors.longitude,
        qrSecret: distributors.qrSecret,
        regime: communes.accessRegime,
        feeCents: communes.loanFeeCents,
        chargeDelayHours: communes.chargeDelayHours,
        connectAccountId: communes.stripeConnectAccountId,
        connectChargesEnabled: communes.stripeConnectChargesEnabled,
      })
      .from(distributors)
      .innerJoin(communes, eq(communes.id, distributors.communeId))
      .where(eq(distributors.serialNumber, serial))
      .limit(1)

    if (!kiosk) return reply.code(404).send({ error: 'kiosk_not_found' as const })

    // Qui emprunte : un séjour, ou un compte.
    let porteur: { stayId: string; userId: null } | { stayId: null; userId: string }
    let presenceProof: 'stay' | 'qr' | 'position' = 'stay'

    if (stayId) {
      const claims = await readStayToken(stayId)
      if (!claims) return reply.code(401).send({ error: 'stay_not_found' as const })
      // Le jeton vaut pour la borne devant laquelle il a été obtenu.
      if (kiosk.id !== claims.distributorId) {
        return reply.code(401).send({ error: 'stay_not_found' as const })
      }
      porteur = { stayId: claims.stayId, userId: null }
    } else {
      const userId = await lireCompte(req)
      if (!userId) return reply.code(401).send({ error: 'account_required' as const })
      if (kiosk.regime !== 'ouvert') return reply.code(403).send({ error: 'regime_clients' as const })
      if (!(await carteDe(userId))) return reply.code(402).send({ error: 'card_required' as const })

      // La preuve de présence : le QR d'abord, la position sinon.
      if (preuve?.qrSecret && preuve.qrSecret === kiosk.qrSecret) {
        presenceProof = 'qr'
      } else if (
        preuve?.position
        && kiosk.latitude !== null && kiosk.longitude !== null
        && distanceM(preuve.position, { latitude: kiosk.latitude, longitude: kiosk.longitude }) <= RAYON_PRESENCE_M
      ) {
        presenceProof = 'position'
      } else {
        return reply.code(403).send({ error: 'presence_required' as const })
      }
      porteur = { stayId: null, userId }
    }

    const [live] = await db
      .select({ id: loans.id })
      .from(loans)
      .where(and(
        porteur.stayId !== null ? eq(loans.stayId, porteur.stayId) : eq(loans.userId, porteur.userId),
        isNull(loans.returnedAt),
      ))
      .limit(1)

    if (live) return reply.code(409).send({ error: 'loan_already_active' as const })

    // Un casier de cette borne qui contient un exemplaire du type demandé, et
    // dont l'exemplaire n'est pas déjà dehors.
    const [candidate] = await db
      .select({ lockerId: lockers.id, itemId: items.id, cautionCents: itemTypes.cautionCents })
      .from(lockers)
      .innerJoin(items, eq(items.id, lockers.currentItemId))
      .innerJoin(itemTypes, eq(itemTypes.id, items.itemTypeId))
      .where(and(
        eq(lockers.distributorId, kiosk.id),
        eq(items.itemTypeId, itemTypeId),
        eq(lockers.state, 'idle'),
        sql`NOT EXISTS (SELECT 1 FROM loans l WHERE l.item_id = ${items.id} AND l.returned_at IS NULL)`,
      ))
      .limit(1)

    if (!candidate) return reply.code(409).send({ error: 'item_unavailable' as const })

    // L'identifiant de l'emprunt est tiré avant l'ouverture : il voyage dans le
    // jeton envoyé à la borne, et l'événement de confirmation le renvoie. On
    // n'insère la ligne qu'une fois la porte ouverte — un emprunt enregistré
    // pour une porte restée close ferait porter au vacancier une dette qu'il
    // n'a pas contractée.
    const loanId = randomUUID()

    // Libre-service : le tarif se paie avant que la porte s'ouvre, avec la
    // carte enregistrée. Un refus arrête tout ici — rien n'est sorti, rien
    // n'est dû. La caution, elle, n'est débitée qu'après le délai (cf. la
    // tâche caution-debits) : on ne fait que la figer.
    let feePaymentIntentId: string | null = null
    if (porteur.userId && kiosk.feeCents > 0) {
      if (!kiosk.connectAccountId || !kiosk.connectChargesEnabled) {
        return reply.code(503).send({ error: 'payment_unavailable' as const })
      }
      const paiement = await debiter({
        userId: porteur.userId,
        amountCents: kiosk.feeCents,
        description: `SportLocker — emprunt à ${kiosk.name}`,
        idempotencyKey: `fee_${loanId}`,
        destinationAccountId: kiosk.connectAccountId,
        metadata: { loanId, distributorId: kiosk.id, kind: 'fee' },
      })
      if (!paiement.ok) {
        req.log.info({ loanId, code: paiement.code }, 'kiosk: tarif refusé, emprunt annulé')
        return reply.code(402).send({ error: 'payment_failed' as const })
      }
      feePaymentIntentId = paiement.paymentIntentId
    }

    try {
      await openLocker({
        client: app.mqttSubscriber,
        distributorId: kiosk.id,
        lockerId: candidate.lockerId,
        openingId: loanId,
      })
    } catch (e) {
      if (e instanceof LockerStuckError) {
        return reply.code(502).send({ error: 'locker_stuck' as const })
      }
      throw e
    }

    const cautionCents = porteur.userId ? candidate.cautionCents : 0
    const now = new Date()
    try {
      await db.insert(loans).values({
        id: loanId,
        stayId: porteur.stayId,
        userId: porteur.userId,
        distributorId: kiosk.id,
        lockerId: candidate.lockerId,
        itemId: candidate.itemId,
        presenceProof,
        cautionCents,
        feeCents: porteur.userId ? kiosk.feeCents : 0,
        feePaymentIntentId,
        // Une caution à 0 n'a rien à débiter : pas d'échéance, pas de rappel.
        chargeDueAt: cautionCents > 0
          ? new Date(now.getTime() + kiosk.chargeDelayHours * 3_600_000)
          : null,
        chargeStatus: cautionCents > 0 ? 'scheduled' : 'none',
      })
    } catch {
      // L'index unique partiel a tranché : deux requêtes simultanées pour le
      // même séjour, ou le même article. Le premier a gagné.
      return reply.code(409).send({ error: 'loan_already_active' as const })
    }

    await db
      .update(lockers)
      .set({ state: 'active', currentItemId: null, lastStateAt: new Date() })
      .where(eq(lockers.id, candidate.lockerId))

    await db
      .update(items)
      .set({ currentLockerId: null, totalLoans: sql`${items.totalLoans} + 1` })
      .where(eq(items.id, candidate.itemId))

    const view = await loadLoanView(loanId)
    if (!view) return reply.code(502).send({ error: 'locker_stuck' as const })
    return view
  })

  // ─── GET /loans/:loanId ──────────────────────────────────────────────────
  app.get('/loans/:loanId', {
    schema: {
      tags: ['Kiosk'],
      summary: 'État d\'un emprunt en cours.',
      params: z.object({ loanId: z.string().uuid() }),
      response: { 200: Loan, 404: err('loan_not_found') },
    },
  }, async (req, reply) => {
    const { loanId } = req.params as { loanId: string }
    const view = await loadLoanView(loanId)
    // Emprunt clôturé : l'app efface sa trace locale sans afficher d'erreur.
    if (!view) return reply.code(404).send({ error: 'loan_not_found' as const })
    return view
  })

  // ─── POST /loans/:loanId/return ──────────────────────────────────────────
  app.post('/loans/:loanId/return', {
    schema: {
      tags: ['Kiosk'],
      summary: 'Ouvre un casier libre pour le dépôt et clôture l\'emprunt.',
      params: z.object({ loanId: z.string().uuid() }),
      response: {
        200: ReturnResult,
        404: err('loan_not_found'),
        409: err('no_free_locker'),
        502: err('locker_stuck'),
      },
    },
  }, async (req, reply) => {
    const { loanId } = req.params as { loanId: string }

    const [loan] = await db
      .select({
        id: loans.id,
        itemId: loans.itemId,
        distributorId: loans.distributorId,
        returnedAt: loans.returnedAt,
      })
      .from(loans)
      .where(eq(loans.id, loanId))
      .limit(1)

    if (!loan || loan.returnedAt !== null) {
      return reply.code(404).send({ error: 'loan_not_found' as const })
    }

    // On rend où il y a de la place, pas forcément là où on a pris. Le premier
    // casier libre et vide fait l'affaire ; l'ordre par position rend le
    // comportement prévisible pour le saisonnier qui fait le tour ensuite.
    const [free] = await db
      .select({ id: lockers.id, position: lockers.position })
      .from(lockers)
      .where(and(
        eq(lockers.distributorId, loan.distributorId),
        eq(lockers.state, 'active'),
        isNull(lockers.currentItemId),
      ))
      .orderBy(lockers.position)
      .limit(1)

    const target = free ?? (await db
      .select({ id: lockers.id, position: lockers.position })
      .from(lockers)
      .where(and(
        eq(lockers.distributorId, loan.distributorId),
        eq(lockers.state, 'idle'),
        isNull(lockers.currentItemId),
      ))
      .orderBy(lockers.position)
      .limit(1))[0]

    if (!target) return reply.code(409).send({ error: 'no_free_locker' as const })

    try {
      await openLocker({
        client: app.mqttSubscriber,
        distributorId: loan.distributorId,
        lockerId: target.id,
        openingId: loan.id,
      })
    } catch (e) {
      if (e instanceof LockerStuckError) {
        return reply.code(502).send({ error: 'locker_stuck' as const })
      }
      throw e
    }

    // Rendu : la caution n'a plus lieu d'être. Un débit déjà passé reste
    // « charged » — le remboursement est un geste du dashboard, pas un
    // automatisme qui rembourserait un article rendu abîmé.
    await db
      .update(loans)
      .set({
        returnedAt: new Date(),
        returnLockerId: target.id,
        updatedAt: new Date(),
        chargeStatus: sql`CASE WHEN ${loans.chargeStatus} IN ('scheduled', 'reminded') THEN 'waived'::loan_charge_status ELSE ${loans.chargeStatus} END`,
      })
      .where(eq(loans.id, loan.id))

    // L'article est de nouveau dans la borne. Le capteur de fermeture confirmera
    // la porte ; on n'attend pas ce signal pour rendre la main au vacancier, qui
    // est déjà reparti jouer.
    await db
      .update(lockers)
      .set({ state: 'idle', currentItemId: loan.itemId, lastStateAt: new Date() })
      .where(eq(lockers.id, target.id))

    await db
      .update(items)
      .set({ currentLockerId: target.id })
      .where(eq(items.id, loan.itemId))

    return { lockerNumber: target.position + 1 }
  })
}
