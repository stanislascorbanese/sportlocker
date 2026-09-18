'use client'

import 'maplibre-gl/dist/maplibre-gl.css'

import type { Route } from 'next'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { estPlacee, type Borne, type BornePlacee } from '@/lib/bornes'
import { CENTRE_DEFAUT, EMPRISE_TUILES, styleCarte } from '@/lib/carte-style'
import { useLang } from '@/lib/i18n'
import { useTheme } from '@/lib/theme'

const URL_TUILES = process.env.NEXT_PUBLIC_TUILES_URL ?? ''

/** Copie dans public/ par scripts/copier-worker-maplibre.mjs (voir ce script). */
const URL_WORKER = '/maplibre/maplibre-gl-worker.mjs'

/**
 * Charge MapLibre et pmtiles une seule fois par page, et les regle ensemble.
 *
 * Le worker et le protocole `pmtiles://` sont des reglages globaux de la
 * bibliotheque, pas de l'instance de carte : on les pose au premier appel,
 * les suivants recoivent la meme promesse. Enregistrer le protocole a chaque
 * effet ne cassait rien, mais melangeait reglage global et cycle de vie du
 * composant.
 *
 * Sans `setWorkerUrl`, MapLibre 6 sous webpack construit `new Worker('')` :
 * le worker charge la page HTML comme script, meurt en silence, et la carte
 * reste bloquee « style non charge » sans jamais lever d'erreur. C'etait le
 * blocage `style=NON · source=declaree · tuiles=NON` des deux soirees.
 */
let maplibrePret: Promise<typeof import('maplibre-gl')> | undefined
function chargerMapLibre() {
  maplibrePret ??= Promise.all([import('maplibre-gl'), import('pmtiles')]).then(
    ([maplibre, { Protocol }]) => {
      maplibre.setWorkerUrl(URL_WORKER)
      maplibre.addProtocol('pmtiles', new Protocol().tile)
      return maplibre
    },
  )
  return maplibrePret
}

/**
 * Carte publique des bornes.
 *
 * MapLibre et pmtiles sont charges dynamiquement : ~1,3 Mo de JS qu'on ne fait
 * pas payer aux vacanciers qui arrivent par le QR code, c'est-a-dire la
 * majorite. Ils ne touchent jamais cette page.
 *
 * Les tuiles sont un fichier .pmtiles unique sur R2, lu par requetes HTTP
 * partielles (`Range`). Pas de serveur de tuiles, pas de cout a la requete.
 *
 * La liste des bornes vient du parent : la recherche au-dessus lit la meme
 * liste, et une API injoignable ne doit pas effacer le fond de plan — c'est la
 * liste qui dit qu'elle n'a pas pu se remplir, pas la carte.
 */
