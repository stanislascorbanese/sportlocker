import { describe, expect, it } from 'vitest'
import { minutesDepuis, rappelDu, SEUIL_RAPPEL_MIN } from './rappel'

const T0 = Date.parse('2026-12-08T10:00:00Z')
const apres = (min: number) => T0 + min * 60_000

describe('rappel de retour', () => {
  it('ne s’affiche pas avant le seuil', () => {
    expect(rappelDu('2026-12-08T10:00:00Z', apres(SEUIL_RAPPEL_MIN - 1))).toBe(false)
  })

  it('s’affiche dès le seuil atteint', () => {
    expect(rappelDu('2026-12-08T10:00:00Z', apres(SEUIL_RAPPEL_MIN))).toBe(true)
    expect(rappelDu('2026-12-08T10:00:00Z', apres(SEUIL_RAPPEL_MIN + 90))).toBe(true)
  })

  it('accepte un seuil réglé', () => {
    expect(rappelDu('2026-12-08T10:00:00Z', apres(45), 30)).toBe(true)
    expect(rappelDu('2026-12-08T10:00:00Z', apres(10), 30)).toBe(false)
  })

  it('ne plante pas sur une date illisible ou dans le futur', () => {
    expect(minutesDepuis('pas une date', apres(500))).toBe(0)
    expect(minutesDepuis('2026-12-08T11:00:00Z', T0)).toBe(0)
    expect(rappelDu('pas une date', apres(500))).toBe(false)
  })
})
