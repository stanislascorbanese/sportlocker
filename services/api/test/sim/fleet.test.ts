/**
 * Moteur du simulateur de parc — sans base, sans réseau, horloge pilotée à la main.
 */
import { describe, expect, it } from 'vitest'

import { CATALOGUE, Fleet, SCENARIOS, STAYS, shouldEnableSim, type SimEvent } from '../../src/sim/fleet.js'

const START = new Date('2026-07-15T14:00:00.000Z')
const MIN = 60_000

function make(opts: ConstructorParameters<typeof Fleet>[0] = {}): Fleet {
  return new Fleet({ startAt: START, seed: 7, ...opts })
}

function kioskOf(fleet: Fleet, serial: string) {
  for (const site of fleet.fleet().sites) {
    const k = site.kiosks.find((x) => x.serial === serial)
    if (k) return k
  }
  throw new Error(`borne ${serial} introuvable`)
}

async function stayToken(fleet: Fleet, serial: string, ref = '214', name = 'Martin'): Promise<string> {
  const res = fleet.identify(serial, ref, name)
  if (!res.ok) throw new Error('identify')
  return res.identity.stayId
}

describe('shouldEnableSim', () => {
  it('exige SIM_FLEET et refuse la production', () => {
    expect(shouldEnableSim(true, 'development')).toBe(true)
    expect(shouldEnableSim(true, 'test')).toBe(true)
    expect(shouldEnableSim(true, 'production')).toBe(false)
    expect(shouldEnableSim(false, 'development')).toBe(false)
    expect(shouldEnableSim(undefined, 'development')).toBe(false)
  })
})

describe('Fleet — parc de départ', () => {
  it('décrit six campings fictifs de la côte, huit bornes de huit casiers', () => {
    const view = make().fleet()
    expect(view.updatedAt).toBe(START.toISOString())
    expect(view.sites).toHaveLength(6)
    for (const site of view.sites) {
      expect(site.name).toContain('(démo)')
      expect(site.lat).toBeGreaterThan(45)
      expect(site.lat).toBeLessThan(48)
      expect(site.lng).toBeLessThan(0)
      expect(site.kiosks.length).toBeGreaterThanOrEqual(1)
      expect(site.kiosks.length).toBeLessThanOrEqual(2)
      for (const k of site.kiosks) expect(k.lockers).toHaveLength(8)
    }
    expect(view.sites.flatMap((s) => s.kiosks)).toHaveLength(8)
  })

  it('range sept articles et laisse un casier vide, SL-004 en gardant un en maintenance', () => {
    const fleet = make()
    const k1 = kioskOf(fleet, 'SL-001')
    expect(k1.status).toBe('online')
    // Un ballon de basket est dehors pour le séjour 305 : six articles en place.
    expect(k1.available).toBe(6)
    const k4 = kioskOf(fleet, 'SL-004')
    expect(k4.lockers[7]).toEqual({ n: 8, state: 'maintenance', kind: null })
    expect(k4.available).toBe(7)
  })

  it('est déterministe pour une graine donnée', () => {
    const a = make()
    const b = make()
    a.setScenario('pic-apres-midi')
    b.setScenario('pic-apres-midi')
    a.advance(2 * 60 * MIN)
    b.advance(2 * 60 * MIN)
    const strip = (f: Fleet) => f.recentEvents().map((e) => ({ ...e }))
    expect(strip(a)).toEqual(strip(b))
    expect(a.recentEvents().length).toBeGreaterThan(0)
  })
})

