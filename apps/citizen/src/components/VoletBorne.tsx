'use client'

import type { Route } from 'next'
import Link from 'next/link'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Circle, CircleDashed, CircleDot, MapPin, Square } from 'lucide-react'
import { GrilleCasiers } from '@/components/PlanCamping'
import { ItemGlyph } from '@/components/ItemGlyph'
import {
  hauteurApresGlisse,
  hauteurAuClavier,
  hauteurAuTouche,
  type BorneVue,
  type EtatMarqueur,
  type Hauteur,
} from '@/lib/accueil-carte'
import { api, ItemKind } from '@/lib/api'
import { useLang } from '@/lib/i18n'
import { formaterDistance } from '@/lib/recherche-bornes'

/** Hauteur du volet par cran : le plein s'arrête sous l'en-tête, la carte reste derrière. */
const HAUTEUR_CSS: Record<Hauteur, string> = {
  reduit: 'min(11.75rem, 100%)',
  mi: '56%',
  plein: '100%',
}

/** Une icône par état, en plus de la couleur : même vocabulaire que les marqueurs. */
const ICONE_ETAT: Record<EtatMarqueur, typeof Circle> = {
  service: Circle,
  bas: Square,
  vide: CircleDot,
  horsligne: CircleDashed,
}

interface Article {
  kind: ItemKind
  label: string
  n: number
}

type EtatArticles = 'chargement' | 'ok' | 'erreur'

/**
 * Ce que contient la borne. Avec le suivi en direct (démonstration), on le lit
 * dans les casiers ; sinon on le demande à la borne, comme la page /b/<code>.
 */
function useArticles(borne: BorneVue | null, actif: boolean): { articles: Article[]; etat: EtatArticles } {
  const { t } = useLang()
  const [distants, setDistants] = useState<{ serial: string; articles: Article[] } | null>(null)
  const [echec, setEchec] = useState<string | null>(null)
  const serial = borne?.serialNumber ?? null
  const direct = borne?.parc ?? null

  useEffect(() => {
    if (!actif || !serial || direct) return
    let annule = false
    setEchec(null)
    api
      .getKiosk(serial)
      .then((k) => {
        if (annule) return
        setDistants({
          serial,
          articles: k.items
            .filter((i) => i.available > 0)
            .map((i) => ({ kind: i.kind, label: i.label, n: i.available })),
        })
      })
      .catch(() => { if (!annule) setEchec(serial) })
    return () => { annule = true }
  }, [actif, serial, direct])

  return useMemo(() => {
    if (direct) {
      const parKind = new globalThis.Map<ItemKind, number>()
      for (const c of direct.lockers) {
        if (c.state !== 'idle' || !c.kind) continue
        const kind = ItemKind.safeParse(c.kind)
        const k: ItemKind = kind.success ? kind.data : 'autre'
        parKind.set(k, (parKind.get(k) ?? 0) + 1)
      }
      return {
        etat: 'ok' as const,
        articles: [...parKind].map(([kind, n]) => ({ kind, label: t.items[kind], n })),
      }
    }
    if (echec === serial) return { etat: 'erreur' as const, articles: [] }
    if (distants?.serial === serial) return { etat: 'ok' as const, articles: distants.articles }
    return { etat: 'chargement' as const, articles: [] }
  }, [direct, echec, serial, distants, t])
}

/**
 * Le volet du bas : la borne choisie, ou à défaut la plus proche.
 *
 * Trois hauteurs. Réduit, il tient sur un pouce : le nom, l'état, le bouton qui
 * mène à l'emprunt. À mi-hauteur et en grand, il montre les huit casiers et ce
 * qu'on peut y prendre. Le bouton « Emprunter ici » ne change pas de place d'un
 * cran à l'autre : on n'a pas à le chercher.
 *
 * Se manie au doigt (glisser la poignée, ou la toucher), au clavier (flèches
 * sur la poignée, Échap pour réduire) et au lecteur d'écran (la poignée dit où
 * en est le volet).
 */
