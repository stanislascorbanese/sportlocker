'use client'

import type { Route } from 'next'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import { List, LocateFixed, Map as IconeCarte, Search, X } from 'lucide-react'
import { CarteBornes, type CadrageCarte } from '@/components/CarteBornes'
import { Note, TopBar } from '@/components/Chrome'
import { InvitationInstaller } from '@/components/InvitationInstaller'
import { RechercheBornes } from '@/components/RechercheBornes'
import { VoletBorne } from '@/components/VoletBorne'
import {
  affichageCarte,
  bornePlusProche,
  composerVues,
  hauteurApresSelection,
  ouvertureDirecte,
  type EtatFond,
  type Hauteur,
} from '@/lib/accueil-carte'
import { estPlacee } from '@/lib/bornes'
import { isDemo } from '@/lib/demo'
import { useLang } from '@/lib/i18n'
import { useParc } from '@/lib/parc/use-parc'
import { usePosition } from '@/lib/position'
import { chercherBornes, formaterDistance } from '@/lib/recherche-bornes'
import { getLoanId } from '@/lib/session'
import { useStockBornes } from '@/lib/stock-bornes'
import { useBornes } from '@/lib/use-bornes'

/** Ce que le volet réduit masque en bas de la carte, pour recadrer au-dessus. */
const RESERVE_REDUIT_PX = 188

/**
 * L'accueil : on arrive sur la carte.
 *
 * Le chemin le plus court reste le QR code collé sur la borne, qui mène droit à
 * /b/<code> — rien ici n'y change. On arrive sur cet écran quand on n'a pas de
 * borne sous les yeux : la carte montre où elles sont, combien d'articles
 * chacune contient et si elle est en état de servir ; toucher une borne ouvre
 * son détail dans le volet du bas.
 *
 * La liste (et la recherche par code) n'a pas disparu : un bouton y mène, et
 * elle prend la place de la carte d'office quand les tuiles ne se chargent pas.
 * Tout ce qu'on fait ici se fait aussi sans la carte, au clavier comme au
 * lecteur d'écran.
 *
 * La position n'est demandée qu'au toucher de « Près de moi » — jamais à
 * l'ouverture, ni au premier geste vers la recherche. Elle sert à classer et à
 * centrer ; elle n'est ni stockée ni envoyée.
 */
