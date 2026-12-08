import type { BorneParc, Casier, EtatBorne } from './types'

/**
 * Où poser les bornes sur le plan d'un site fictif (viewBox 320 × 220).
 * Un site a au plus trois bornes ; au-delà elles se superposent, ce que la
 * démo ne produit pas.
 */
export const EMPLACEMENTS: { x: number; y: number }[] = [
  { x: 92, y: 96 },
  { x: 214, y: 70 },
  { x: 196, y: 150 },
]

export const emplacement = (rang: number) => EMPLACEMENTS[Math.min(rang, EMPLACEMENTS.length - 1)]!

/** La classe de couleur d'une borne ; jamais la couleur seule ne porte le sens. */
export const COULEUR_ETAT: Record<EtatBorne, string> = {
  online: 'fill-brand',
  low_stock: 'fill-warn',
  door_open: 'fill-danger',
  offline: 'fill-ink-muted',
}

export function resumeBorne(b: BorneParc) {
  return {
    aPrendre: b.available,
    libres: b.lockers.filter((c) => c.state === 'idle' && c.kind === null).length,
  }
}

/** Le premier casier libre d'une borne, celui qu'on peut annoncer pour un retour. */
export function casierLibre(b: BorneParc): Casier | undefined {
  return b.lockers.find((c) => c.state === 'idle' && c.kind === null)
}

/** « 12 min », « 2 h 05 » : une durée qu'on lit d'un coup d'œil, sans mot à traduire. */
export function formaterDuree(depuis: string, maintenant: number): string {
  const min = Math.max(0, Math.floor((maintenant - Date.parse(depuis)) / 60_000))
  if (min < 60) return `${min} min`
  const h = Math.floor(min / 60)
  return `${h} h ${String(min % 60).padStart(2, '0')}`
}
