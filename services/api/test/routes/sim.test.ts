/**
 * Routes du simulateur — sans base ni MQTT : une application Fastify minimale,
 * montée avec les mêmes compilateurs Zod que la vraie.
 */
import type { AddressInfo } from 'node:net'
import Fastify from 'fastify'
import {
  serializerCompiler,
  validatorCompiler,
  type ZodTypeProvider,
} from 'fastify-type-provider-zod'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { Identity, Kiosk, Loan } from '@sportlocker/types'

import { simKioskRoutes, simRoutes } from '../../src/routes/sim.js'
import { CATALOGUE, Fleet } from '../../src/sim/fleet.js'

const MIN = 60_000

async function build(fleet: Fleet) {
  const app = Fastify().withTypeProvider<ZodTypeProvider>()
  app.setValidatorCompiler(validatorCompiler)
  app.setSerializerCompiler(serializerCompiler)
  app.addHook('onRequest', async (_req, reply) => {
    reply.header('x-test-header', 'oui')
  })
  await app.register(simKioskRoutes, { prefix: '/v1/kiosk', fleet })
  await app.register(simRoutes, { prefix: '/v1/sim', fleet })
  await app.ready()
  return app
}

let fleet: Fleet
let app: Awaited<ReturnType<typeof build>>

beforeEach(async () => {
  fleet = new Fleet({ startAt: new Date('2026-07-15T14:00:00.000Z'), seed: 7, speed: 60 })
  app = await build(fleet)
})
afterEach(async () => {
  await app.close()
})

async function identify(serial = 'SL-001', stayRef = '214', lastName = 'Martin') {
  return app.inject({ method: 'POST', url: `/v1/kiosk/${serial}/identify`, payload: { stayRef, lastName } })
}

describe('GET /v1/sim/fleet', () => {
  it('renvoie le contrat attendu par la carte', async () => {
    const res = await app.inject({ method: 'GET', url: '/v1/sim/fleet' })
    expect(res.statusCode).toBe(200)
    const body = res.json()
    expect(typeof body.updatedAt).toBe('string')
    expect(body.sites).toHaveLength(6)
    const kiosk = body.sites[0].kiosks[0]
    expect(Object.keys(kiosk).sort()).toEqual(['available', 'lastSeen', 'lockers', 'serial', 'status'])
    expect(Object.keys(kiosk.lockers[0]).sort()).toEqual(['kind', 'n', 'state'])
    expect(Object.keys(body.sites[0]).sort()).toEqual(['id', 'kiosks', 'lat', 'lng', 'name'])
  })
})

describe('scénarios', () => {
  it('GET /scenario donne le scénario courant et la vitesse', async () => {
    const res = await app.inject({ method: 'GET', url: '/v1/sim/scenario' })
    expect(res.json()).toMatchObject({ name: 'journee-calme', speed: 60, overdueAfterMin: 120 })
  })

  it('POST /scenario change de scénario et ses effets se voient sur le parc', async () => {
    const res = await app.inject({ method: 'POST', url: '/v1/sim/scenario', payload: { name: 'panne-reseau' } })
    expect(res.statusCode).toBe(200)
    expect(res.json().name).toBe('panne-reseau')
    const fleetRes = await app.inject({ method: 'GET', url: '/v1/sim/fleet' })
    const statuses = fleetRes.json().sites.flatMap((s: { kiosks: { status: string }[] }) => s.kiosks.map((k) => k.status))
    expect(statuses.filter((s: string) => s === 'offline')).toHaveLength(2)
  })

  it('POST /scenario refuse un nom inconnu', async () => {
    const res = await app.inject({ method: 'POST', url: '/v1/sim/scenario', payload: { name: 'tempete' } })
    expect(res.statusCode).toBe(400)
  })

  it('POST /reset remet la journée calme', async () => {
    await app.inject({ method: 'POST', url: '/v1/sim/scenario', payload: { name: 'non-rendu' } })
    const res = await app.inject({ method: 'POST', url: '/v1/sim/reset' })
    expect(res.json().name).toBe('journee-calme')
    const loans = await app.inject({ method: 'GET', url: '/v1/sim/loans' })
    expect(loans.json()).toHaveLength(1)
  })

  it('GET /loans liste les emprunts en cours avec leur retard', async () => {
    await app.inject({ method: 'POST', url: '/v1/sim/scenario', payload: { name: 'non-rendu' } })
    fleet.advance(6 * MIN)
    const res = await app.inject({ method: 'GET', url: '/v1/sim/loans' })
    const loans = res.json() as { auto: boolean; overdue: boolean }[]
    expect(loans.filter((l) => l.auto && l.overdue).length).toBeGreaterThanOrEqual(6)
    expect(loans.some((l) => !l.auto)).toBe(true)
  })
})

