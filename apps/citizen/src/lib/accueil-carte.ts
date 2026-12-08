import type { Borne } from './bornes'
import type { BorneParc, Parc } from './parc/types'
import { chercherBornes, type Coordonnees } from './recherche-bornes'

/**
 * La logique de l'accueil « carte d'abord », sans React ni MapLibre : ce qui se
 * teste. L'écran ne fait que la brancher.
 */

/* ----------------------------------------------------------------- états */

/** Ce que dit un marqueur : jamais la couleur seule, toujours une forme et un mot. */
export type EtatMarqueur = 'service' | 'bas' | 'vide' | 'horsligne'

/** En dessous (ou égal), on prévient que le stock est bas. */
export const SEUIL_STOCK_BAS = 2

const HORS_LIGNE = new Set(['offline', 'maintenance', 'inactive', 'decommissioned'])

/**
 * `articles` est le nombre d'articles à prendre, ou `null` tant qu'on ne le
 * sait pas : sans chiffre, on ne conclut ni « vide » ni « bas » (seul le statut
 * `low_stock` de la borne le dit).
 */
export function etatDe(statut: string, articles: number | null): EtatMarqueur {
  if (HORS_LIGNE.has(statut)) return 'horsligne'
  if (articles === 0) return 'vide'
  if (statut === 'low_stock' || (articles !== null && articles <= SEUIL_STOCK_BAS)) return 'bas'
  return 'service'
}

/** Une borne telle que l'écran la montre : liste de l'API + suivi en direct si on en a un. */
export type BorneVue = Borne & {
  etat: EtatMarqueur
  /**
   * Articles à prendre, ou `null` tant qu'on ne le sait pas. Ce n'est PAS
   * `idleLockers` : un casier libre est un casier vide.
   */
  articles: number | null
  /** Casiers libres, prêts à recevoir un article rendu. */
  casiersLibres: number
  distanceKm: number | null
  parc: BorneParc | null
}

export function composerVues(
  bornes: readonly Borne[],
  parc: Parc | null,
  position: Coordonnees | null,
  stocks: ReadonlyMap<string, number> = new Map(),
): BorneVue[] {
  const direct = new Map<string, BorneParc>()
  for (const site of parc?.sites ?? []) for (const k of site.kiosks) direct.set(k.serial, k)

  return chercherBornes(bornes, '', position).map((b) => {
    const suivi = direct.get(b.serialNumber) ?? null
    const articles = suivi ? suivi.available : (stocks.get(b.serialNumber) ?? null)
    const casiersLibres = suivi
      ? suivi.lockers.filter((c) => c.state === 'idle' && c.kind === null).length
      : b.idleLockers
    return {
      ...b,
      articles,
      casiersLibres,
      parc: suivi,
      etat: etatDe(suivi ? suivi.status : b.status, articles),
    }
  })
}

/** La plus proche, quand on sait où est la personne ; sinon personne, on ne devine pas. */
export function bornePlusProche(vues: readonly BorneVue[]): BorneVue | null {
  let meilleure: BorneVue | null = null
  for (const v of vues) {
    if (v.distanceKm === null) continue
    if (meilleure === null || v.distanceKm < (meilleure.distanceKm ?? Infinity)) meilleure = v
  }
  return meilleure
}

/** Une seule borne à montrer : inutile de faire chercher, on l'ouvre. */
export function ouvertureDirecte(vues: readonly BorneVue[]): string | null {
  return vues.length === 1 ? vues[0]!.serialNumber : null
}

/* ------------------------------------------------------------- clusters */

export interface PointCarte {
  id: string
  lng: number
  lat: number
}

export interface Groupe {
  /** Centre du groupe : moyenne de ses membres. */
  lng: number
  lat: number
  membres: string[]
}

