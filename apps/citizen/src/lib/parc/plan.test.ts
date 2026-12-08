import { describe, expect, it } from 'vitest'
import { casierLibre, emplacement, formaterDuree, resumeBorne } from './plan'
import { creerParc } from './simulateur'

describe('plan', () => {
  const borne = creerParc(new Date('2026-12-08T10:00:00Z')).sites[0]!.kiosks[0]!

  it('compte ce qu’on peut prendre et ce qui peut recevoir un retour', () => {
    expect(resumeBorne(borne)).toEqual({ aPrendre: 7, libres: 1 })
  })

  it('annonce le premier casier vide pour un retour', () => {
    expect(casierLibre(borne)?.n).toBe(8)
  })

  it('ne dépasse jamais le dernier emplacement', () => {
    expect(emplacement(9)).toEqual(emplacement(2))
  })

  it.each([
    [0, '0 min'],
    [12 * 60_000, '12 min'],
    [59 * 60_000, '59 min'],
    [125 * 60_000, '2 h 05'],
    [-5000, '0 min'],
  ])('formate %i ms', (ecart, attendu) => {
    const t0 = Date.parse('2026-12-08T10:00:00Z')
    expect(formaterDuree(new Date(t0).toISOString(), t0 + ecart)).toBe(attendu)
  })
})
