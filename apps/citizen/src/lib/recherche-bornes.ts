import type { Borne } from './bornes'

/**
 * La recherche de borne, sans React : ce qui se teste.
 *
 * Trois facons de designer une borne cohabitent sur le terrain : son nom
 * (« Icam La roche »), l'endroit (« Saint-Jean-de-Monts ») et le code imprime
 * dessus (« SL-ICAM-001 »). On compare les premieres lettres de chaque mot
 * tape avec les premieres lettres de chaque mot de ces trois champs, sans
 * accents ni casse — « roche » trouve les deux bornes de La Roche, « sl-i »
 * trouve SL-ICAM-001, « st jean » trouve Saint-Jean-de-Monts.
 */

export interface Coordonnees {
  latitude: number
  longitude: number
}

export type BorneClassee = Borne & { distanceKm: number | null }

export function normaliser(texte: string): string {
  return texte
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim()
}

function mots(texte: string): string[] {
  return normaliser(texte).split(/[^a-z0-9]+/).filter(Boolean)
}

/** Ce qu'on ecrit en abrege sur un panneau : « St-Jean », « Ste-Anne ». */
const ABREGES: Record<string, string> = { saint: 'st', sainte: 'ste' }

/** Les mots d'un champ, plus leur forme abregee quand elle existe. */
function ciblesDe(texte: string): string[] {
  const liste = mots(texte)
  return [...liste, ...liste.map((m) => ABREGES[m]).filter((m): m is string => m !== undefined)]
}

/** Vrai si chaque mot de la requete commence un mot du nom, de l'adresse ou du code. */
export function correspond(borne: Borne, requete: string): boolean {
  const demandes = mots(requete)
  if (demandes.length === 0) return true
  const codeEntier = normaliser(borne.serialNumber)
  const cibles = [
    ...ciblesDe(borne.name),
    ...ciblesDe(borne.addressLine ?? ''),
    ...mots(borne.serialNumber),
  ]
  return demandes.every(
    (m) => codeEntier.startsWith(m) || cibles.some((cible) => cible.startsWith(m)),
  )
}

/** Distance a vol d'oiseau, en kilometres (haversine). */
export function distanceKm(a: Coordonnees, b: Coordonnees): number {
  const R = 6371
  const rad = (deg: number) => (deg * Math.PI) / 180
  const dLat = rad(b.latitude - a.latitude)
  const dLon = rad(b.longitude - a.longitude)
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.sin(dLon / 2) ** 2
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)))
}

/**
 * Filtre puis classe : le code exact d'abord, puis par distance quand on sait
 * ou est la personne, sinon par nom. Une borne sans coordonnees passe en fin
 * de liste plutot que d'etre cachee — elle existe, on ne sait juste pas ou.
 */
export function chercherBornes(
  bornes: readonly Borne[],
  requete: string,
  position: Coordonnees | null,
  max = Infinity,
): BorneClassee[] {
  const code = normaliser(requete)
  const classees: BorneClassee[] = bornes
    .filter((b) => correspond(b, requete))
    .map((b) => ({
      ...b,
      distanceKm:
        position && b.latitude !== null && b.longitude !== null
          ? distanceKm(position, { latitude: b.latitude, longitude: b.longitude })
          : null,
    }))

  classees.sort((a, b) => {
    const exactA = code !== '' && normaliser(a.serialNumber) === code
    const exactB = code !== '' && normaliser(b.serialNumber) === code
    if (exactA !== exactB) return exactA ? -1 : 1
    if (a.distanceKm !== null || b.distanceKm !== null) {
      if (a.distanceKm === null) return 1
      if (b.distanceKm === null) return -1
      if (a.distanceKm !== b.distanceKm) return a.distanceKm - b.distanceKm
    }
    return a.name.localeCompare(b.name, 'fr', { sensitivity: 'base' })
  })

  return classees.slice(0, max)
}

/** « 350 m » en dessous du kilometre, « 2,3 km » au-dessus, dans la langue de l'ecran. */
export function formaterDistance(km: number, lang: string): string {
  if (km < 1) {
    const m = Math.max(10, Math.round(km * 100) * 10)
    return `${new Intl.NumberFormat(lang).format(m)} m`
  }
  const arrondi = km < 10 ? Math.round(km * 10) / 10 : Math.round(km)
  return `${new Intl.NumberFormat(lang, { maximumFractionDigits: 1 }).format(arrondi)} km`
}
