import { and, eq, inArray, isNull, sql } from 'drizzle-orm'
import type { FastifyBaseLogger } from 'fastify'

import { env } from '../config/env.js'
import { db } from '../db/client.js'
import { distributors, itemTypes, items, loans, users } from '../db/schema.js'
import { debiter } from '../lib/caution.js'
import { isEmailConfigured, sendEmail } from '../lib/email.js'
import {
  renderCautionDebiteeEmail,
  renderCautionRappelEmail,
  renderCautionRefuseeEmail,
} from '../emails/caution.js'

/**
 * La caution du libre-service, dans le temps.
 *
 * Un prêt par compte porte une échéance (`charge_due_at` = emprunt + délai de
 * l'établissement) et un statut. Toutes les minutes :
 *
 *   scheduled ──(mi-chemin)──▶ reminded ──(1 h avant)──▶ dernier rappel
 *       │                          │
 *       └────────(échéance)────────┴──▶ charged | failed
 *
 * Le retour de l'article passe le statut à `waived` (cf. la route de retour) :
 * un prêt rendu ne repasse jamais ici, l'index partiel ne le liste plus.
 *
 * Idempotence : chaque transition est un UPDATE conditionné sur le statut
 * courant ; deux runs simultanés ne débitent pas deux fois (clé d'idempotence
 * Stripe `caution_<loanId>` en plus, ceinture et bretelles).
 *
 * Les e-mails sont best-effort : un envoi qui échoue est loggé, jamais retenté,
 * et n'empêche ni la transition ni le débit. Sans RESEND_API_KEY, rien ne part
 * — la transition se fait quand même, pour que le débit tombe à l'heure.
 */

/** Dernier rappel : une heure avant l'échéance. */
const DERNIER_RAPPEL_AVANT_MS = 60 * 60 * 1000

interface LigneCaution {
  id: string
  borrowedAt: Date
  chargeDueAt: Date
  chargeStatus: 'scheduled' | 'reminded'
  finalReminderAt: Date | null
  cautionCents: number
  userId: string
  email: string
  displayName: string | null
  itemLabel: string
  siteName: string
}

export interface BilanCaution {
  rappels: number
  derniersRappels: number
  debites: number
  refuses: number
}

async function envoyer(
  log: FastifyBaseLogger,
  to: string,
  rendu: { subject: string; html: string; text: string },
  contexte: Record<string, unknown>,
): Promise<void> {
  if (!isEmailConfigured()) {
    log.warn({ ...contexte, subject: rendu.subject }, 'caution: e-mail non envoyé (RESEND_API_KEY absent)')
    return
  }
  try {
    await sendEmail({ to, ...rendu })
  } catch (err) {
    log.error({ ...contexte, err }, 'caution: envoi e-mail échoué')
  }
}

