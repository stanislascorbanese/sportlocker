import type { Borne } from './bornes'
import { normaliser } from './recherche-bornes'

/**
 * Les bornes de test, à ne pas montrer dans la liste publique.
 *
 * On masque seulement la LISTE (accueil, recherche). Une borne reste joignable
 * par son QR code ou par /b/<code> : un technicien qui essaie une borne neuve
 * n'a pas à la voir apparaître chez les vacanciers pour la tester. Rien n'est
 * modifié côté API ni en base.
 */

/** Les mots d'un nom, sans accents ni casse ni espaces en double. */
function motsDe(nom: string): string {
  return normaliser(nom).split(/[^a-z0-9]+/).filter(Boolean).join(' ')
}

/** Les noms relevés en production en décembre 2026 (comparés sans accents ni casse). */
export const NOMS_BORNES_DE_TEST = [
  'Demo firmware-sim',
  'distributeur Alex',
  'Distributeur test LRSY',
  'Icam La roche',
].map(motsDe)

/** « Plage des Demoiselles » ne doit pas tomber : on compare des mots entiers. */
const MOTS_DE_TEST = new Set(['test', 'demo'])

export function estBorneDeTest(borne: Pick<Borne, 'name'>): boolean {
  const nom = motsDe(borne.name)
  if (NOMS_BORNES_DE_TEST.includes(nom)) return true
  return nom.split(' ').some((mot) => MOTS_DE_TEST.has(mot))
}

/**
 * Le réglage : NEXT_PUBLIC_HIDE_TEST_KIOSKS = « 1 » / « true » force le masquage,
 * « 0 » / « false » le coupe. Sans valeur, on masque, sauf en mode démo où les
 * bornes d'exemple s'appellent justement « démo ».
 */
export function masquageActif(reglage: string | undefined, modeDemo: boolean): boolean {
  const v = reglage?.trim().toLowerCase()
  if (v === '1' || v === 'true') return true
  if (v === '0' || v === 'false') return false
  return !modeDemo
}

export function sansBornesDeTest<T extends Pick<Borne, 'name'>>(liste: T[], actif: boolean): T[] {
  return actif ? liste.filter((b) => !estBorneDeTest(b)) : liste
}