describe('GET /v1/sim/stream', () => {
  it('diffuse les évènements en SSE et recopie les en-têtes de l\'application', async () => {
    await app.listen({ port: 0, host: '127.0.0.1' })
    const { port } = app.server.address() as AddressInfo
    const ctrl = new AbortController()
    const res = await fetch(`http://127.0.0.1:${port}/v1/sim/stream`, { signal: ctrl.signal })
    expect(res.status).toBe(200)
    expect(res.headers.get('content-type')).toContain('text/event-stream')
    expect(res.headers.get('x-test-header')).toBe('oui')

    const reader = res.body!.getReader()
    const decoder = new TextDecoder()
    let text = ''
    // Premier morceau : le commentaire de connexion.
    text += decoder.decode((await reader.read()).value)
    expect(text).toContain(': connecté')

    fleet.setScenario('panne-reseau')
    while (!text.includes('"type":"online"') && !text.includes('"type":"offline"')) {
      text += decoder.decode((await reader.read()).value)
    }
    const data = text.split('\n').find((l) => l.startsWith('data: '))!
    expect(JSON.parse(data.slice(6))).toMatchObject({ type: 'offline', serial: 'SL-002', locker: 0 })

    ctrl.abort()
    await reader.cancel().catch(() => undefined)
    // Après la fermeture, plus d'abonné : l'évènement suivant ne lève rien.
    await new Promise((r) => setTimeout(r, 50))
    expect(() => fleet.setScenario('journee-calme')).not.toThrow()
  })
})

