'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import type { Coordonnees } from './recherche-bornes'

export type EtatPosition = 'inconnue' | 'demandee' | 'connue' | 'refusee' | 'indisponible'

export interface PositionConnue extends Coordonnees {
  /** Rayon d'incertitude annonce par le telephone, en metres. */
  precision: number
}

/**
 * La position du telephone, demandee une seule fois et seulement quand on en
 * a besoin — au premier geste vers la recherche, pas a l'ouverture de la page.
 * Une autorisation demandee sans intention visible est celle qu'on refuse le
 * plus, et un refus est definitif pour le navigateur.
 *
 * Refus ou absence de GPS : la liste se classe par nom, sans distance. Rien
 * n'est bloque ici ; c'est l'emprunt sans QR qui, lui, exigera une position.
 */
export function usePosition() {
  const [etat, setEtat] = useState<EtatPosition>('inconnue')
  const [position, setPosition] = useState<PositionConnue | null>(null)
  const demandee = useRef(false)

  const demander = useCallback(() => {
    if (demandee.current) return
    demandee.current = true
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      setEtat('indisponible')
      return
    }
    setEtat('demandee')
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setPosition({
          latitude: p.coords.latitude,
          longitude: p.coords.longitude,
          precision: p.coords.accuracy,
        })
        setEtat('connue')
      },
      (err) => setEtat(err.code === err.PERMISSION_DENIED ? 'refusee' : 'indisponible'),
      // Pas de haute precision : pour classer une liste, 50 m suffisent, et le
      // GPS fin met dix secondes a se caler dehors.
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 60_000 },
    )
  }, [])

  // Si l'autorisation a deja ete donnee lors d'une visite precedente, autant
  // s'en servir tout de suite : aucune fenetre ne s'affichera.
  useEffect(() => {
    if (typeof navigator === 'undefined' || !navigator.permissions?.query) return
    let annule = false
    navigator.permissions
      .query({ name: 'geolocation' })
      .then((p) => { if (!annule && p.state === 'granted') demander() })
      .catch(() => { /* navigateurs sans l'API Permissions : on attend le geste */ })
    return () => { annule = true }
  }, [demander])

  return { position, etat, demander }
}
