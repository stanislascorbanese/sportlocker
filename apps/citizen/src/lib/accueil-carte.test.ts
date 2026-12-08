import { describe, expect, it } from 'vitest'
import type { Borne } from './bornes'
import {
  affichageCarte,
  bornePlusProche,
  composerVues,
  etatDe,
  hauteurApresGlisse,
  hauteurApresSelection,
  hauteurAuClavier,
  hauteurAuTouche,
  hauteurSuivante,
  ouvertureDirecte,
  regrouper,
} from './accueil-carte'
import type { Parc } from './parc/types'

const b = (serialNumber: string, latitude: number, longitude: number, idleLockers = 5, status = 'online'): Borne => ({
  serialNumber,
  name: `Borne ${serialNumber}`,
  status,
  idleLockers,
  latitude,
  longitude,
  addressLine: null,
})

const NORD = b('SL-N', 46.8, -2.0)
const SUD = b('SL-S', 46.7, -2.0)

describe('tri par distance', () => {
  it('classe les bornes de la plus proche à la plus lointaine', () => {
    const vues = composerVues([SUD, NORD], null, { latitude: 46.79, longitude: -2.0 })
    expect(vues.map((v) => v.serialNumber)).toEqual(['SL-N', 'SL-S'])
    expect(vues[0]!.distanceKm).toBeLessThan(vues[1]!.distanceKm!)
  })

  it('ne devine rien sans position : pas de plus proche, tri par nom', () => {
    const vues = composerVues([SUD, NORD], null, null)
    expect(vues.map((v) => v.serialNumber)).toEqual(['SL-N', 'SL-S'])
    expect(bornePlusProche(vues)).toBeNull()
  })

  it('désigne la plus proche quand la position est connue', () => {
    const vues = composerVues([NORD, SUD], null, { latitude: 46.71, longitude: -2.0 })
    expect(bornePlusProche(vues)?.serialNumber).toBe('SL-S')
  })

  it('une borne sans coordonnées reste dans la liste, en fin', () => {
    const sans: Borne = { ...NORD, serialNumber: 'SL-X', latitude: null, longitude: null }
    const vues = composerVues([sans, SUD], null, { latitude: 46.7, longitude: -2.0 })
    expect(vues.map((v) => v.serialNumber)).toEqual(['SL-S', 'SL-X'])
  })
})

describe('état des marqueurs', () => {
  it('distingue en service, bas de stock et hors ligne', () => {
    expect(etatDe('online', 6)).toBe('service')
    expect(etatDe('online', 2)).toBe('bas')
    expect(etatDe('online', 0)).toBe('vide')
    expect(etatDe('online', null)).toBe('service')
    expect(etatDe('low_stock', null)).toBe('bas')
    expect(etatDe('low_stock', 9)).toBe('bas')
    expect(etatDe('offline', 8)).toBe('horsligne')
  })

  it('le suivi en direct l’emporte sur la liste', () => {
    const parc: Parc = {
      updatedAt: '2026-12-08T10:00:00Z',
      sites: [{
        id: 's', name: 'Camping des Dunes', lat: 46.8, lng: -2.0,
        kiosks: [{ serial: 'SL-N', status: 'offline', available: 1, lastSeen: '2026-12-08T10:00:00Z', lockers: [] }],
      }],
    }
    const [v] = composerVues([NORD], parc, null)
    expect(v!.articles).toBe(1)
    expect(v!.etat).toBe('horsligne')
    expect(v!.parc?.serial).toBe('SL-N')
  })
})

describe('articles à prendre ≠ casiers libres', () => {
  it('sans stock connu, les casiers libres ne deviennent pas des articles', () => {
    const [v] = composerVues([b('SL-L', 46.8, -2.0, 10)], null, null)
    expect(v!.articles).toBeNull()
    expect(v!.casiersLibres).toBe(10)
    expect(v!.etat).toBe('service')
  })

  it('le stock lu sur la borne donne un marqueur vide quand il n’y a rien à prendre', () => {
    const [v] = composerVues([b('SL-L', 46.8, -2.0, 10)], null, null, new Map([['SL-L', 0]]))
    expect(v!.articles).toBe(0)
    expect(v!.etat).toBe('vide')
    expect(v!.casiersLibres).toBe(10)
  })

  it('le suivi en direct compte les casiers vides à part des articles', () => {
    const parc: Parc = {
      updatedAt: '2026-12-08T10:00:00Z',
      sites: [{
        id: 's', name: 'C', lat: 46.8, lng: -2.0,
        kiosks: [{
          serial: 'SL-N', status: 'online', available: 1, lastSeen: '2026-12-08T10:00:00Z',
          lockers: [
            { n: 1, state: 'idle', kind: 'ball' },
            { n: 2, state: 'idle', kind: null },
            { n: 3, state: 'active', kind: null },
          ],
        }],
      }],
    }
    const [v] = composerVues([NORD], parc, null, new Map([['SL-N', 9]]))
    expect(v!.articles).toBe(1)
    expect(v!.casiersLibres).toBe(1)
  })
})

