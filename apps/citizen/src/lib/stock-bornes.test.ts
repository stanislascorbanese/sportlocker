import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  articlesAPrendre,
  libelleStock,
  chargerStocks,
  DUREE_CACHE_MS,
  MAX_REQUETES,
  stockEnCache,
  viderCacheStock,
} from './stock-bornes'
import { fr } from './i18n/fr'
import { en } from './i18n/en'
import { nl } from './i18n/nl'
import { de } from './i18n/de'

const kiosk = (...dispos: number[]) => ({ items: dispos.map((available) => ({ available })) })

beforeEach(() => viderCacheStock())

describe('articlesAPrendre', () => {
  it('additionne les articles disponibles et ignore les rayons vides', () => {
    expect(articlesAPrendre(kiosk(3, 0, 2))).toBe(5)
    expect(articlesAPrendre(kiosk(0, 0))).toBe(0)
    expect(articlesAPrendre(kiosk())).toBe(0)
  })
})

describe('chargerStocks', () => {
  it('plafonne à 10 requêtes en parallèle', async () => {
    const lire = vi.fn(async () => kiosk(1))
    const serials = Array.from({ length: 25 }, (_, i) => `SL-${i}`)
    const m = await chargerStocks(serials, lire)
    expect(MAX_REQUETES).toBe(10)
    expect(lire).toHaveBeenCalledTimes(10)
    expect(m.size).toBe(10)
  })

  it('garde 60 s en mémoire, puis relit', async () => {
    let t = 1_000
    const lire = vi.fn(async () => kiosk(4))
    await chargerStocks(['SL-A'], lire, () => t)
    await chargerStocks(['SL-A'], lire, () => t + DUREE_CACHE_MS - 1)
    expect(lire).toHaveBeenCalledTimes(1)
    expect(stockEnCache('SL-A', t + 10)).toBe(4)
    t += DUREE_CACHE_MS
    expect(stockEnCache('SL-A', t)).toBeNull()
    await chargerStocks(['SL-A'], lire, () => t)
    expect(lire).toHaveBeenCalledTimes(2)
  })

  it('ne fait pas deux requêtes pour la même borne en même temps', async () => {
    const lire = vi.fn(async () => kiosk(2))
    await Promise.all([chargerStocks(['SL-A'], lire), chargerStocks(['SL-A'], lire)])
    expect(lire).toHaveBeenCalledTimes(1)
  })

  it('une borne qui ne répond pas reste inconnue, les autres passent', async () => {
    const lire = vi.fn(async (s: string) => {
      if (s === 'SL-KO') throw new Error('réseau')
      return kiosk(0)
    })
    const m = await chargerStocks(['SL-KO', 'SL-OK'], lire)
    expect(m.has('SL-KO')).toBe(false)
    expect(m.get('SL-OK')).toBe(0)
  })
})

describe('libellés', () => {
  it('« à prendre » : zéro, un, plusieurs, dans les quatre langues', () => {
    expect(fr.carte.aPrendre(0)).toBe('aucun article à prendre')
    expect(fr.carte.aPrendre(1)).toBe('1 article à prendre')
    expect(fr.carte.aPrendre(10)).toBe('10 articles à prendre')
    expect(en.carte.aPrendre(0)).toBe('nothing to take')
    expect(en.carte.aPrendre(1)).toBe('1 item to take')
    expect(en.carte.aPrendre(3)).toBe('3 items to take')
    expect(nl.carte.aPrendre(1)).toBe('1 artikel om mee te nemen')
    expect(nl.carte.aPrendre(2)).toBe('2 artikelen om mee te nemen')
    expect(de.carte.aPrendre(0)).toBe('nichts zum Mitnehmen')
    expect(de.carte.aPrendre(2)).toBe('2 Artikel zum Mitnehmen')
  })

  it('« casiers libres » : zéro, un, plusieurs', () => {
    expect(fr.carte.casiersLibres(0)).toBe('aucun casier libre')
    expect(fr.carte.casiersLibres(1)).toBe('1 casier libre')
    expect(fr.carte.casiersLibres(10)).toBe('10 casiers libres')
    expect(en.carte.casiersLibres(1)).toBe('1 free locker')
    expect(nl.carte.casiersLibres(2)).toBe('2 vrije kluisjes')
    expect(de.carte.casiersLibres(2)).toBe('2 freie Fächer')
  })

  it('jamais « disponibles » pour des casiers libres', () => {
    for (const d of [fr, en, nl, de]) {
      for (const n of [0, 1, 10]) {
        expect(d.carte.casiersLibres(n)).not.toMatch(/disponible|available|beschikbaar|verfügbar/i)
      }
    }
  })

  it('la liste dit la même chose que le marqueur', () => {
    const c = fr.carte
    expect(libelleStock(c, { articles: 0, casiersLibres: 10 }, 10)).toBe('aucun article à prendre')
    expect(libelleStock(c, { articles: 3, casiersLibres: 10 }, 10)).toBe('3 articles à prendre')
    expect(libelleStock(c, { articles: null, casiersLibres: 10 }, 10)).toBe('10 casiers libres')
    expect(libelleStock(c, undefined, 1)).toBe('1 casier libre')
  })
})