export function AccueilCarte() {
  const { t, lang } = useLang()
  const router = useRouter()
  const idRecherche = useId()
  const { bornes, etat: etatBornes } = useBornes()
  const { position, etat: etatPosition, demander } = usePosition()
  // Le suivi en direct n'existe qu'en démonstration : ailleurs, il montrerait
  // des bornes inventées à de vrais vacanciers.
  const { parc } = useParc({ actif: isDemo })

  const [mode, setMode] = useState<'carte' | 'liste'>('carte')
  const [selection, setSelection] = useState<string | null>(null)
  const [hauteur, setHauteur] = useState<Hauteur>('reduit')
  const [fond, setFond] = useState<EtatFond>('chargement')
  const [cadrage, setCadrage] = useState<CadrageCarte | null>(null)
  const [focusCle, setFocusCle] = useState(0)
  const [veutProche, setVeutProche] = useState(false)
  const [requete, setRequete] = useState('')
  const [loanId, setLoanId] = useState<string | null>(null)
  const cadree = useRef(false)
  const ouverte = useRef(false)

  useEffect(() => setLoanId(getLoanId()), [])

  // Le stock réel n'est pas dans la liste des bornes : on le demande aux plus
  // proches (au plus 10), sans bloquer. Le suivi en direct, quand il existe, suffit.
  const aInterroger = useMemo(
    () => composerVues(bornes, parc, position)
      .filter((v) => v.parc === null && v.etat !== 'horsligne')
      .map((v) => v.serialNumber),
    [bornes, parc, position],
  )
  const stocks = useStockBornes(aInterroger)
  const vues = useMemo(() => composerVues(bornes, parc, position, stocks), [bornes, parc, position, stocks])
  // La liste dit la même chose que la carte : mêmes chiffres, y compris en direct.
  const bornesAffichees = vues
  const stocksAffiches = useMemo(
    () => new Map(vues.map((v) => [v.serialNumber, { articles: v.articles, casiersLibres: v.casiersLibres }] as const)),
    [vues],
  )
  const plusProche = useMemo(() => bornePlusProche(vues), [vues])
  const choisie = vues.find((v) => v.serialNumber === selection) ?? null
  const affichee = choisie ?? plusProche

  const choisir = useCallback((serial: string) => {
    setSelection(serial)
    setHauteur((h) => hauteurApresSelection(h))
    setFocusCle((c) => c + 1)
  }, [])

  // Une seule borne : on l'ouvre, il n'y a rien à chercher.
  useEffect(() => {
    if (ouverte.current) return
    const seule = ouvertureDirecte(vues)
    if (!seule) return
    ouverte.current = true
    setSelection(seule)
    setHauteur('mi')
  }, [vues])

  // Premier cadrage : sur l'ensemble des bornes placées, une seule fois.
  useEffect(() => {
    if (cadree.current) return
    const points = vues.filter(estPlacee).map((b) => [b.longitude, b.latitude] as [number, number])
    if (points.length === 0) return
    cadree.current = true
    setCadrage({ cle: 1, points })
  }, [vues])

  // « Près de moi » : la position vient d'arriver, on va à la plus proche.
  useEffect(() => {
    if (!veutProche || !position || !plusProche) return
    setVeutProche(false)
    setSelection(plusProche.serialNumber)
    setHauteur((h) => hauteurApresSelection(h))
    setFocusCle((c) => c + 1)
    setCadrage((c) => ({
      cle: (c?.cle ?? 0) + 1,
      points: [
        [position.longitude, position.latitude],
        ...(estPlacee(plusProche) ? [[plusProche.longitude, plusProche.latitude] as [number, number]] : []),
      ],
    }))
  }, [veutProche, position, plusProche])

  const proposees = useMemo(
    () => (requete.trim() ? chercherBornes(bornes, requete, position, 4) : []),
    [bornes, requete, position],
  )

  const surFond = useCallback((e: EtatFond) => setFond(e), [])

  const affichage = affichageCarte(fond, vues.length, etatBornes !== 'chargement')
  const reserveBas = hauteur === 'reduit' ? RESERVE_REDUIT_PX : Math.round(((typeof window === 'undefined' ? 700 : window.innerHeight) - 64) * 0.56)

  function ouvrirDepuisRecherche(serial: string) {
    setRequete('')
    choisir(serial)
  }

  /* ----------------------------------------------------------- la liste */

  if (mode === 'liste') {
    return (
      <main className="screen">
        <TopBar />
        <div className="flex flex-1 flex-col gap-6">
          <div>
            <h1 className="font-display text-display-md font-bold leading-tight">{t.home.title}</h1>
            <p className="mt-2 text-ink-muted">{t.home.hint}</p>
          </div>
          {affichage.message === 'erreur' ? <Note>{t.accueil.secours}</Note> : null}
          {loanId ? (
            <Note>
              {t.home.hasLoan}{' '}
              <a href="/emprunt" className="font-bold text-brand underline">{t.home.hasLoanLink}</a>
            </Note>
          ) : null}
          <button type="button" onClick={() => setMode('carte')} className="btn-secondary">
            <IconeCarte size={20} aria-hidden /> {t.accueil.voirCarte}
          </button>
          <RechercheBornes
            bornes={bornesAffichees}
            stocks={stocksAffiches}
            etatBornes={etatBornes}
            position={position}
            etatPosition={etatPosition}
            onPremierGeste={demander}
          />
          <InvitationInstaller />
          <Link href="/plan" className="btn-secondary">{t.accueil.planCamping}</Link>
        </div>
      </main>
    )
  }

  /* ----------------------------------------------------------- la carte */

  return (
    <main className="flex h-dvh flex-col overflow-hidden bg-bg">
      <TopBar compact />
      <InvitationInstaller compact />
      {loanId ? (
        <p className="shrink-0 border-b border-line bg-surface-2 px-4 py-2 text-[0.9375rem] text-ink-muted">
          {t.home.hasLoan}{' '}
          <a href="/emprunt" className="inline-flex min-h-[44px] items-center font-bold text-brand underline">
            {t.home.hasLoanLink}
          </a>
        </p>
      ) : null}

      <div className="relative min-h-0 flex-1">
        <CarteBornes
          vues={vues}
          selection={selection}
          onSelect={choisir}
          position={position}
          cadrage={cadrage}
          reserveBas={reserveBas}
          onFond={surFond}
        />

        {/* Les commandes flottent au-dessus de la carte ; entre elles, le doigt la traverse. */}
        <div className="pointer-events-none absolute inset-x-0 top-0 z-10 mx-auto flex max-w-md flex-col gap-2 px-3 pt-3">
          <div className="pointer-events-auto relative">
            <form
              role="search"
              onSubmit={(event) => {
                event.preventDefault()
                const code = requete.trim()
                if (proposees.length === 1) ouvrirDepuisRecherche(proposees[0]!.serialNumber)
                else if (proposees.length === 0 && code) router.push(`/b/${encodeURIComponent(code)}` as Route)
              }}
            >
              <label htmlFor={`${idRecherche}-champ`} className="sr-only">{t.accueil.rechercheLabel}</label>
              <Search size={20} aria-hidden className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-muted" />
              <input
                id={`${idRecherche}-champ`}
                type="search"
                value={requete}
                onChange={(e) => setRequete(e.target.value)}
                className="field pl-12 pr-12 shadow-[0_2px_12px_rgb(0_0_0/0.3)]"
                placeholder={t.recherche.placeholder}
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                enterKeyHint="search"
                aria-controls={`${idRecherche}-resultats`}
              />
              {requete ? (
                <button
                  type="button"
                  onClick={() => setRequete('')}
                  aria-label={t.accueil.fermerRecherche}
                  className="absolute right-1 top-1/2 grid min-h-[44px] min-w-[44px] -translate-y-1/2 place-items-center text-ink-muted"
                >
                  <X size={18} aria-hidden />
                </button>
              ) : null}
            </form>

            {requete.trim() ? (
              <ul
                id={`${idRecherche}-resultats`}
                aria-label={t.accueil.resultats}
                className="mt-2 flex flex-col overflow-hidden rounded-card border border-line bg-surface shadow-[0_6px_20px_rgb(0_0_0/0.35)]"
              >
                {proposees.map((b) => (
                  <li key={b.serialNumber} className="border-b border-line last:border-b-0">
                    <button
                      type="button"
                      onClick={() => ouvrirDepuisRecherche(b.serialNumber)}
                      className="flex min-h-[48px] w-full flex-col items-start justify-center px-4 py-2 text-left active:bg-surface-2"
                    >
                      <span className="w-full truncate font-semibold">{b.name}</span>
                      <span className="w-full truncate text-meta text-ink-muted">
                        {b.distanceKm !== null ? formaterDistance(b.distanceKm, lang) : null}
                        {b.distanceKm !== null && b.addressLine ? ' · ' : null}
                        {b.addressLine ?? b.serialNumber}
                      </span>
                    </button>
                  </li>
                ))}
                {proposees.length === 0 ? (
                  <li>
                    <p className="px-4 pt-3 text-[0.9375rem] text-ink-muted">{t.recherche.aucune(requete.trim())}</p>
                    <button
                      type="button"
                      onClick={() => router.push(`/b/${encodeURIComponent(requete.trim())}` as Route)}
                      className="min-h-[48px] w-full px-4 py-2 text-left font-bold text-brand underline"
                    >
                      {t.accueil.ouvrirCode(requete.trim())}
                    </button>
                  </li>
                ) : null}
              </ul>
            ) : null}
          </div>

          <div className="pointer-events-auto flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setVeutProche(true)
                demander()
              }}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full border-2 border-line bg-surface px-4 text-[0.9375rem] font-bold shadow-[0_2px_10px_rgb(0_0_0/0.3)] active:bg-surface-2"
            >
              <LocateFixed size={18} aria-hidden /> {t.accueil.procheBouton}
            </button>
            <button
              type="button"
              onClick={() => setMode('liste')}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full border-2 border-line bg-surface px-4 text-[0.9375rem] font-bold shadow-[0_2px_10px_rgb(0_0_0/0.3)] active:bg-surface-2"
            >
              <List size={18} aria-hidden /> {t.accueil.voirListe}
            </button>
          </div>

          <div aria-live="polite" className="flex flex-col items-start gap-2">
            {isDemo ? (
              <span className="rounded-full bg-ink px-3 py-1.5 text-[0.8125rem] font-bold text-bg">{t.plan.demo}</span>
            ) : null}
            {etatPosition === 'demandee' ? (
              <p className="pointer-events-auto w-fit rounded-card bg-surface px-3 py-2 text-meta text-ink-muted shadow">{t.accueil.procheEnCours}</p>
            ) : null}
            {etatPosition === 'refusee' || etatPosition === 'indisponible' ? (
              <p className="pointer-events-auto rounded-card border border-line bg-surface px-3 py-2 text-[0.9375rem] text-ink-muted shadow">
                {etatPosition === 'refusee' ? t.accueil.procheRefusee : t.accueil.procheIndispo}
              </p>
            ) : null}
            {affichage.message === 'chargement' ? (
              <p className="pointer-events-auto w-fit rounded-card bg-surface px-3 py-2 text-meta text-ink-muted shadow">{t.carte.chargement}</p>
            ) : null}
            {affichage.message === 'erreur' ? (
              <p role="alert" className="pointer-events-auto rounded-card border border-line bg-surface px-3 py-2 text-[0.9375rem] text-ink shadow">
                {t.accueil.secours}
              </p>
            ) : null}
            {affichage.message === 'aucune-borne' ? (
              <p className="pointer-events-auto rounded-card border border-line bg-surface px-3 py-2 text-[0.9375rem] text-ink-muted shadow">
                {t.accueil.aucuneBorne}
              </p>
            ) : null}
            {etatBornes === 'erreur' ? (
              <p className="pointer-events-auto rounded-card border border-line bg-surface px-3 py-2 text-[0.9375rem] text-ink-muted shadow">
                {t.carte.bornesIndispo}
              </p>
            ) : null}
          </div>
        </div>

        <VoletBorne
          borne={affichee}
          choisie={choisie !== null}
          plusProche={plusProche !== null && affichee?.serialNumber === plusProche.serialNumber}
          nbBornes={vues.length}
          hauteur={hauteur}
          onHauteur={setHauteur}
          focusCle={focusCle}
        />
      </div>
    </main>
  )
}
