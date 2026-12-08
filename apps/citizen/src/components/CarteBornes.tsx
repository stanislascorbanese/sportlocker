'use client'

import 'maplibre-gl/dist/maplibre-gl.css'

import { useEffect, useRef, useState } from 'react'
import { regrouper, type BorneVue, type EtatFond } from '@/lib/accueil-carte'
import { estPlacee } from '@/lib/bornes'
import { CENTRE_DEFAUT, EMPRISE_TUILES, styleCarte } from '@/lib/carte-style'
import { useLang } from '@/lib/i18n'
import type { Coordonnees } from '@/lib/recherche-bornes'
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
 * La carte d'accueil : les bornes, leur etat, et rien d'autre.
 *
 * MapLibre et pmtiles sont charges dynamiquement : ~1,3 Mo de JS qu'on ne fait
 * pas payer aux vacanciers qui arrivent par le QR code, c'est-a-dire la
 * majorite. Ils ne touchent jamais /b/<code>.
 *
 * Les tuiles sont un fichier .pmtiles unique sur R2, lu par requetes HTTP
 * partielles (`Range`). Pas de serveur de tuiles, pas de cout a la requete.
 *
 * Cette carte ne decide de rien : elle montre les bornes qu'on lui donne,
 * regroupees quand elles se recouvriraient, et dit laquelle on touche. Le volet,
 * la recherche et le repli sans tuiles vivent dans l'ecran qui l'enveloppe. Sans
 * tuiles (reseau coupe, fichier absent), les marqueurs restent la, poses sur un
 * aplat neutre : la carte dit ou sont les bornes meme sans fond de plan.
 */
/** Ce que les commandes flottantes masquent en haut de la carte, en px. */
const HAUT_LIBRE_PX = 190

export interface CadrageCarte {
  /** Change pour demander un nouveau cadrage ; les memes points ne recadrent pas. */
  cle: number
  points: [number, number][]
}