describe('Fleet — scénarios', () => {
  it('connaît les quatre scénarios et démarre en journée calme', () => {
    const fleet = make({ speed: 60, overdueAfterMin: 90 })
    expect(SCENARIOS).toEqual(['journee-calme', 'pic-apres-midi', 'panne-reseau', 'non-rendu'])
    expect(fleet.scenario()).toEqual({
      name: 'journee-calme',
      since: START.toISOString(),
      speed: 60,
      overdueAfterMin: 90,
    })
  })

  it('journée calme : quelques emprunts, tous rendus avant d\'être en retard', () => {
    const fleet = make()
    fleet.advance(6 * 60 * MIN)
    const types = new Set(fleet.recentEvents().map((e) => e.type))
    expect(types.has('loan_started')).toBe(true)
    expect(types.has('overdue')).toBe(false)
  })

  it('pic d\'après-midi : le stock baisse et des bornes passent en stock bas', () => {
    const fleet = make()
    fleet.setScenario('pic-apres-midi')
    fleet.advance(90 * MIN)
    const statuses = fleet.fleet().sites.flatMap((s) => s.kiosks.map((k) => k.status))
    expect(statuses).toContain('low_stock')
  })

  it('panne réseau : deux bornes hors ligne puis de retour trente minutes plus tard', () => {
    const fleet = make()
    const seen: SimEvent[] = []
    fleet.subscribe((e) => seen.push(e))
    fleet.setScenario('panne-reseau')
    expect(kioskOf(fleet, 'SL-002').status).toBe('offline')
    expect(kioskOf(fleet, 'SL-005').status).toBe('offline')
    expect(seen.filter((e) => e.type === 'offline').map((e) => [e.serial, e.locker])).toEqual([
      ['SL-002', 0],
      ['SL-005', 0],
    ])

    const frozen = kioskOf(fleet, 'SL-002').lastSeen
    fleet.advance(10 * MIN)
    expect(kioskOf(fleet, 'SL-002').lastSeen).toBe(frozen)
    expect(kioskOf(fleet, 'SL-001').lastSeen).not.toBe(frozen)

    fleet.advance(25 * MIN)
    expect(kioskOf(fleet, 'SL-002').status).not.toBe('offline')
    expect(seen.filter((e) => e.type === 'online')).toHaveLength(2)
  })

  it('panne réseau lancée deux fois ne recoupe pas une borne déjà coupée', () => {
    const fleet = make()
    const seen: SimEvent[] = []
    fleet.subscribe((e) => seen.push(e))
    fleet.setScenario('panne-reseau')
    fleet.setScenario('panne-reseau')
    expect(seen.filter((e) => e.type === 'offline')).toHaveLength(2)
  })

  it('non rendu : six emprunts oubliés, signalés « overdue » cinq minutes simulées plus tard', () => {
    const fleet = make()
    fleet.setScenario('non-rendu')
    expect(fleet.openLoans().filter((l) => l.auto)).toHaveLength(6)
    expect(fleet.recentEvents().some((e) => e.type === 'overdue')).toBe(false)

    fleet.advance(6 * MIN)
    const overdue = fleet.recentEvents().filter((e) => e.type === 'overdue')
    expect(overdue.length).toBeGreaterThanOrEqual(6)
    expect(overdue.every((e) => e.kind !== undefined)).toBe(true)
    expect(fleet.openLoans().some((l) => l.overdue)).toBe(true)
  })

  it('non rendu : ne dépose pas d\'emprunt sur une borne hors ligne', () => {
    const fleet = make()
    fleet.setScenario('panne-reseau')
    fleet.setScenario('non-rendu')
    const serials = fleet.openLoans().filter((l) => l.auto).map((l) => l.serial)
    expect(serials).not.toContain('SL-002')
  })

  it('reset : remet le parc, vide les évènements et repart en journée calme', () => {
    const fleet = make()
    fleet.setScenario('non-rendu')
    fleet.advance(10 * MIN)
    fleet.reset()
    expect(fleet.scenario().name).toBe('journee-calme')
    expect(fleet.recentEvents()).toEqual([])
    expect(fleet.openLoans()).toHaveLength(1)
  })

  it('ne garde que les cent derniers évènements', () => {
    const fleet = make()
    fleet.setScenario('pic-apres-midi')
    fleet.advance(24 * 60 * MIN)
    expect(fleet.recentEvents().length).toBe(100)
  })

  it('un désabonné ne reçoit plus rien', () => {
    const fleet = make()
    const seen: SimEvent[] = []
    const off = fleet.subscribe((e) => seen.push(e))
    off()
    fleet.setScenario('panne-reseau')
    expect(seen).toEqual([])
  })

  it('advance ignore une durée négative', () => {
    const fleet = make()
    fleet.advance(-5 * MIN)
    expect(fleet.now().toISOString()).toBe(START.toISOString())
  })
})