/** Projection Web Mercator en pixels, pour un zoom donné (tuiles de 512 px, comme MapLibre). */
function enPixels(lng: number, lat: number, zoom: number): { x: number; y: number } {
  const taille = 512 * 2 ** zoom
  const sin = Math.sin((Math.max(-85.05, Math.min(85.05, lat)) * Math.PI) / 180)
  return {
    x: ((lng + 180) / 360) * taille,
    y: (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * taille,
  }
}

/**
 * Regroupe les points qui tomberaient sous le même doigt : à un zoom donné,
 * deux marqueurs plus proches que `cellulePx` se recouvriraient et on ne
 * pourrait pas viser l'un sans toucher l'autre. Grille simple, sans dépendance :
 * on a une poignée de bornes, pas dix mille.
 */
export function regrouper(points: readonly PointCarte[], zoom: number, cellulePx = 56): Groupe[] {
  const cases = new Map<string, PointCarte[]>()
  for (const p of points) {
    const { x, y } = enPixels(p.lng, p.lat, zoom)
    const cle = `${Math.floor(x / cellulePx)}:${Math.floor(y / cellulePx)}`
    const dedans = cases.get(cle)
    if (dedans) dedans.push(p)
    else cases.set(cle, [p])
  }
  return [...cases.values()].map((m) => ({
    lng: m.reduce((s, p) => s + p.lng, 0) / m.length,
    lat: m.reduce((s, p) => s + p.lat, 0) / m.length,
    membres: m.map((p) => p.id),
  }))
}

/* ----------------------------------------------------------------- volet */

export type Hauteur = 'reduit' | 'mi' | 'plein'
export const HAUTEURS: readonly Hauteur[] = ['reduit', 'mi', 'plein']

export function hauteurSuivante(h: Hauteur, sens: 1 | -1): Hauteur {
  const i = HAUTEURS.indexOf(h) + sens
  return HAUTEURS[Math.max(0, Math.min(HAUTEURS.length - 1, i))]!
}

/** Le tap sur la poignée : monte d'un cran, et redescend tout en bas une fois en haut. */
export function hauteurAuTouche(h: Hauteur): Hauteur {
  return h === 'plein' ? 'reduit' : hauteurSuivante(h, 1)
}

/**
 * Où s'arrête le volet après un glissement. `deltaY` est négatif quand le doigt
 * monte. Sous le seuil, on revient où l'on était : un doigt qui tremble ne doit
 * pas faire sauter le volet.
 */
export function hauteurApresGlisse(h: Hauteur, deltaY: number, seuilPx = 48): Hauteur {
  if (deltaY <= -seuilPx) return hauteurSuivante(h, 1)
  if (deltaY >= seuilPx) return hauteurSuivante(h, -1)
  return h
}

/** Toucher un marqueur ouvre le détail ; un volet déjà ouvert plus haut n'est pas refermé. */
export function hauteurApresSelection(h: Hauteur): Hauteur {
  return h === 'reduit' ? 'mi' : h
}

/** Les flèches du clavier sur la poignée : haut agrandit, bas réduit. */
export function hauteurAuClavier(h: Hauteur, touche: string): Hauteur | null {
  if (touche === 'ArrowUp') return hauteurSuivante(h, 1)
  if (touche === 'ArrowDown') return hauteurSuivante(h, -1)
  if (touche === 'Home') return 'reduit'
  if (touche === 'End') return 'plein'
  if (touche === 'Escape') return 'reduit'
  return null
}

/* ------------------------------------------------------------- repli */

export type EtatFond = 'chargement' | 'prete' | 'erreur'

export interface Affichage {
  /** Le fond de carte est celui des tuiles, ou un aplat neutre sans elles. */
  fond: 'tuiles' | 'neutre'
  /** Un message à dire, sinon rien : jamais d'écran vide sans un mot. */
  message: 'chargement' | 'erreur' | 'aucune-borne' | null
  /** Sans tuiles, on met la liste en avant ; elle reste atteignable dans tous les cas. */
  listeEnAvant: boolean
}

export function affichageCarte(etat: EtatFond, nbBornes: number, bornesChargees: boolean): Affichage {
  const aucune = bornesChargees && nbBornes === 0
  if (etat === 'erreur') {
    return { fond: 'neutre', message: 'erreur', listeEnAvant: true }
  }
  return {
    fond: 'tuiles',
    message: etat === 'chargement' ? 'chargement' : aucune ? 'aucune-borne' : null,
    listeEnAvant: false,
  }
}
