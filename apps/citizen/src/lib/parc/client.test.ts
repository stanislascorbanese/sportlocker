import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ouvrirParc, type FluxSse } from './client'
import { creerParc, creerSimulateurLocal } from './simulateur'
import type { Evenement, Parc } from './types'

const reponse = (corps: unknown, ok = true) =>
  Promise.resolve({ ok, json: () => Promise.resolve(corps) } as Response)

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

describe('ouvrirParc', () => {
  it('lit l’API quand elle répond et applique le flux d’évènements', async () => {
    const parc = creerParc(new Date('2026-12-08T10:00:00Z'))
    const fetchFn = vi.fn(() => reponse(parc)) as unknown as typeof fetch
    let sse!: FluxSse
    const recus: Parc[] = []
    const evs: Evenement[] = []

    const flux = await ouvrirParc({
      apiUrl: 'http://api.test/',
      fetchFn,
      creerSse: () => (sse = { onmessage: null, onerror: null, close: vi.fn() }),
      onParc: (p) => recus.push(p),
      onEvenement: (e) => evs.push(e),
    })

    expect(flux.source).toBe('api')
    expect(fetchFn).toHaveBeenCalledWith('http://api.test/v1/sim/fleet', expect.anything())

    sse.onmessage?.({
      data: JSON.stringify({ type: 'loan_started', serial: 'SL-001', locker: 1, at: '2026-12-08T10:01:00Z' }),
    })
    sse.onmessage?.({ data: 'pas du json' })
    sse.onmessage?.({ data: JSON.stringify({ type: 'inconnu' }) })

    expect(evs).toHaveLength(1)
    expect(flux.parc.sites[0]!.kiosks[0]!.lockers[0]!.state).toBe('active')
    expect(recus).toHaveLength(2)

    flux.fermer()
    expect(sse.close).toHaveBeenCalled()
  })

  it('poste le scénario choisi à l’API', async () => {
    const fetchFn = vi.fn((_u: string, init?: RequestInit) =>
      init?.method === 'POST' ? reponse({}) : reponse(creerParc()),
    ) as unknown as typeof fetch
    const flux = await ouvrirParc({ apiUrl: 'http://api.test', fetchFn, creerSse: () => ({ onmessage: null, onerror: null, close() {} }), onParc() {} })
    await flux.changerScenario('panne-reseau')
    expect(fetchFn).toHaveBeenLastCalledWith(
      'http://api.test/v1/sim/scenario',
      expect.objectContaining({ method: 'POST', body: JSON.stringify({ name: 'panne-reseau' }) }),
    )
  })

  it.each([
    ['une erreur HTTP', () => reponse({}, false)],
    ['une réponse hors contrat', () => reponse({ sites: 'non' })],
    ['un réseau coupé', () => Promise.reject(new Error('réseau'))],
  ])('retombe sur le simulateur local après %s', async (_nom, rep) => {
    const flux = await ouvrirParc({
      apiUrl: 'http://api.test',
      fetchFn: vi.fn(rep) as unknown as typeof fetch,
      onParc() {},
    })
    expect(flux.source).toBe('local')
    flux.fermer()
  })

  it('n’essaie pas le réseau sans adresse d’API', async () => {
    const fetchFn = vi.fn() as unknown as typeof fetch
    const flux = await ouvrirParc({ fetchFn, onParc() {} })
    expect(flux.source).toBe('local')
    expect(fetchFn).not.toHaveBeenCalled()
    flux.fermer()
  })

  it('fait vivre le simulateur local à chaque tic et s’arrête à la fermeture', async () => {
    const evs: Evenement[] = []
    const flux = await ouvrirParc({
      ticMs: 1000,
      simulateur: creerSimulateurLocal({ graine: 5, scenario: 'pic-apres-midi' }),
      onParc() {},
      onEvenement: (e) => evs.push(e),
    })
    vi.advanceTimersByTime(10_000)
    const n = evs.length
    expect(n).toBeGreaterThan(0)
    flux.fermer()
    vi.advanceTimersByTime(10_000)
    expect(evs).toHaveLength(n)
  })
})