describe('clusters', () => {
  const proches = [
    { id: 'a', lng: -2.0, lat: 46.8 },
    { id: 'b', lng: -2.0005, lat: 46.8003 },
  ]
  const loin = { id: 'c', lng: -1.0, lat: 45.6 }

  it('regroupe deux bornes qui se recouvriraient à ce zoom', () => {
    const g = regrouper([...proches, loin], 10)
    expect(g).toHaveLength(2)
    expect(g.find((x) => x.membres.length === 2)?.membres.sort()).toEqual(['a', 'b'])
  })

  it('les sépare quand on zoome assez', () => {
    expect(regrouper(proches, 17)).toHaveLength(2)
  })

  it('place le groupe au milieu de ses membres', () => {
    const g = regrouper(proches, 8)[0]!
    expect(g.lng).toBeCloseTo(-2.00025, 5)
    expect(g.lat).toBeCloseTo(46.80015, 5)
  })

  it('ne perd aucune borne', () => {
    const g = regrouper([...proches, loin], 6)
    expect(g.flatMap((x) => x.membres).sort()).toEqual(['a', 'b', 'c'])
  })
})

describe('volet à trois hauteurs', () => {
  it('monte et descend sans sortir des bornes', () => {
    expect(hauteurSuivante('reduit', 1)).toBe('mi')
    expect(hauteurSuivante('plein', 1)).toBe('plein')
    expect(hauteurSuivante('reduit', -1)).toBe('reduit')
  })

  it('un geste court ne bouge rien, un geste franc change d’un cran', () => {
    expect(hauteurApresGlisse('mi', -20)).toBe('mi')
    expect(hauteurApresGlisse('mi', -90)).toBe('plein')
    expect(hauteurApresGlisse('mi', 90)).toBe('reduit')
  })

  it('toucher la poignée monte, puis referme depuis le haut', () => {
    expect(hauteurAuTouche('reduit')).toBe('mi')
    expect(hauteurAuTouche('mi')).toBe('plein')
    expect(hauteurAuTouche('plein')).toBe('reduit')
  })

  it('toucher un marqueur ouvre le détail sans refermer un volet déjà haut', () => {
    expect(hauteurApresSelection('reduit')).toBe('mi')
    expect(hauteurApresSelection('plein')).toBe('plein')
  })

  it('répond aux flèches, Début, Fin et Échap', () => {
    expect(hauteurAuClavier('mi', 'ArrowUp')).toBe('plein')
    expect(hauteurAuClavier('mi', 'ArrowDown')).toBe('reduit')
    expect(hauteurAuClavier('mi', 'End')).toBe('plein')
    expect(hauteurAuClavier('plein', 'Escape')).toBe('reduit')
    expect(hauteurAuClavier('mi', 'a')).toBeNull()
  })
})

describe('ouverture directe', () => {
  it('ouvre la borne quand il n’y en a qu’une', () => {
    expect(ouvertureDirecte(composerVues([NORD], null, null))).toBe('SL-N')
  })
  it('n’ouvre rien quand il y en a plusieurs ou aucune', () => {
    expect(ouvertureDirecte(composerVues([NORD, SUD], null, null))).toBeNull()
    expect(ouvertureDirecte([])).toBeNull()
  })
})

describe('repli sans tuiles', () => {
  it('sans tuiles : fond neutre, un message, la liste en avant', () => {
    expect(affichageCarte('erreur', 3, true)).toEqual({ fond: 'neutre', message: 'erreur', listeEnAvant: true })
  })
  it('même sans borne ni tuiles, il y a toujours un message', () => {
    expect(affichageCarte('erreur', 0, true).message).toBe('erreur')
    expect(affichageCarte('prete', 0, true).message).toBe('aucune-borne')
    expect(affichageCarte('chargement', 0, false).message).toBe('chargement')
  })
  it('carte prête avec des bornes : rien à dire', () => {
    expect(affichageCarte('prete', 3, true)).toEqual({ fond: 'tuiles', message: null, listeEnAvant: false })
  })
})
