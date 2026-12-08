import { describe, expect, it } from 'vitest'
import { chiffres, pireEtat } from './synthese'
import { appliquerEvenement, calculerAlertes, creerParc } from './simulateur'

const T = new Date('2026-12-08T10:00:00Z')
const ev = (type: 'offline' | 'door_open', serial: string) => ({ type, serial, locker: null, at: T.toISOString() })

describe('synthèse du parc', () => {
  it('un site prend l’état de sa borne la plus à plaindre', () => {
    let p = creerParc(T)
    const pins = () => p.sites.find((s) => s.id === 'pins')!
    expect(pireEtat(pins())).toBe('online')
    p = appliquerEvenement(p, ev('door_open', 'SL-005'))
    expect(pireEtat(pins())).toBe('door_open')
    p = appliquerEvenement(p, ev('offline', 'SL-006'))
    expect(pireEtat(pins())).toBe('offline')
  })

  it('compte campings, bornes, bornes en ligne et alertes', () => {
    let p = creerParc(T)
    p = appliquerEvenement(p, ev('offline', 'SL-002'))
    expect(chiffres(p, calculerAlertes(p, []))).toEqual({ sites: 4, bornes: 6, enLigne: 5, alertes: 1 })
  })
})
