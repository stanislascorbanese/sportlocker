import { describe, expect, it } from 'vitest'
import {
  appliquerEvenement,
  calculerAlertes,
  creerParc,
  creerRng,
  creerSimulateurLocal,
} from './simulateur'
import { Parc, SCENARIOS, type Evenement } from './types'

const T0 = new Date('2026-12-08T10:00:00Z')
const borne = (p: Parc, serial: string) =>
  p.sites.flatMap((s) => s.kiosks).find((k) => k.serial === serial)!

describe('creerParc', () => {
  it('respecte le contrat de GET /v1/sim/fleet', () => {
    expect(Parc.safeParse(creerParc(T0)).success).toBe(true)
  })

  it('laisse un casier vide par borne pour pouvoir rendre', () => {
    for (const k of creerParc(T0).sites.flatMap((s) => s.kiosks)) {
      expect(k.lockers.some((c) => c.state === 'idle' && c.kind === null)).toBe(true)
      expect(k.available).toBe(7)
    }
  })
})

describe('appliquerEvenement', () => {
  const ev = (e: Partial<Evenement> & Pick<Evenement, 'type' | 'serial'>): Evenement => ({
    at: '2026-12-08T10:05:00Z',
    locker: null,
    ...e,
  })

  it('un emprunt sort le casier et décompte le stock', () => {
    const p = appliquerEvenement(creerParc(T0), ev({ type: 'loan_started', serial: 'SL-001', locker: 2 }))
    expect(borne(p, 'SL-001').lockers[1]!.state).toBe('active')
    expect(borne(p, 'SL-001').available).toBe(6)
  })

  it('un retour remet le casier en place, avec son matériel', () => {
    let p = appliquerEvenement(creerParc(T0), ev({ type: 'loan_started', serial: 'SL-001', locker: 2 }))
    p = appliquerEvenement(p, ev({ type: 'loan_returned', serial: 'SL-001', locker: 2, kind: 'basket' }))
    const c = borne(p, 'SL-001').lockers[1]!
    expect(c).toMatchObject({ state: 'idle', kind: 'basket' })
    expect(borne(p, 'SL-001').available).toBe(7)
  })

  it('passe en stock bas quand il reste un article ou moins', () => {
    let p = creerParc(T0)
    for (const n of [1, 2, 3, 4, 5, 6]) {
      p = appliquerEvenement(p, ev({ type: 'loan_started', serial: 'SL-003', locker: n }))
    }
    expect(borne(p, 'SL-003').status).toBe('low_stock')
  })

  it('hors ligne ne rafraîchit pas lastSeen ; le retour en ligne le fait', () => {
    const avant = borne(creerParc(T0), 'SL-002').lastSeen
    let p = appliquerEvenement(creerParc(T0), ev({ type: 'offline', serial: 'SL-002' }))
    expect(borne(p, 'SL-002')).toMatchObject({ status: 'offline', lastSeen: avant })
    p = appliquerEvenement(p, ev({ type: 'online', serial: 'SL-002' }))
    expect(borne(p, 'SL-002')).toMatchObject({ status: 'online', lastSeen: '2026-12-08T10:05:00Z' })
  })

  it('la porte ouverte tient jusqu’au retour', () => {
    let p = appliquerEvenement(creerParc(T0), ev({ type: 'door_open', serial: 'SL-004', locker: 3 }))
    expect(borne(p, 'SL-004').status).toBe('door_open')
    expect(borne(p, 'SL-004').lockers[2]!.state).toBe('returning')
    p = appliquerEvenement(p, ev({ type: 'online', serial: 'SL-004' }))
    expect(borne(p, 'SL-004').status).toBe('online')
  })

  it('ignore une borne inconnue et ne modifie pas le parc d’origine', () => {
    const p = creerParc(T0)
    expect(appliquerEvenement(p, ev({ type: 'offline', serial: 'SL-999' }))).toBe(p)
    appliquerEvenement(p, ev({ type: 'loan_started', serial: 'SL-001', locker: 1 }))
    expect(borne(p, 'SL-001').lockers[0]!.state).toBe('idle')
  })
})

describe('calculerAlertes', () => {
  it('range hors ligne avant porte ouverte avant non-rendu avant stock bas', () => {
    let p = creerParc(T0)
    const e = (type: Evenement['type'], serial: string, locker: number | null = null): Evenement => ({
      type, serial, locker, at: '2026-12-08T10:05:00Z',
    })
    const journal = [e('loan_started', 'SL-005', 1), e('overdue', 'SL-005', 1)]
    p = appliquerEvenement(p, journal[0]!)
    p = appliquerEvenement(p, e('door_open', 'SL-004'))
    p = appliquerEvenement(p, e('offline', 'SL-002'))
    expect(calculerAlertes(p, journal).map((a) => a.type)).toEqual(['offline', 'door_open', 'overdue'])
  })

  it('un retour lève le non-rendu', () => {
    const p = creerParc(T0)
    const journal: Evenement[] = [
      { type: 'overdue', serial: 'SL-001', locker: 2, at: 'a' },
      { type: 'loan_returned', serial: 'SL-001', locker: 2, at: 'b' },
    ]
    expect(calculerAlertes(p, journal)).toEqual([])
  })
})

describe('simulateur local', () => {
  const rejouer = (scenario: (typeof SCENARIOS)[number], tics = 200) => {
    const sim = creerSimulateurLocal({ graine: 7, now: () => T0, scenario })
    const evs: Evenement[] = []
    for (let i = 0; i < tics; i++) {
      const ev = sim.tic()
      if (ev) evs.push(ev)
    }
    return { sim, evs }
  }

  it('rejoue la même journée avec la même graine', () => {
    expect(rejouer('pic-apres-midi').evs).toEqual(rejouer('pic-apres-midi').evs)
    expect(creerRng(1)()).toBe(creerRng(1)())
  })

  it('garde un parc valide quel que soit le scénario', () => {
    for (const s of SCENARIOS) {
      const { sim } = rejouer(s)
      expect(Parc.safeParse(sim.parc()).success).toBe(true)
    }
  })

  it('le pic de l’après-midi sort plus de matériel que la journée calme', () => {
    const sorties = (s: (typeof SCENARIOS)[number]) =>
      rejouer(s, 60).evs.filter((e) => e.type === 'loan_started').length
    expect(sorties('pic-apres-midi')).toBeGreaterThan(sorties('journee-calme'))
  })

  it('la panne réseau met une borne hors ligne', () => {
    const { evs } = rejouer('panne-reseau', 20)
    expect(evs.some((e) => e.type === 'offline')).toBe(true)
  })

  it('le scénario non-rendu produit des alertes', () => {
    const { sim } = rejouer('non-rendu', 80)
    expect(calculerAlertes(sim.parc(), sim.journal()).some((a) => a.type === 'overdue')).toBe(true)
  })

  it('change de scénario en route', () => {
    const sim = creerSimulateurLocal({ graine: 3, now: () => T0 })
    sim.changerScenario('non-rendu')
    expect(sim.scenario()).toBe('non-rendu')
  })
})
