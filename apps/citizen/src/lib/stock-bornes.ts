import { useEffect, useMemo, useState } from 'react'
import { api } from './api'

/**
 * Ce qu'il y a vraiment à prendre dans une borne.
 *
 * La liste des bornes (`GET /v1/distributors`) ne donne que les casiers libres
 * (`idleLockers`) : des casiers vides, prêts à recevoir un article rendu. Ce
 * n'est pas du stock. Le nombre d'articles à prendre n'existe que dans le
 * détail d'une borne (`GET /v1/kiosk/:serial`), qu'on interroge ici, avec un
 * plafond et un cache court pour ne pas inonder l'API.
 */

/** Au plus autant de requêtes par chargement : on charge les bornes les plus proches. */
export const MAX_REQUETES = 10
/** Un stock lu il y a moins d'une minute n'est pas relu. */
export const DUREE_CACHE_MS = 60_000

interface Entree {
  articles: number
  le: number
}

const cache = new Map<string, Entree>()
const enCours = new Map<string, Promise<number | null>>()

export function viderCacheStock(): void {
  cache.clear()
  enCours.clear()
}

/** Somme des articles réellement disponibles dans le détail d'une borne. */
export function articlesAPrendre(kiosk: { items: readonly { available: number }[] }): number {
  return kiosk.items.reduce((n, i) => n + (i.available > 0 ? i.available : 0), 0)
}

export function stockEnCache(serial: string, maintenant = Date.now()): number | null {
  const e = cache.get(serial)
  if (!e || maintenant - e.le >= DUREE_CACHE_MS) return null
  return e.articles
}

export type LecteurBorne = (serial: string) => Promise<{ items: readonly { available: number }[] }>

/**
 * Les stocks de ces bornes (les `MAX_REQUETES` premières), en parallèle. Une
 * borne qui ne répond pas est simplement absente du résultat : son marqueur
 * reste sans chiffre, il ne ment pas.
 */
export async function chargerStocks(
  serials: readonly string[],
  lire: LecteurBorne = (s) => api.getKiosk(s),
  maintenant: () => number = Date.now,
): Promise<Map<string, number>> {
  const sortie = new Map<string, number>()
  const retenues = [...new Set(serials)].slice(0, MAX_REQUETES)

  await Promise.all(
    retenues.map(async (serial) => {
      const connu = stockEnCache(serial, maintenant())
      if (connu !== null) {
        sortie.set(serial, connu)
        return
      }
      let requete = enCours.get(serial)
      if (!requete) {
        requete = lire(serial)
          .then((k) => {
            const articles = articlesAPrendre(k)
            cache.set(serial, { articles, le: maintenant() })
            return articles
          })
          .catch(() => null)
          .finally(() => enCours.delete(serial))
        enCours.set(serial, requete)
      }
      const articles = await requete
      if (articles !== null) sortie.set(serial, articles)
    }),
  )
  return sortie
}

/**
 * Le stock des bornes demandées, sans jamais bloquer l'écran : tant qu'une
 * borne n'a pas répondu, elle n'est pas dans la table. Relu toutes les minutes.
 */
export function useStockBornes(serials: readonly string[], actif = true): ReadonlyMap<string, number> {
  const [stocks, setStocks] = useState<ReadonlyMap<string, number>>(new Map())
  const cle = useMemo(() => serials.slice(0, MAX_REQUETES).join('|'), [serials])

  useEffect(() => {
    if (!actif || cle === '') return
    let annule = false
    const charger = () => {
      void chargerStocks(cle.split('|')).then((m) => {
        if (!annule) setStocks((avant) => fusion(avant, m))
      })
    }
    charger()
    const minuteur = setInterval(charger, DUREE_CACHE_MS)
    return () => {
      annule = true
      clearInterval(minuteur)
    }
  }, [cle, actif])

  return stocks
}

function fusion(a: ReadonlyMap<string, number>, b: ReadonlyMap<string, number>): ReadonlyMap<string, number> {
  const m = new Map(a)
  let change = false
  for (const [k, v] of b) {
    if (m.get(k) !== v) {
      m.set(k, v)
      change = true
    }
  }
  return change ? m : a
}

/**
 * Deux choses différentes, deux libellés : les articles qu'on peut prendre, et
 * les casiers libres. Tant que le stock n'est pas connu, on ne dit que ce qu'on
 * sait : les casiers libres.
 */
export function libelleStock(
  carte: { aPrendre: (n: number) => string; casiersLibres: (n: number) => string },
  vue: { articles: number | null; casiersLibres: number } | undefined,
  casiersListe: number,
): string {
  if (vue && vue.articles !== null) return carte.aPrendre(vue.articles)
  return carte.casiersLibres(vue ? vue.casiersLibres : casiersListe)
}