describe('parcours vacancier simulé', () => {
  it('GET /v1/kiosk/:serial respecte le contrat partagé', async () => {
    const res = await app.inject({ method: 'GET', url: '/v1/kiosk/SL-001' })
    expect(res.statusCode).toBe(200)
    expect(Kiosk.safeParse(res.json()).success).toBe(true)
    expect(res.json().siteName).toBe('Camping Les Dunes (démo)')
  })

  it('GET /v1/kiosk/:serial renvoie 404 pour une borne inconnue', async () => {
    const res = await app.inject({ method: 'GET', url: '/v1/kiosk/SL-999' })
    expect(res.statusCode).toBe(404)
    expect(res.json()).toEqual({ error: 'kiosk_not_found' })
  })

  it('identify : séjour 214 / Martin, puis 404 sur un mauvais nom ou une borne inconnue', async () => {
    const ok = await identify()
    expect(ok.statusCode).toBe(200)
    expect(Identity.safeParse(ok.json()).success).toBe(true)
    expect(ok.json().guestName).toBe('Camille Martin')

    const bad = await identify('SL-001', '214', 'Durand')
    expect(bad.statusCode).toBe(404)
    expect(bad.json()).toEqual({ error: 'stay_not_found' })

    const nokiosk = await identify('SL-999')
    expect(nokiosk.json()).toEqual({ error: 'kiosk_not_found' })
  })

  it('/me répond 401 : pas de compte en simulation', async () => {
    const res = await app.inject({ method: 'GET', url: '/v1/kiosk/me' })
    expect(res.statusCode).toBe(401)
    expect(res.json()).toEqual({ error: 'account_required' })
  })

  it('emprunt → lecture → retour, de bout en bout', async () => {
    const { stayId } = (await identify()).json()
    const itemTypeId = CATALOGUE[0]!.id

    const loan = await app.inject({ method: 'POST', url: '/v1/kiosk/SL-001/loans', payload: { stayId, itemTypeId } })
    expect(loan.statusCode).toBe(200)
    expect(Loan.safeParse(loan.json()).success).toBe(true)
    const loanId = loan.json().id as string

    const again = await app.inject({ method: 'POST', url: '/v1/kiosk/SL-001/loans', payload: { stayId, itemTypeId: CATALOGUE[1]!.id } })
    expect(again.statusCode).toBe(409)
    expect(again.json()).toEqual({ error: 'loan_already_active' })

    const read = await app.inject({ method: 'GET', url: `/v1/kiosk/loans/${loanId}` })
    expect(read.statusCode).toBe(200)
    expect(read.json().id).toBe(loanId)

    fleet.advance(MIN)
    const back = await app.inject({ method: 'POST', url: `/v1/kiosk/loans/${loanId}/return` })
    expect(back.statusCode).toBe(200)
    expect(back.json().lockerNumber).toBeGreaterThan(0)

    const gone = await app.inject({ method: 'GET', url: `/v1/kiosk/loans/${loanId}` })
    expect(gone.statusCode).toBe(404)
    expect(gone.json()).toEqual({ error: 'loan_not_found' })
    const twice = await app.inject({ method: 'POST', url: `/v1/kiosk/loans/${loanId}/return` })
    expect(twice.statusCode).toBe(404)
  })

  it('identify rend l\'emprunt en cours du séjour 305', async () => {
    const res = await identify('SL-001', '305', 'Lefèvre')
    expect(res.json().activeLoan).toMatchObject({ kind: 'basket', serial: 'SL-001' })
  })

  it('emprunt : 401 sans jeton valide, 409 sans stock, 404 sur borne inconnue, 400 sur identifiant mal formé', async () => {
    const itemTypeId = CATALOGUE[0]!.id
    const noToken = await app.inject({ method: 'POST', url: '/v1/kiosk/SL-001/loans', payload: { itemTypeId } })
    expect(noToken.statusCode).toBe(401)
    expect(noToken.json()).toEqual({ error: 'stay_not_found' })

    const { stayId } = (await identify()).json()
    const none = await app.inject({
      method: 'POST',
      url: '/v1/kiosk/SL-001/loans',
      payload: { stayId, itemTypeId: '6f1c0a10-0000-4000-8000-0000000000ff' },
    })
    expect(none.statusCode).toBe(409)
    expect(none.json()).toEqual({ error: 'item_unavailable' })

    const nokiosk = await app.inject({ method: 'POST', url: '/v1/kiosk/SL-999/loans', payload: { stayId, itemTypeId } })
    expect(nokiosk.statusCode).toBe(404)

    const malformed = await app.inject({ method: 'POST', url: '/v1/kiosk/SL-001/loans', payload: { stayId, itemTypeId: 'x' } })
    expect(malformed.statusCode).toBe(400)
  })

  it('renvoie 502 locker_stuck sur une borne hors ligne, à l\'emprunt et au retour', async () => {
    const { stayId } = (await identify('SL-002')).json()
    const loan = await app.inject({ method: 'POST', url: '/v1/kiosk/SL-002/loans', payload: { stayId, itemTypeId: CATALOGUE[0]!.id } })
    expect(loan.statusCode).toBe(200)
    fleet.advance(MIN)

    fleet.setScenario('panne-reseau')
    const other = (await identify('SL-002', '118', 'Dupont')).json().stayId as string
    const stuck = await app.inject({ method: 'POST', url: '/v1/kiosk/SL-002/loans', payload: { stayId: other, itemTypeId: CATALOGUE[1]!.id } })
    expect(stuck.statusCode).toBe(502)
    expect(stuck.json()).toEqual({ error: 'locker_stuck' })

    const ret = await app.inject({ method: 'POST', url: `/v1/kiosk/loans/${loan.json().id}/return` })
    expect(ret.statusCode).toBe(502)
  })

  it('retour : 409 no_free_locker quand la borne n\'a pas de casier libre', async () => {
    const { stayId } = (await identify('SL-004')).json()
    const kiosk = (await app.inject({ method: 'GET', url: '/v1/kiosk/SL-004' })).json()
    const available = kiosk.items.find((i: { available: number }) => i.available > 0)
    const loan = await app.inject({ method: 'POST', url: '/v1/kiosk/SL-004/loans', payload: { stayId, itemTypeId: available.itemTypeId } })
    const ret = await app.inject({ method: 'POST', url: `/v1/kiosk/loans/${loan.json().id}/return` })
    expect(ret.statusCode).toBe(409)
    expect(ret.json()).toEqual({ error: 'no_free_locker' })
  })
})
