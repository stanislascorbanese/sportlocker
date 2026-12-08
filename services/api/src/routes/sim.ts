/**
 * Routes du simulateur de parc — **jamais montées en production**.
 *
 * Deux plugins, tous deux alimentés par un `Fleet` en mémoire (cf. sim/fleet.ts) :
 *
 *   - `simRoutes` (`/v1/sim`) : le parc vu d'en haut, pour la carte et le
 *     dashboard — état, flux d'évènements, scénarios, remise à zéro.
 *   - `simKioskRoutes` (`/v1/kiosk`) : le parcours vacancier de
 *     `docs/API-VACANCIER.md`, réécrit sur les bornes simulées. Il **remplace**
 *     `kioskRoutes` quand SIM_FLEET=1 : les deux ne peuvent pas répondre sur le
 *     même chemin, et l'app vacancier n'a ainsi rien à savoir du simulateur.
 *
 * Ni compte, ni paiement, ni caution : comme le régime « clients » du produit.
 */
import type { OutgoingHttpHeaders } from 'node:http'

import type { FastifyInstance } from 'fastify'
import { z } from 'zod'

import { Identity, Kiosk, Loan, ReturnResult } from '@sportlocker/types'

import { SCENARIOS, type Fleet } from '../sim/fleet.js'

export interface SimRoutesOptions {
  fleet: Fleet
}

const err = <T extends string>(code: T) => z.object({ error: z.literal(code) })

const KioskStatus = z.enum(['online', 'offline', 'door_open', 'low_stock'])
const LockerState = z.enum(['idle', 'active', 'returning', 'maintenance'])
const Kind = Loan.shape.kind

const FleetResponse = z.object({
  updatedAt: z.string(),
  sites: z.array(z.object({
    id: z.string(),
    name: z.string(),
    lat: z.number(),
    lng: z.number(),
    kiosks: z.array(z.object({
      serial: z.string(),
      status: KioskStatus,
      available: z.number().int().min(0),
      lastSeen: z.string(),
      lockers: z.array(z.object({
        n: z.number().int().positive(),
        state: LockerState,
        kind: Kind.nullable(),
      })),
    })),
  })),
})

const ScenarioName = z.enum(SCENARIOS)
const ScenarioResponse = z.object({
  name: ScenarioName,
  since: z.string(),
  speed: z.number(),
  overdueAfterMin: z.number(),
})

const OpenLoans = z.array(Loan.extend({ auto: z.boolean(), overdue: z.boolean() }))

/** Intervalle entre deux commentaires SSE, pour que les proxys ne coupent pas le flux. */
const SSE_PING_MS = 15_000

export async function simRoutes(app: FastifyInstance, opts: SimRoutesOptions): Promise<void> {
  const { fleet } = opts

  app.get('/fleet', {
    schema: {
      tags: ['Simulateur'],
      summary: 'Le parc simulé : campings, bornes, casiers.',
      response: { 200: FleetResponse },
    },
  }, async () => fleet.fleet())

  app.get('/loans', {
    schema: {
      tags: ['Simulateur'],
      summary: 'Les emprunts en cours (déclenchés par une personne ou par le simulateur).',
      response: { 200: OpenLoans },
    },
  }, async () => fleet.openLoans())

  app.get('/scenario', {
    schema: {
      tags: ['Simulateur'],
      summary: 'Le scénario en cours.',
      response: { 200: ScenarioResponse },
    },
  }, async () => fleet.scenario())

  app.post('/scenario', {
    schema: {
      tags: ['Simulateur'],
      summary: 'Change de scénario : journee-calme, pic-apres-midi, panne-reseau, non-rendu.',
      body: z.object({ name: ScenarioName }),
      response: { 200: ScenarioResponse },
    },
  }, async (req) => {
    const { name } = req.body as { name: z.infer<typeof ScenarioName> }
    fleet.setScenario(name)
    return fleet.scenario()
  })

  app.post('/reset', {
    schema: {
      tags: ['Simulateur'],
      summary: 'Remet le parc à son état de départ (journee-calme).',
      response: { 200: ScenarioResponse },
    },
  }, async () => {
    fleet.reset()
    return fleet.scenario()
  })

  // Flux d'évènements (Server-Sent Events). La réponse est « hijackée » : on
  // écrit nous-mêmes sur le socket, et on recopie les en-têtes déjà posés
  // (CORS, sécurité) pour que le dashboard, sur une autre origine, puisse le lire.
  app.get('/stream', {
    schema: { tags: ['Simulateur'], summary: 'Flux SSE des évènements du parc.' },
  }, async (req, reply) => {
    reply.hijack()
    const raw = reply.raw
    const headers: OutgoingHttpHeaders = {}
    for (const [name, value] of Object.entries(reply.getHeaders())) {
      if (value !== undefined) headers[name] = Array.isArray(value) ? value : String(value)
    }
    headers['content-type'] = 'text/event-stream; charset=utf-8'
    headers['cache-control'] = 'no-cache, no-transform'
    headers.connection = 'keep-alive'
    headers['x-accel-buffering'] = 'no'
    raw.writeHead(200, headers)
    raw.write(': connecté\n\n')

    const off = fleet.subscribe((event) => {
      raw.write(`data: ${JSON.stringify(event)}\n\n`)
    })
    const ping = setInterval(() => raw.write(': ping\n\n'), SSE_PING_MS)
    ping.unref()

    req.raw.on('close', () => {
      clearInterval(ping)
      off()
    })
    return reply
  })
}