export function CarteBornes({
  vues,
  selection,
  onSelect,
  position,
  cadrage,
  reserveBas,
  onFond,
}: {
  vues: BorneVue[]
  selection: string | null
  onSelect: (serial: string) => void
  position: Coordonnees | null
  cadrage: CadrageCarte | null
  /** Hauteur que le volet masque en bas, en px : le cadrage la laisse libre. */
  reserveBas: number
  onFond: (etat: EtatFond) => void
}) {
  const conteneur = useRef<HTMLDivElement>(null)
  const { t } = useLang()
  const { theme } = useTheme()
  const [etat, setEtat] = useState<EtatFond>('chargement')
  const [cause, setCause] = useState<string | null>(null)
  // L'instance vivante, pour les effets des marqueurs. `version` change quand
  // une nouvelle carte remplace l'ancienne (changement de theme), pour que
  // les marqueurs soient reposes dessus.
  const carteRef = useRef<CarteVivante | null>(null)
  const [version, setVersion] = useState(0)
  const [zoom, setZoom] = useState(10)
  const onSelectRef = useRef(onSelect)
  onSelectRef.current = onSelect
  const reserve = useRef(reserveBas)
  reserve.current = reserveBas

  useEffect(() => onFond(etat), [etat, onFond])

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
        // En haut a droite : le bas est a la poignee du volet.
        m.addControl(new NavigationControl({ showCompass: false }), 'top-right')

        // MapLibre mesure son conteneur a la construction. Si la hauteur
        // arrive apres (mise en page flex resolue plus tard, rotation de
        // l'ecran), il faut le lui dire — sinon il attend indefiniment, sans
        // jamais lever d'erreur.
        observateur = new ResizeObserver(() => m.resize())
        observateur.observe(conteneur.current)

        carteRef.current = { carte: m, marqueurs: [], vous: null, signature: '' }
        m.on('zoomend', () => setZoom(Math.round(m.getZoom() * 2) / 2))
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

  // Les marqueurs suivent la liste, le zoom (regroupement), la borne choisie et
  // l'etat en direct. Reposes seulement si quelque chose a change : un
  // rafraichissement du suivi qui ne bouge rien ne doit pas faire perdre le
  // focus clavier.
  useEffect(() => {
    const vivante = carteRef.current
    if (!vivante) return
    let annule = false

    ;(async () => {
      const { Marker } = await chargerMapLibre()
      if (annule || carteRef.current !== vivante) return

      const placees = vues.filter(estPlacee)
      const groupes = regrouper(
        placees.map((b) => ({ id: b.serialNumber, lng: b.longitude, lat: b.latitude })),
        zoom,
      ).sort((a, b) => a.lng - b.lng || b.lat - a.lat)
      const parSerial = new globalThis.Map(placees.map((b) => [b.serialNumber, b] as const))

      const signature = JSON.stringify([
        t.accueil.etats,
        selection,
        groupes.map((g) => [
          g.membres,
          g.membres.map((s) => parSerial.get(s)?.articles),
          g.membres.map((s) => parSerial.get(s)?.etat),
        ]),
      ])
      if (signature === vivante.signature) return
      vivante.signature = signature

      const focus = document.activeElement
      const refocaliser = focus instanceof HTMLElement && focus.dataset.marqueur
        ? focus.dataset.marqueur
        : null

      for (const ancien of vivante.marqueurs) ancien.remove()
      vivante.marqueurs = []

      for (const g of groupes) {
        // L'element que MapLibre deplace porte un `transform` en ligne : on ne
        // pose donc ni style ni transition dessus, seulement sur le bouton dedans.
        const el = document.createElement('div')
        const bouton = document.createElement('button')
        bouton.type = 'button'
        el.append(bouton)

        if (g.membres.length === 1) {
          const b = parSerial.get(g.membres[0]!)!
          bouton.className = 'marqueur-borne'
          bouton.dataset.etat = b.etat
          bouton.dataset.marqueur = b.serialNumber
          bouton.textContent = texteMarqueur(b)
          bouton.setAttribute('aria-pressed', String(selection === b.serialNumber))
          bouton.setAttribute('aria-label', etiquette(b, t.accueil.etats[b.etat], t.carte.aPrendre))
          bouton.addEventListener('click', () => onSelectRef.current(b.serialNumber))
        } else {
          const membres = g.membres.map((s) => parSerial.get(s)!)
          const connus = membres.filter((b) => b.etat !== 'horsligne' && b.articles !== null)
          const articles = connus.length === 0 ? null : connus.reduce((n, b) => n + (b.articles ?? 0), 0)
          bouton.className = 'marqueur-groupe'
          bouton.dataset.marqueur = `groupe:${g.membres.join('+')}`
          bouton.textContent = String(membres.length)
          bouton.setAttribute('aria-label', t.accueil.groupe(membres.length, articles))
          bouton.addEventListener('click', () => {
            const lons = membres.map((b) => b.longitude)
            const lats = membres.map((b) => b.latitude)
            vivante.carte.fitBounds(
              [[Math.min(...lons), Math.min(...lats)], [Math.max(...lons), Math.max(...lats)]],
              { padding: 80, maxZoom: 17, duration: mouvementReduit() ? 0 : 350 },
            )
          })
        }
        vivante.marqueurs.push(
          new Marker({ element: el, anchor: 'center' }).setLngLat([g.lng, g.lat]).addTo(vivante.carte),
        )
      }

      if (refocaliser) {
        const retour = conteneur.current?.querySelector<HTMLElement>(`[data-marqueur="${CSS.escape(refocaliser)}"]`)
        retour?.focus({ preventScroll: true })
      }
    })()

    return () => { annule = true }
  }, [vues, selection, zoom, version, t])

  // La borne choisie (au marqueur ou a la recherche) vient au centre de ce que
  // le volet laisse voir.
  useEffect(() => {
    const vivante = carteRef.current
    const b = vues.find((v) => v.serialNumber === selection)
    if (!vivante || !b || !estPlacee(b)) return
    vivante.carte.easeTo({
      center: [b.longitude, b.latitude],
      zoom: Math.max(vivante.carte.getZoom(), 13),
      offset: [0, (HAUT_LIBRE_PX - reserve.current) / 2],
      duration: mouvementReduit() ? 0 : 400,
    })
    // Les vues changent a chaque tic du suivi en direct : seule la borne choisie recadre.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selection, version])

  // Cadrage demande par l'ecran : a l'arrivee sur toutes les bornes, ou sur
  // « Pres de moi ». Rejoue apres un changement de theme pour garder la vue.
  useEffect(() => {
    const vivante = carteRef.current
    if (!vivante || !cadrage || cadrage.points.length === 0) return
    const lons = cadrage.points.map((p) => p[0])
    const lats = cadrage.points.map((p) => p[1])
    vivante.carte.fitBounds(
      [[Math.min(...lons), Math.min(...lats)], [Math.max(...lons), Math.max(...lats)]],
      {
        padding: { top: HAUT_LIBRE_PX, left: 56, right: 56, bottom: reserve.current + 48 },
        maxZoom: 14,
        duration: 0,
      },
    )
  }, [cadrage, version])

  // La personne elle-meme, en un point : pas stockee, pas envoyee, juste dessinee.
  useEffect(() => {
    const vivante = carteRef.current
    if (!vivante) return
    let annule = false
    ;(async () => {
      const { Marker } = await chargerMapLibre()
      if (annule || carteRef.current !== vivante) return
      vivante.vous?.remove()
      vivante.vous = null
      if (!position) return
      const el = document.createElement('div')
      el.className = 'marqueur-vous'
      el.setAttribute('role', 'img')
      el.setAttribute('aria-label', t.accueil.vous)
      vivante.vous = new Marker({ element: el }).setLngLat([position.longitude, position.latitude]).addTo(vivante.carte)
    })()
    return () => { annule = true }
  }, [position, version, t])

  // Flèches : d'un marqueur au suivant, dans l'ordre de gauche à droite. Le Tab
  // fait déjà le tour, mais sur une carte on attend les flèches.
  function surTouche(e: React.KeyboardEvent<HTMLDivElement>) {
    const sens = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0
    if (sens === 0 || !(e.target instanceof HTMLElement) || !e.target.dataset.marqueur) return
    const tous = [...(conteneur.current?.querySelectorAll<HTMLElement>('[data-marqueur]') ?? [])]
    const i = tous.indexOf(e.target)
    const suivant = tous[(i + sens + tous.length) % tous.length]
    if (suivant && suivant !== e.target) {
      e.preventDefault()
      suivant.focus()
    }
  }

  return (
    <div
      className={`absolute inset-0 ${etat === 'erreur' ? 'bg-surface-2' : ''}`}
      role="group"
      aria-label={t.accueil.carteAria}
      onKeyDown={surTouche}
    >
      <div ref={conteneur} className="h-full w-full overflow-hidden" />
      {/* En developpement seulement : la cause reelle, sous les yeux, plutot
          qu'a chercher dans la console. */}
      {process.env.NODE_ENV !== 'production' && etat === 'erreur' && cause && (
        <p className="absolute inset-x-4 bottom-52 max-w-md break-words font-mono text-meta text-danger">{cause}</p>
      )}
    </div>
  )
}

function mouvementReduit(): boolean {
  return typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
}

interface CarteVivante {
  carte: import('maplibre-gl').Map
  marqueurs: import('maplibre-gl').Marker[]
  vous: import('maplibre-gl').Marker | null
  /** Ce qui est dessine : si rien n'a change, on ne touche a rien. */
  signature: string
}

/** Un tiret hors ligne, un point tant que le stock est inconnu (jamais un chiffre inventé), sinon le nombre d'articles. */
function texteMarqueur(b: BorneVue): string {
  if (b.etat === 'horsligne') return '–'
  return b.articles === null ? '•' : String(b.articles)
}

function etiquette(b: BorneVue, etat: string, aPrendre: (n: number) => string): string {
  if (b.etat === 'horsligne' || b.articles === null) return `${b.name} — ${etat}`
  return `${b.name} — ${etat}, ${aPrendre(b.articles)}`
}