export async function runCautionDebits(log: FastifyBaseLogger): Promise<BilanCaution> {
  const now = new Date()
  const bilan: BilanCaution = { rappels: 0, derniersRappels: 0, debites: 0, refuses: 0 }

  const lignes = await db
    .select({
      id: loans.id,
      borrowedAt: loans.borrowedAt,
      chargeDueAt: loans.chargeDueAt,
      chargeStatus: loans.chargeStatus,
      finalReminderAt: loans.finalReminderAt,
      cautionCents: loans.cautionCents,
      userId: loans.userId,
      email: users.email,
      displayName: users.displayName,
      itemLabel: itemTypes.name,
      siteName: distributors.name,
    })
    .from(loans)
    .innerJoin(users, eq(users.id, loans.userId))
    .innerJoin(items, eq(items.id, loans.itemId))
    .innerJoin(itemTypes, eq(itemTypes.id, items.itemTypeId))
    .innerJoin(distributors, eq(distributors.id, loans.distributorId))
    .where(and(
      isNull(loans.returnedAt),
      inArray(loans.chargeStatus, ['scheduled', 'reminded']),
      sql`${loans.chargeDueAt} IS NOT NULL`,
    ))

  const returnUrl = `${env.CITIZEN_APP_BASE_URL}/emprunt`

  for (const brute of lignes) {
    // Le WHERE garantit ces deux-là ; TypeScript ne le sait pas.
    if (!brute.chargeDueAt || !brute.userId || (brute.chargeStatus !== 'scheduled' && brute.chargeStatus !== 'reminded')) continue
    const l: LigneCaution = { ...brute, chargeDueAt: brute.chargeDueAt, userId: brute.userId, chargeStatus: brute.chargeStatus }
    const contexte = { loanId: l.id, userId: l.userId }
    const email = {
      displayName: l.displayName,
      itemLabel: l.itemLabel,
      siteName: l.siteName,
      cautionCents: l.cautionCents,
      chargeDueAt: l.chargeDueAt,
      returnUrl,
    }

    // ── Échéance passée : on débite ─────────────────────────────────────
    if (l.chargeDueAt.getTime() <= now.getTime()) {
      // Verrou optimiste : celui qui bascule le statut fait le débit.
      const pris = await db
        .update(loans)
        .set({ chargeStatus: 'failed', chargeError: 'en cours', updatedAt: now })
        .where(and(eq(loans.id, l.id), inArray(loans.chargeStatus, ['scheduled', 'reminded'])))
        .returning({ id: loans.id })
      if (pris.length === 0) continue

      let resultat: Awaited<ReturnType<typeof debiter>>
      try {
        resultat = await debiter({
          userId: l.userId,
          amountCents: l.cautionCents,
          description: `SportLocker — caution ${l.itemLabel} non rendu (${l.siteName})`,
          idempotencyKey: `caution_${l.id}`,
          metadata: { loanId: l.id, kind: 'caution' },
        })
      } catch (err) {
        resultat = { ok: false, code: 'error', message: err instanceof Error ? err.message : String(err) }
      }

      if (resultat.ok) {
        await db
          .update(loans)
          .set({
            chargeStatus: 'charged',
            chargePaymentIntentId: resultat.paymentIntentId,
            chargeError: null,
            chargedAt: now,
            updatedAt: now,
          })
          .where(eq(loans.id, l.id))
        bilan.debites += 1
        log.info({ ...contexte, cents: l.cautionCents }, 'caution: débitée')
        await envoyer(log, l.email, renderCautionDebiteeEmail(email), contexte)
      } else {
        await db
          .update(loans)
          .set({ chargeStatus: 'failed', chargeError: `${resultat.code}: ${resultat.message}`, updatedAt: now })
          .where(eq(loans.id, l.id))
        bilan.refuses += 1
        log.warn({ ...contexte, code: resultat.code }, 'caution: débit refusé')
        await envoyer(log, l.email, renderCautionRefuseeEmail(email), contexte)
      }
      continue
    }

    // ── Dernier rappel, une heure avant ─────────────────────────────────
    if (
      l.chargeStatus === 'reminded'
      && l.finalReminderAt === null
      && l.chargeDueAt.getTime() - now.getTime() <= DERNIER_RAPPEL_AVANT_MS
    ) {
      const pris = await db
        .update(loans)
        .set({ finalReminderAt: now, updatedAt: now })
        .where(and(eq(loans.id, l.id), eq(loans.chargeStatus, 'reminded'), isNull(loans.finalReminderAt)))
        .returning({ id: loans.id })
      if (pris.length === 0) continue
      bilan.derniersRappels += 1
      await envoyer(log, l.email, renderCautionRappelEmail({ ...email, dernier: true }), contexte)
      continue
    }

    // ── Premier rappel, à mi-chemin ─────────────────────────────────────
    const miChemin = l.borrowedAt.getTime() + (l.chargeDueAt.getTime() - l.borrowedAt.getTime()) / 2
    if (l.chargeStatus === 'scheduled' && now.getTime() >= miChemin) {
      const pris = await db
        .update(loans)
        .set({ chargeStatus: 'reminded', remindedAt: now, updatedAt: now })
        .where(and(eq(loans.id, l.id), eq(loans.chargeStatus, 'scheduled')))
        .returning({ id: loans.id })
      if (pris.length === 0) continue
      bilan.rappels += 1
      await envoyer(log, l.email, renderCautionRappelEmail({ ...email, dernier: false }), contexte)
    }
  }

  if (bilan.rappels || bilan.derniersRappels || bilan.debites || bilan.refuses) {
    log.info(bilan, 'caution-debits')
  }
  return bilan
}