export async function simKioskRoutes(app: FastifyInstance, opts: SimRoutesOptions): Promise<void> {
  const { fleet } = opts

  app.get('/:serial', {
    schema: {
      tags: ['Kiosk (simulé)'],
      summary: 'État public d\'une borne simulée.',
      params: z.object({ serial: z.string().min(1) }),
      response: { 200: Kiosk, 404: err('kiosk_not_found') },
    },
  }, async (req, reply) => {
    const { serial } = req.params as { serial: string }
    const kiosk = fleet.kioskPublic(serial)
    if (!kiosk) return reply.code(404).send({ error: 'kiosk_not_found' as const })
    return kiosk
  })

  app.post('/:serial/identify', {
    schema: {
      tags: ['Kiosk (simulé)'],
      summary: 'Échange (numéro de séjour, nom) contre un stayId. Séjours : docs/SIMULATEUR.md.',
      params: z.object({ serial: z.string().min(1) }),
      body: z.object({
        stayRef: z.string().min(1).max(32),
        lastName: z.string().min(1).max(120),
      }),
      response: { 200: Identity, 404: z.union([err('kiosk_not_found'), err('stay_not_found')]) },
    },
  }, async (req, reply) => {
    const { serial } = req.params as { serial: string }
    const { stayRef, lastName } = req.body as { stayRef: string; lastName: string }
    const res = fleet.identify(serial, stayRef, lastName)
    if (!res.ok) return reply.code(404).send({ error: res.error })
    return res.identity
  })

  // Pas de compte vacancier dans le simulateur : le libre-service n'existe pas ici.
  app.get('/me', {
    schema: {
      tags: ['Kiosk (simulé)'],
      summary: 'Pas de compte en simulation.',
      response: { 401: err('account_required') },
    },
  }, async (_req, reply) => reply.code(401).send({ error: 'account_required' as const }))

  app.post('/:serial/loans', {
    schema: {
      tags: ['Kiosk (simulé)'],
      summary: 'Ouvre un casier contenant l\'article demandé et enregistre l\'emprunt.',
      params: z.object({ serial: z.string().min(1) }),
      body: z.object({
        stayId: z.string().min(1).optional(),
        itemTypeId: z.string().uuid(),
      }),
      response: {
        200: Loan,
        401: err('stay_not_found'),
        404: err('kiosk_not_found'),
        409: z.union([err('item_unavailable'), err('loan_already_active')]),
        502: err('locker_stuck'),
      },
    },
  }, async (req, reply) => {
    const { serial } = req.params as { serial: string }
    const { stayId, itemTypeId } = req.body as { stayId?: string; itemTypeId: string }
    const res = fleet.borrow(serial, stayId, itemTypeId)
    if (res.ok) return res.loan
    switch (res.error) {
      case 'kiosk_not_found': return reply.code(404).send({ error: res.error })
      case 'stay_not_found': return reply.code(401).send({ error: res.error })
      case 'locker_stuck': return reply.code(502).send({ error: res.error })
      default: return reply.code(409).send({ error: res.error })
    }
  })

  app.get('/loans/:loanId', {
    schema: {
      tags: ['Kiosk (simulé)'],
      summary: 'État d\'un emprunt en cours.',
      params: z.object({ loanId: z.string().uuid() }),
      response: { 200: Loan, 404: err('loan_not_found') },
    },
  }, async (req, reply) => {
    const { loanId } = req.params as { loanId: string }
    const loan = fleet.loan(loanId)
    if (!loan) return reply.code(404).send({ error: 'loan_not_found' as const })
    return loan
  })

  app.post('/loans/:loanId/return', {
    schema: {
      tags: ['Kiosk (simulé)'],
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
    const res = fleet.giveBack(loanId)
    if (res.ok) return { lockerNumber: res.lockerNumber }
    switch (res.error) {
      case 'loan_not_found': return reply.code(404).send({ error: res.error })
      case 'locker_stuck': return reply.code(502).send({ error: res.error })
      default: return reply.code(409).send({ error: res.error })
    }
  })
}