export function CarteBornes({ bornes }: { bornes: Borne[] }) {
  const conteneur = useRef<HTMLDivElement>(null)
  const router = useRouter()
  const { t } = useLang()
  const { theme } = useTheme()
  const [etat, setEtat] = useState<'chargement' | 'prete' | 'erreur'>('chargement')
  const [cause, setCause] = useState<string | null>(null)
  // L'instance vivante, pour l'effet des marqueurs. `version` change quand
  // une nouvelle carte remplace l'ancienne (changement de theme), pour que
  // les marqueurs soient reposes dessus.
  const carteRef = useRef<CarteVivante | null>(null)
  const [version, setVersion] = useState(0)

  // Depend de `theme` seulement : la carte se reconstruit pour changer de
  // palette. Mesure en dev le 17/09 avec un `console.count` en tete d'effet :
  // un passage par montage, pas de boucle.
  useEffect(() => {
    if (!conteneur.current) return
    let carte: { remove: () => void } | null = null
    let delai: ReturnType<typeof setTimeout> | undefined
    let observateur: ResizeObserver | undefined
    let annule = false

    ;(async () => {
      try {
        const { Map, NavigationControl } = await chargerMapLibre()
        if (annule || !conteneur.current) return

        const m = new Map({
          container: conteneur.current,
          style: styleCarte(URL_TUILES, theme === 'dark' ? 'sombre' : 'clair'),
          center: CENTRE_DEFAUT,
          zoom: 10,
          // On borne la navigation a l'emprise des tuiles : hors de cette zone
          // il n'y a rien a afficher, et un ecran vide sans explication est
          // pire qu'une limite douce.
          minZoom: 8,
          maxZoom: 17,
          maxBounds: EMPRISE_TUILES,
          attributionControl: { compact: true },
        })
        if (annule) { m.remove(); return }
        carte = m
        m.addControl(new NavigationControl({ showCompass: false }), 'bottom-right')

        // MapLibre mesure son conteneur a la construction. Si la hauteur
        // arrive apres (mise en page flex resolue plus tard, rotation de
        // l'ecran), il faut le lui dire — sinon il attend indefiniment, sans
        // jamais lever d'erreur.
        observateur = new ResizeObserver(() => m.resize())
        observateur.observe(conteneur.current)

        carteRef.current = { carte: m, marqueurs: [], cadree: false }
        setVersion((v) => v + 1)

        // `termine` : la carte a repondu, en bien ou en mal. Une erreur qui
        // arrive apres `load` (un glyphe qui manque en se deplacant) se
        // journalise mais ne recouvre pas une carte qui marche.
        let termine = false
        m.on('load', () => {
          termine = true
          if (!annule) setEtat('prete')
        })

        // Sans ca, une tuile qui ne se charge pas laisse un spinner infini :
        // `load` n'arrive jamais et le try/catch ci-dessus est deja passe.
        // Une erreur explicite vaut mieux qu'une attente sans fin.
        m.on('error', (e) => {
          const err = e.error ?? e
          console.error('[carte]', err)
          if (annule || termine) return
          termine = true
          setCause(err instanceof Error ? err.message : String(err))
          setEtat('erreur')
        })

        // Filet de securite : si ni `load` ni `error` ne viennent (requete qui
        // pend, reseau qui ne repond pas), on cesse de faire patienter.
        delai = setTimeout(() => {
          if (annule || termine) return
          termine = true
          setCause('aucune reponse apres 20 s')
          setEtat('erreur')
        }, 20_000)
      } catch (err) {
        console.error('[carte]', err)
        if (annule) return
        setCause(err instanceof Error ? err.message : String(err))
        setEtat('erreur')
      }
    })()

    return () => {
      annule = true
      clearTimeout(delai)
      observateur?.disconnect()
      carteRef.current = null
      carte?.remove()
    }
  }, [theme])

  // Les marqueurs suivent la liste : poses quand elle arrive, reposes quand
  // la carte change de theme, retires si la liste change.
  useEffect(() => {
    const vivante = carteRef.current
    if (!vivante) return
    let annule = false

    ;(async () => {
      const { Marker } = await chargerMapLibre()
      if (annule || carteRef.current !== vivante) return

      for (const ancien of vivante.marqueurs) ancien.remove()
      vivante.marqueurs = []

      const placees = bornes.filter(estPlacee)
      for (const b of placees) {
        const el = document.createElement('button')
        el.type = 'button'
        el.className = 'marqueur-borne'
        el.dataset.vide = b.idleLockers === 0 ? '1' : '0'
        el.textContent = String(b.idleLockers)
        el.setAttribute('aria-label', etiquette(b, t.carte.disponibles, t.carte.vide))
        el.addEventListener('click', () => {
          router.push(`/b/${encodeURIComponent(b.serialNumber)}` as Route)
        })
        vivante.marqueurs.push(
          new Marker({ element: el }).setLngLat([b.longitude, b.latitude]).addTo(vivante.carte),
        )
      }

      // Si des bornes existent, on cadre dessus plutot que sur un centre fixe
      // — une fois : pas a chaque rafraichissement de la liste, la personne
      // a peut-etre deja deplace la carte.
      if (placees.length > 0 && !vivante.cadree) {
        vivante.cadree = true
        const lons = placees.map((b) => b.longitude)
        const lats = placees.map((b) => b.latitude)
        vivante.carte.fitBounds(
          [[Math.min(...lons), Math.min(...lats)], [Math.max(...lons), Math.max(...lats)]],
          { padding: 64, maxZoom: 14, animate: false },
        )
      }
    })()

    return () => { annule = true }
  }, [bornes, version, router, t])

  return (
    <div className="relative flex-1">
      <div ref={conteneur} className="h-[60vh] min-h-[22rem] w-full overflow-hidden rounded-card" />
      {etat !== 'prete' && (
        <div className="absolute inset-0 grid place-items-center rounded-card bg-surface-2 px-6 text-center">
          <div>
            <p className="text-ink-muted">
              {etat === 'erreur' ? t.carte.erreur : t.carte.chargement}
            </p>
            {/* En developpement seulement : la cause reelle, sous les yeux,
                plutot qu'a chercher dans la console. */}
            {process.env.NODE_ENV !== 'production' && cause && (
              <p className="mt-3 max-w-md break-words font-mono text-meta text-danger">{cause}</p>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

interface CarteVivante {
  carte: import('maplibre-gl').Map
  marqueurs: import('maplibre-gl').Marker[]
  /** Deja cadree sur les bornes : on ne le refait pas dans le dos de la personne. */
  cadree: boolean
}

function etiquette(b: BornePlacee, dispo: string, vide: string): string {
  return b.idleLockers === 0
    ? `${b.name} — ${vide}`
    : `${b.name} — ${b.idleLockers} ${dispo}`
}