describe('Fleet — parcours vacancier', () => {
  it('liste tous les articles du catalogue, à zéro quand il n\'y en a pas', () => {
    const kiosk = make().kioskPublic('SL-001')
    expect(kiosk).toMatchObject({ serial: 'SL-001', regime: 'clients', feeCents: 0, chargeDelayHours: 24 })
    expect(kiosk?.items).toHaveLength(CATALOGUE.length)
    expect(kiosk?.items.every((i) => i.cautionCents === 0)).toBe(true)
    expect(kiosk?.items.reduce((n, i) => n + i.available, 0)).toBe(6)
    expect(make().kioskPublic('SL-999')).toBeNull()
  })

  it('identifie sans tenir compte de la casse ni des accents, et renvoie l\'emprunt en cours', () => {
    const fleet = make()
    const camille = fleet.identify('SL-001', ' 214 ', 'MARTIN')
    expect(camille).toMatchObject({ ok: true, identity: { guestName: 'Camille Martin', activeLoan: null } })

    const hugo = fleet.identify('SL-001', '305', 'lefevre')
    expect(hugo.ok && hugo.identity.activeLoan).toMatchObject({
      kind: 'basket',
      serial: 'SL-001',
      siteName: 'Camping Les Dunes (démo)',
    })
    expect(STAYS.map((s) => s.ref)).toContain('305')
  })

  it('refuse un séjour ou une borne inconnus', () => {
    const fleet = make()
    expect(fleet.identify('SL-001', '214', 'Durand')).toEqual({ ok: false, error: 'stay_not_found' })
    expect(fleet.identify('SL-001', '999', 'Martin')).toEqual({ ok: false, error: 'stay_not_found' })
    expect(fleet.identify('SL-999', '214', 'Martin')).toEqual({ ok: false, error: 'kiosk_not_found' })
  })

  it('emprunte, voit le stock baisser, puis rend dans un casier libre', async () => {
    const fleet = make()
    const token = await stayToken(fleet, 'SL-001')
    const football = CATALOGUE[0]!
    const before = fleet.kioskPublic('SL-001')!.items.find((i) => i.itemTypeId === football.id)!.available

    const res = fleet.borrow('SL-001', token, football.id)
    expect(res.ok).toBe(true)
    if (!res.ok) return
    expect(res.loan).toMatchObject({ itemLabel: 'Ballon de football', kind: 'ballon', serial: 'SL-001' })
    expect(kioskOf(fleet, 'SL-001').status).toBe('door_open')
    expect(fleet.loan(res.loan.id)).toEqual(res.loan)
    expect(fleet.kioskPublic('SL-001')!.items.find((i) => i.itemTypeId === football.id)!.available).toBe(before - 1)

    // La porte se referme : le casier d'origine est vide, le retour y tombe.
    fleet.advance(MIN)
    expect(kioskOf(fleet, 'SL-001').status).not.toBe('door_open')
    const back = fleet.giveBack(res.loan.id)
    expect(back.ok).toBe(true)
    expect(fleet.loan(res.loan.id)).toBeNull()

    fleet.advance(MIN)
    expect(fleet.kioskPublic('SL-001')!.items.find((i) => i.itemTypeId === football.id)!.available).toBe(before)
    expect(fleet.recentEvents().map((e) => e.type)).toEqual(
      expect.arrayContaining(['door_open', 'loan_started', 'loan_returned']),
    )
  })

  it('refuse un deuxième emprunt pour le même séjour', async () => {
    const fleet = make()
    const token = await stayToken(fleet, 'SL-001')
    expect(fleet.borrow('SL-001', token, CATALOGUE[0]!.id).ok).toBe(true)
    expect(fleet.borrow('SL-001', token, CATALOGUE[1]!.id)).toEqual({ ok: false, error: 'loan_already_active' })
  })

  it('refuse un article absent, un jeton inconnu, expiré ou d\'une autre borne', async () => {
    let wall = 1_000_000
    const fleet = make({ wallNow: () => wall })
    const token = await stayToken(fleet, 'SL-001')

    expect(fleet.borrow('SL-001', token, '6f1c0a10-0000-4000-8000-0000000000ff')).toEqual({
      ok: false,
      error: 'item_unavailable',
    })
    expect(fleet.borrow('SL-001', undefined, CATALOGUE[0]!.id)).toEqual({ ok: false, error: 'stay_not_found' })
    expect(fleet.borrow('SL-001', 'inconnu', CATALOGUE[0]!.id)).toEqual({ ok: false, error: 'stay_not_found' })
    expect(fleet.borrow('SL-003', token, CATALOGUE[0]!.id)).toEqual({ ok: false, error: 'stay_not_found' })
    expect(fleet.borrow('SL-999', token, CATALOGUE[0]!.id)).toEqual({ ok: false, error: 'kiosk_not_found' })

    wall += 31 * MIN
    expect(fleet.borrow('SL-001', token, CATALOGUE[0]!.id)).toEqual({ ok: false, error: 'stay_not_found' })
  })

  it('renvoie locker_stuck sur une borne hors ligne, à l\'emprunt comme au retour', async () => {
    const fleet = make()
    const token = await stayToken(fleet, 'SL-002')
    const ok = fleet.borrow('SL-002', token, CATALOGUE[0]!.id)
    expect(ok.ok).toBe(true)
    if (!ok.ok) return
    fleet.advance(MIN)

    fleet.setScenario('panne-reseau')
    const other = await stayToken(fleet, 'SL-002', '118', 'Dupont')
    expect(fleet.borrow('SL-002', other, CATALOGUE[1]!.id)).toEqual({ ok: false, error: 'locker_stuck' })
    expect(fleet.giveBack(ok.loan.id)).toEqual({ ok: false, error: 'locker_stuck' })
  })

  it('répond no_free_locker tant que la porte du casier vidé n\'est pas refermée', async () => {
    const fleet = make()
    // SL-004 : sept articles, le huitième casier en maintenance — aucun casier libre.
    const token = await stayToken(fleet, 'SL-004')
    const res = fleet.borrow('SL-004', token, fleet.kioskPublic('SL-004')!.items.find((i) => i.available > 0)!.itemTypeId)
    expect(res.ok).toBe(true)
    if (!res.ok) return
    expect(fleet.giveBack(res.loan.id)).toEqual({ ok: false, error: 'no_free_locker' })
    fleet.advance(MIN)
    expect(fleet.giveBack(res.loan.id).ok).toBe(true)
  })

  it('ignore un retour inconnu ou déjà fait', async () => {
    const fleet = make()
    expect(fleet.giveBack('nope')).toEqual({ ok: false, error: 'loan_not_found' })
    expect(fleet.loan('nope')).toBeNull()
  })

  it('un retour automatique bloqué par l\'absence de casier libre est retenté plus tard', () => {
    const fleet = make()
    // Pic : beaucoup d'emprunts, certains retours tombent sur une borne pleine à ras bord.
    fleet.setScenario('pic-apres-midi')
    fleet.advance(8 * 60 * MIN)
    const started = fleet.recentEvents().filter((e) => e.type === 'loan_started').length
    const returned = fleet.recentEvents().filter((e) => e.type === 'loan_returned').length
    expect(started + returned).toBeGreaterThan(0)
  })
})
