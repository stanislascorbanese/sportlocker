/**
 * Le rappel de retour : sans push, sans compte, sans rien stocker.
 *
 * Il ne vit que tant que la page d'emprunt est ouverte et se calcule sur
 * l'horloge du téléphone et l'heure de sortie que l'API a déjà renvoyée.
 */

/** Au-delà de cette durée, l'écran invite à rendre l'article (en minutes). */
export const SEUIL_RAPPEL_MIN = 120

export function minutesDepuis(depuis: string, maintenant: number): number {
  const t = Date.parse(depuis)
  if (Number.isNaN(t)) return 0
  return Math.max(0, Math.floor((maintenant - t) / 60_000))
}

export function rappelDu(depuis: string, maintenant: number, seuilMin: number = SEUIL_RAPPEL_MIN): boolean {
  return minutesDepuis(depuis, maintenant) >= seuilMin
}
