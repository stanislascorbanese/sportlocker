import { describe, expect, it } from 'vitest'
import type { Borne } from './bornes'
import { chercherBornes, correspond, distanceKm, formaterDistance } from './recherche-bornes'

/* Le parc de production du 18/09, tel qu'il apparait dans le dashboard. */
const PARC: Borne[] = [
  { serialNumber: 'Alex', name: 'distributeur Alex', status: 'online', idleLockers: 8,
    latitude: 47.2387, longitude: -1.5771, addressLine: null },
  { serialNumber: 'SL-Louis-001', name: 'Distributeur Louis', status: 'online', idleLockers: 10,
    latitude: 47.2178, longitude: -1.4453, addressLine: null },
  { serialNumber: 'SL-ICAM-001', name: 'Icam La roche', status: 'online', idleLockers: 8,
    latitude: 46.6753, longitude: -1.4265, addressLine: 'La Roche-sur-Yon' },
  { serialNumber: 'TEST-LA roche sur yon', name: 'Distributeur test LRSY', status: 'online',
    idleLockers: 4, latitude: 46.6753, longitude: -1.4305, addressLine: null },
  { serialNumber: 'FW-SIM-DEMO', name: 'Demo firmware-sim', status: 'online', idleLockers: 3,
    latitude: 47.1333, longitude: -1.9729, addressLine: 'Saint-Étienne-de-Montluc' },
  { serialNumber: 'SL-SANS-POS', name: 'Borne pas encore placée', status: 'online',
    idleLockers: 1, latitude: null, longitude: null, addressLine: null },
]

const noms = (r: { name: string }[]) => r.map((b) => b.name)

describe('correspond', () => {
  it('compare les premieres lettres de chaque mot, sans accents ni casse', () => {
    expect(correspond(PARC[2]!, 'ica')).toBe(true)
    expect(correspond(PARC[2]!, 'ROCHE')).toBe(true)
    expect(correspond(PARC[4]!, 'saint-etienne')).toBe(true)
    expect(correspond(PARC[4]!, 'étienne')).toBe(true)
    expect(correspond(PARC[2]!, 'cam')).toBe(false)
  })

  it('accepte le code entier ou son debut, tirets compris', () => {
    expect(correspond(PARC[2]!, 'sl-i')).toBe(true)
    expect(correspond(PARC[1]!, 'sl-i')).toBe(false)
    expect(correspond(PARC[1]!, 'SL-Louis-001')).toBe(true)
  })

  it('comprend « st » pour « saint », comme sur les panneaux', () => {
    const stJean: Borne = { ...PARC[4]!, addressLine: 'Saint-Jean-de-Monts' }
    expect(correspond(stJean, 'st jean')).toBe(true)
    expect(correspond(stJean, 'st-jean')).toBe(true)
    expect(correspond(stJean, 'sai')).toBe(true)
    expect(correspond(stJean, 'saint jean')).toBe(true)
    expect(correspond(stJean, 'ste jean')).toBe(false)
  })

  it('exige tous les mots tapes', () => {
    expect(correspond(PARC[3]!, 'la roche')).toBe(true)
    expect(correspond(PARC[2]!, 'la roche')).toBe(true)
    expect(correspond(PARC[0]!, 'la roche')).toBe(false)
  })

  it('une requete vide correspond a tout', () => {
    expect(PARC.every((b) => correspond(b, '  '))).toBe(true)
  })
})

describe('chercherBornes', () => {
  it('sans position, classe par nom et garde les bornes non placees en fin', () => {
    const r = chercherBornes(PARC, '', null)
    expect(noms(r)).toEqual([
      'Borne pas encore placée',
      'Demo firmware-sim',
      'distributeur Alex',
      'Distributeur Louis',
      'Distributeur test LRSY',
      'Icam La roche',
    ])
    expect(r.every((b) => b.distanceKm === null)).toBe(true)
  })

  it('avec position, classe par distance et laisse les non placees en fin', () => {
    // 300 m a l'ouest de l'Icam : la borne de test (-1.4305) passe devant (-1.4265).
    const laRoche = { latitude: 46.67, longitude: -1.43 }
    const r = chercherBornes(PARC, '', laRoche)
    expect(noms(r).slice(0, 2)).toEqual(['Distributeur test LRSY', 'Icam La roche'])
    expect(noms(r).at(-1)).toBe('Borne pas encore placée')
    expect(r[0]!.distanceKm).toBeLessThan(1)
  })

  it('met le code exact en premier, meme s il est plus loin', () => {
    const nantes = { latitude: 47.22, longitude: -1.55 }
    const r = chercherBornes(PARC, 'sl-icam-001', nantes)
    expect(r[0]!.serialNumber).toBe('SL-ICAM-001')
  })

  it('filtre et tronque', () => {
    expect(noms(chercherBornes(PARC, 'roche', null, 1))).toEqual(['Distributeur test LRSY'])
    expect(chercherBornes(PARC, 'zzz', null)).toEqual([])
  })
})

describe('distances', () => {
  it('La Roche-sur-Yon — Nantes, environ 60 km', () => {
    const km = distanceKm({ latitude: 46.6705, longitude: -1.4269 }, { latitude: 47.2184, longitude: -1.5536 })
    expect(km).toBeGreaterThan(58)
    expect(km).toBeLessThan(63)
  })

  it('s ecrit en metres sous le kilometre, en km au-dessus', () => {
    expect(formaterDistance(0.347, 'fr')).toBe('350 m')
    expect(formaterDistance(0.004, 'fr')).toBe('10 m')
    expect(formaterDistance(2.34, 'fr')).toBe('2,3 km')
    expect(formaterDistance(2.34, 'en')).toBe('2.3 km')
    expect(formaterDistance(12.6, 'de')).toBe('13 km')
  })
})
