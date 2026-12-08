import { describe, expect, it } from 'vitest'
import { estBorneDeTest, masquageActif, sansBornesDeTest } from './bornes-test'

describe('bornes de test', () => {
  it.each(['Demo firmware-sim', 'distributeur Alex', 'Distributeur test LRSY', 'Icam La roche', 'ICAM  la Roche'])(
    'reconnaît %s',
    (name) => expect(estBorneDeTest({ name })).toBe(true),
  )

  it('reconnaît un mot « test » ou « démo » dans le nom', () => {
    expect(estBorneDeTest({ name: 'Camping Les Dunes (démo)' })).toBe(true)
    expect(estBorneDeTest({ name: 'Borne TEST 2' })).toBe(true)
  })

  it('laisse passer les vraies bornes, même quand le nom contient les mêmes lettres', () => {
    expect(estBorneDeTest({ name: 'Plage des Demoiselles' })).toBe(false)
    expect(estBorneDeTest({ name: 'Camping Les Places Dorées' })).toBe(false)
    expect(estBorneDeTest({ name: 'Contestable' })).toBe(false)
  })

  it('filtre la liste seulement quand le masquage est actif', () => {
    const liste = [{ name: 'Front de mer' }, { name: 'Distributeur test LRSY' }]
    expect(sansBornesDeTest(liste, true)).toEqual([{ name: 'Front de mer' }])
    expect(sansBornesDeTest(liste, false)).toHaveLength(2)
  })

  it('suit le réglage, et par défaut masque hors mode démo', () => {
    expect(masquageActif(undefined, false)).toBe(true)
    expect(masquageActif(undefined, true)).toBe(false)
    expect(masquageActif('1', true)).toBe(true)
    expect(masquageActif('true', true)).toBe(true)
    expect(masquageActif('0', false)).toBe(false)
    expect(masquageActif('false', false)).toBe(false)
    expect(masquageActif('', false)).toBe(true)
  })
})
