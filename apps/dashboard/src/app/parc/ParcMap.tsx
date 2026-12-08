'use client'

import Script from 'next/script'
import { useEffect, useMemo, useRef, useState } from 'react'

import type { LeafletLayer, LeafletMap } from '../../lib/leaflet-types'
import { useLang } from '../../lib/lang-client'
import { getMapTiles } from '../../lib/map-i18n'
import { pireEtat } from '../../lib/parc/synthese'
import type { EtatBorne, SiteParc } from '../../lib/parc/types'

const LEAFLET_JS_URL = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js'
const LEAFLET_CSS_URL = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css'

/** Teintes des repères. Le texte à côté dit toujours l'état : la couleur ne le porte pas seule. */
export const COULEUR_ETAT: Record<EtatBorne, string> = {
  online: '#15803d',
  low_stock: '#b45309',
  door_open: '#c2410c',
  offline: '#b91c1c',
}

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/**
 * La carte des campings : un repère par site, de la couleur de sa borne la plus
 * à plaindre. Les repères changent de couleur sur place quand un évènement
 * arrive, sans reconstruire la carte, qui perdrait sinon son zoom.
 */
export function ParcMap({
  sites,
  libelles,
}: {
  sites: SiteParc[]
  libelles: { loading: string; aria: string; state: Record<EtatBorne, string>; toTake: string }
}) {
  const lang = useLang()
  const tiles = useMemo(() => getMapTiles(lang), [lang])
  const conteneur = useRef<HTMLDivElement>(null)
  const carte = useRef<LeafletMap | null>(null)
  const reperes = useRef(new Map<string, LeafletLayer>())
  const [pret, setPret] = useState(false)

  // La carte, une fois, quand Leaflet est là.
  useEffect(() => {
    if (!pret || !conteneur.current || carte.current) return
    const L = window.L
    if (!L) return
    const map = L.map(conteneur.current, { zoomControl: true, scrollWheelZoom: false })
    carte.current = map
    L.tileLayer(tiles.url, {
      attribution: tiles.attribution,
      subdomains: tiles.subdomains,
      maxZoom: tiles.maxZoom,
    }).addTo(map)
    return () => {
      map.remove()
      carte.current = null
      reperes.current.clear()
    }
  }, [pret, tiles])

  // Les repères : créés une fois par site, recolorés ensuite.
  useEffect(() => {
    const L = window.L
    const map = carte.current
    if (!pret || !L || !map) return
    for (const s of sites) {
      const etat = pireEtat(s)
      const couleur = COULEUR_ETAT[etat]
      const aPrendre = s.kiosks.reduce((n, k) => n + k.available, 0)
      const popup = `<div style="font-family:system-ui;min-width:160px"><strong>${esc(s.name)}</strong><br>
        <span style="color:${couleur};font-weight:600">${esc(libelles.state[etat])}</span><br>
        ${aPrendre} ${esc(libelles.toTake)}</div>`
      const existant = reperes.current.get(s.id)
      if (existant) {
        existant.setStyle({ color: couleur, fillColor: couleur })
        existant.bindPopup(popup)
      } else {
        reperes.current.set(
          s.id,
          L.circleMarker([s.lat, s.lng], {
            radius: 11,
            color: couleur,
            fillColor: couleur,
            fillOpacity: 0.85,
            weight: 3,
          })
            .addTo(map)
            .bindPopup(popup),
        )
      }
    }
  }, [pret, sites, libelles])

  // Cadrage sur l'ensemble des campings, une seule fois.
  const cadre = useRef(false)
  useEffect(() => {
    const L = window.L
    if (!pret || !L || !carte.current || cadre.current || sites.length === 0) return
    carte.current.fitBounds(L.latLngBounds(sites.map((s) => [s.lat, s.lng] as [number, number])), { padding: [40, 40] })
    cadre.current = true
  }, [pret, sites])

  return (
    <>
      <link rel="stylesheet" href={LEAFLET_CSS_URL} />
      <Script src={LEAFLET_JS_URL} strategy="afterInteractive" onLoad={() => setPret(true)} />
      <div
        ref={conteneur}
        role="region"
        aria-label={libelles.aria}
        className="h-[22rem] w-full overflow-hidden rounded-card border border-gray-200 bg-gray-100 dark:border-white/10 dark:bg-navy-800"
      >
        {!pret && (
          <div className="flex h-full items-center justify-center text-sm text-gray-600 dark:text-white/50">
            {libelles.loading}
          </div>
        )}
      </div>
    </>
  )
}
