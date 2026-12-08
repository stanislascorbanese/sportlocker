'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { ouvrirParc, type FluxParc } from './client'
import { calculerAlertes } from './simulateur'
import type { Evenement, Parc, Scenario, Source } from './types'

const GARDER = 400

/**
 * Le parc en direct, pour un écran.
 *
 * `NEXT_PUBLIC_API_URL` vide ou API muette : simulateur local. Dans les deux
 * cas `source` dit d'où viennent les points, pour que l'écran puisse écrire
 * « démonstration » quand ce n'est pas un vrai suivi.
 */
export function useParc(options: { actif?: boolean } = {}) {
  const actif = options.actif ?? true
  const [parc, setParc] = useState<Parc | null>(null)
  const [journal, setJournal] = useState<Evenement[]>([])
  const [source, setSource] = useState<Source | null>(null)
  const [scenario, setScenarioEtat] = useState<Scenario>('journee-calme')
  const flux = useRef<FluxParc | null>(null)

  useEffect(() => {
    if (!actif) return
    let annule = false
    void ouvrirParc({
      apiUrl: process.env.NEXT_PUBLIC_API_URL,
      onParc: (p) => !annule && setParc(p),
      onEvenement: (ev) => !annule && setJournal((j) => [...j, ev].slice(-GARDER)),
    }).then((f) => {
      if (annule) return f.fermer()
      flux.current = f
      setSource(f.source)
    })
    return () => {
      annule = true
      flux.current?.fermer()
      flux.current = null
    }
  }, [actif])

  const changerScenario = useCallback(async (s: Scenario) => {
    setScenarioEtat(s)
    await flux.current?.changerScenario(s)
  }, [])

  return {
    parc,
    journal,
    source,
    scenario,
    changerScenario,
    alertes: parc ? calculerAlertes(parc, journal) : [],
  }
}
