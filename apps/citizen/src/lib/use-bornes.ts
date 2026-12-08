'use client'

import { useEffect, useState } from 'react'
import { listerBornes, type Borne } from './bornes'
import { masquageActif, sansBornesDeTest } from './bornes-test'
import { isDemo } from './demo'

export type EtatBornes = 'chargement' | 'ok' | 'erreur'

/**
 * La liste des bornes, chargee une fois pour la page : la recherche et la
 * carte lisent la meme liste, sans deux appels a l'API. Une API injoignable
 * donne une liste vide et l'etat `erreur` — la carte s'affiche quand meme,
 * c'est la liste qui dit qu'elle n'a pas pu se remplir.
 *
 * Les bornes de test n'y figurent pas (voir bornes-test.ts) : la liste est la
 * seule chose masquee, /b/<code> reste joignable.
 */
export function useBornes(): { bornes: Borne[]; etat: EtatBornes } {
  const [bornes, setBornes] = useState<Borne[]>([])
  const [etat, setEtat] = useState<EtatBornes>('chargement')

  useEffect(() => {
    let annule = false
    listerBornes()
      .then((liste) => { if (!annule) { setBornes(sansBornesDeTest(liste, masquageActif(process.env.NEXT_PUBLIC_HIDE_TEST_KIOSKS, isDemo))); setEtat('ok') } })
      .catch(() => { if (!annule) setEtat('erreur') })
    return () => { annule = true }
  }, [])

  return { bornes, etat }
}