export function VoletBorne({
  borne,
  choisie,
  plusProche,
  nbBornes,
  hauteur,
  onHauteur,
  focusCle,
}: {
  borne: BorneVue | null
  /** Vrai si la personne a touché cette borne ; faux si c'est juste la plus proche. */
  choisie: boolean
  plusProche: boolean
  nbBornes: number
  hauteur: Hauteur
  onHauteur: (h: Hauteur) => void
  /** Change quand une borne vient d'être choisie : le focus passe à son nom. */
  focusCle: number
}) {
  const { t, lang } = useLang()
  const titre = useRef<HTMLHeadingElement>(null)
  const depart = useRef<number | null>(null)
  const suppr = useRef(false)
  const ouvert = hauteur !== 'reduit'
  const { articles, etat: etatArticles } = useArticles(borne, ouvert)

  useEffect(() => {
    if (focusCle > 0) titre.current?.focus({ preventScroll: true })
  }, [focusCle])

  const Icone = borne ? ICONE_ETAT[borne.etat] : Circle

  return (
    <section
      aria-label={t.accueil.volet}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && hauteur !== 'reduit') {
          e.stopPropagation()
          onHauteur('reduit')
        }
      }}
      style={{ height: HAUTEUR_CSS[hauteur], borderTopLeftRadius: 'var(--sl-radius-sheet)', borderTopRightRadius: 'var(--sl-radius-sheet)' }}
      className="volet-borne pointer-events-auto absolute inset-x-0 bottom-0 z-20 mx-auto flex max-w-md flex-col border border-b-0 border-line bg-surface shadow-[0_-6px_24px_rgb(0_0_0/0.28)]"
    >
      {/* La poignée : toucher, glisser ou flèches. 44 px de haut, large comme le volet. */}
      <button
        type="button"
        aria-expanded={ouvert}
        aria-label={`${ouvert ? t.accueil.voletReduire : t.accueil.voletAgrandir} (${t.accueil.voletHauteur[hauteur]})`}
        onClick={() => onHauteur(hauteurAuTouche(hauteur))}
        onKeyDown={(e) => {
          const h = hauteurAuClavier(hauteur, e.key)
          if (h) {
            e.preventDefault()
            onHauteur(h)
          }
        }}
        onPointerDown={(e) => {
          depart.current = e.clientY
          suppr.current = false
          e.currentTarget.setPointerCapture(e.pointerId)
        }}
        onPointerUp={(e) => {
          const y0 = depart.current
          depart.current = null
          if (y0 === null) return
          const dy = e.clientY - y0
          // Un glissement remplace le « click » qui suit : on l'avale pour ne pas
          // monter d'un cran de plus.
          if (Math.abs(dy) >= 8) {
            e.preventDefault()
            suppr.current = true
            onHauteur(hauteurApresGlisse(hauteur, dy))
          }
        }}
        onClickCapture={(e) => {
          if (suppr.current) {
            suppr.current = false
            e.stopPropagation()
          }
        }}
        style={{ touchAction: 'none' }}
        className="grid min-h-[44px] w-full shrink-0 place-items-center rounded-t-[inherit] focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-ink"
      >
        <span aria-hidden className="h-1.5 w-12 rounded-full bg-line" />
      </button>

      <div
        className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain px-5"
        style={{ paddingBottom: 'calc(var(--safe-bottom) + 1rem)' }}
      >
        {borne ? (
          <>
            <div className="flex flex-col gap-1" aria-live="polite">
              {plusProche && !choisie ? (
                <p className="text-meta font-semibold uppercase tracking-wide text-ink-muted">{t.accueil.plusProche}</p>
              ) : null}
              <h2 ref={titre} tabIndex={-1} className="font-display text-[1.3125rem] font-bold leading-tight outline-none">
                {borne.name}
              </h2>
              <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.9375rem] text-ink-muted">
                {borne.distanceKm !== null || borne.addressLine ? (
                  <span className="flex min-w-0 items-center gap-1">
                    <MapPin size={14} aria-hidden className="shrink-0" />
                    <span className="truncate">
                      {borne.distanceKm !== null ? (
                        <span className="tabular-nums">{formaterDistance(borne.distanceKm, lang)}</span>
                      ) : null}
                      {borne.distanceKm !== null && borne.addressLine ? ' · ' : null}
                      {borne.addressLine}
                    </span>
                  </span>
                ) : null}
                <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
                  <Icone size={14} aria-hidden className="shrink-0" fill={borne.etat === 'horsligne' ? 'none' : 'currentColor'} />
                  {t.accueil.etats[borne.etat]}
                  {borne.etat !== 'horsligne' && borne.articles !== null
                    ? ` · ${t.carte.aPrendre(borne.articles)}`
                    : null}
                </span>
              </p>
            </div>

            <Link href={`/b/${encodeURIComponent(borne.serialNumber)}` as Route} className="btn-primary shrink-0">
              {t.accueil.emprunter}
            </Link>

            {ouvert ? (
              <>
                {borne.parc ? (
                  <div className="flex flex-col gap-2">
                    <h3 className="text-meta font-semibold uppercase tracking-wide text-ink-muted">{t.accueil.casiers}</h3>
                    <GrilleCasiers borne={borne.parc} />
                  </div>
                ) : null}

                <div className="flex flex-col gap-2">
                  <h3 className="text-meta font-semibold uppercase tracking-wide text-ink-muted">{t.accueil.articles}</h3>
                  {etatArticles === 'chargement' ? (
                    <p role="status" className="text-[0.9375rem] text-ink-muted">{t.accueil.chargementArticles}</p>
                  ) : etatArticles === 'erreur' ? (
                    <p className="text-[0.9375rem] text-ink-muted">{t.accueil.articlesIndispo}</p>
                  ) : articles.length === 0 ? (
                    <p className="text-[0.9375rem] text-ink-muted">{t.accueil.aucunArticle}</p>
                  ) : (
                    <ul className="grid grid-cols-2 gap-2">
                      {articles.map((a) => (
                        <li
                          key={a.kind + a.label}
                          className="flex min-h-[56px] items-center gap-3 rounded-card border border-line bg-surface-2 px-3 py-2"
                        >
                          <ItemGlyph kind={a.kind} className="h-9 w-9 shrink-0 text-ink" />
                          <span className="min-w-0 text-[0.9375rem] font-semibold leading-tight">
                            <span className="line-clamp-2 break-words">{lang === 'fr' ? a.label : t.items[a.kind]}</span>
                            <span className="text-ink-muted tabular-nums">× {a.n}</span>
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <Link href="/plan" className="btn-secondary shrink-0">
                  {t.accueil.planCamping}
                </Link>
              </>
            ) : null}
          </>
        ) : (
          <p className="pt-1 text-[1.0625rem] leading-snug text-ink-muted">{t.accueil.toucher(nbBornes)}</p>
        )}
      </div>
    </section>
  )
}
