'use client'

import { useEffect, useState } from 'react'
import { useLang } from '@/lib/i18n'
import { COULEUR_ETAT, emplacement, resumeBorne } from '@/lib/parc/plan'
import type { BorneParc, Casier, SiteParc } from '@/lib/parc/types'

/**
 * Le plan d'un camping : ses bornes posées sur le terrain, avec leur état.
 *
 * C'est un dessin de principe (allée, emplacements, mer), pas un relevé : les
 * campings de la démo sont fictifs. Ce qui compte à l'écran, c'est quelle borne
 * est utilisable et combien d'articles elle contient. Chaque borne est un
 * bouton de 48 px au moins ; l'état s'écrit en toutes lettres sous le plan, pas
 * seulement en couleur.
 *
 * `serialMis` entoure une borne (celle de mon emprunt) ; `flash` fait partir un
 * rond depuis la borne qui vient de bouger, sauf si le téléphone demande moins
 * de mouvement.
 */
export function PlanCamping({
  site,
  choisie,
  onChoisir,
  serialMis,
  flash,
}: {
  site: SiteParc
  choisie?: string | null | undefined
  onChoisir?: (serial: string) => void
  serialMis?: string | undefined
  flash?: { serial: string; cle: number } | null
}) {
  const { t } = useLang()
  const mouvementReduit = useMouvementReduit()

  return (
    <svg
      viewBox="0 0 320 220"
      role="group"
      aria-label={`${t.plan.mapAria} — ${site.name}`}
      className="w-full rounded-card border border-line bg-brand-soft"
    >
      {/* Mer, en bas */}
      <path d="M0 196 C40 188 70 204 110 196 S190 188 230 196 S290 204 320 194 V220 H0Z" className="fill-brand/20" />
      {/* Allée principale */}
      <path d="M-4 120 C70 112 120 140 190 118 S280 96 324 104" className="fill-none stroke-line" strokeWidth="14" strokeLinecap="round" />
      {/* Emplacements, pour donner l'échelle d'un terrain */}
      {[34, 52, 70, 252, 270, 288].map((x) => (
        <rect key={x} x={x} y={x % 2 ? 22 : 36} width="12" height="12" rx="3" className="fill-surface-2 stroke-line" />
      ))}
      {[40, 60, 80, 240, 260, 280].map((x) => (
        <rect key={`b${x}`} x={x} y={168} width="12" height="12" rx="3" className="fill-surface-2 stroke-line" />
      ))}

      {site.kiosks.map((k, i) => {
        const { x, y } = emplacement(i)
        const actif = choisie === k.serial
        const dedans = k.status === 'offline' ? '–' : String(k.available)
        const etat = t.plan.status[k.status]
        return (
          <g
            key={k.serial}
            role="button"
            tabIndex={0}
            aria-pressed={actif}
            aria-label={`${k.serial}, ${etat}, ${t.plan.take(k.available)}`}
            onClick={() => onChoisir?.(k.serial)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                onChoisir?.(k.serial)
              }
            }}
            className="cursor-pointer outline-none [&:focus-visible>circle:first-of-type]:stroke-ink"
          >
            {/* Cible tactile élargie : 48 px une fois le plan à l'échelle de l'écran */}
            <circle cx={x} cy={y} r="26" className="fill-transparent" />
            {k.serial === serialMis ? (
              <circle cx={x} cy={y} r="27" className="fill-none stroke-ink" strokeWidth="3" strokeDasharray="5 4" />
            ) : null}
            <circle
              cx={x}
              cy={y}
              r={actif ? 23 : 20}
              className={`${COULEUR_ETAT[k.status]} stroke-surface`}
              strokeWidth="3"
            />
            {flash?.serial === k.serial && !mouvementReduit ? (
              <circle key={flash.cle} cx={x} cy={y} r="20" className="fill-none stroke-ink" strokeWidth="3">
                <animate attributeName="r" from="20" to="42" dur="0.9s" fill="freeze" />
                <animate attributeName="opacity" from="0.7" to="0" dur="0.9s" fill="freeze" />
              </circle>
            ) : null}
            <text x={x} y={y + 6} textAnchor="middle" className="fill-white text-[17px] font-bold" aria-hidden="true">
              {dedans}
            </text>
          </g>
        )
      })}
    </svg>
  )
}

function useMouvementReduit() {
  const [reduit, setReduit] = useState(false)
  useEffect(() => {
    const m = window.matchMedia?.('(prefers-reduced-motion: reduce)')
    if (!m) return
    setReduit(m.matches)
    const f = () => setReduit(m.matches)
    m.addEventListener?.('change', f)
    return () => m.removeEventListener?.('change', f)
  }, [])
  return reduit
}

const FOND_CASIER: Record<Casier['state'], string> = {
  idle: 'border-brand bg-brand-soft text-ink',
  active: 'border-line bg-surface-2 text-ink-muted',
  returning: 'border-danger bg-danger-soft text-danger',
  maintenance: 'border-warn bg-warn-soft text-warn',
}

/** Le détail d'une borne : son état en mots, ses chiffres, et ses huit casiers. */
export function DetailBorne({ borne }: { borne: BorneParc }) {
  const { t } = useLang()
  const { aPrendre, libres } = resumeBorne(borne)

  return (
    <div className="card flex flex-col gap-3">
      <div className="flex items-baseline justify-between gap-2">
        <p className="font-display text-[1.125rem] font-bold">{borne.serial}</p>
        <p className="text-[0.9375rem] font-semibold">{t.plan.status[borne.status]}</p>
      </div>
      <p className="text-[0.9375rem] text-ink-muted">
        {t.plan.take(aPrendre)} · {t.plan.free(libres)}
      </p>
      <GrilleCasiers borne={borne} />
    </div>
  )
}

/**
 * Les casiers d'une borne en grille, avec leur légende. Partagée entre le plan
 * du camping et le volet de la carte d'accueil : un casier ne doit pas avoir
 * deux dessins selon l'écran où on le regarde.
 */
export function GrilleCasiers({ borne }: { borne: BorneParc }) {
  const { t } = useLang()

  const libelleCasier = (c: Casier) => {
    if (c.state === 'idle') return c.kind ? t.plan.casiers.dispo : t.plan.casiers.vide
    if (c.state === 'active') return t.plan.casiers.sorti
    if (c.state === 'returning') return t.plan.casiers.ouvert
    return t.plan.casiers.maintenance
  }

  return (
    <>
      <ul className="grid grid-cols-4 gap-2" aria-label={borne.serial}>
        {borne.lockers.map((c) => (
          <li
            key={c.n}
            title={libelleCasier(c)}
            aria-label={`${c.n} : ${libelleCasier(c)}`}
            className={`flex h-12 items-center justify-center rounded-xl border-2 text-[1.0625rem] font-bold ${FOND_CASIER[c.state]} ${
              c.state === 'idle' && !c.kind ? 'border-dashed' : ''
            }`}
          >
            {c.n}
          </li>
        ))}
      </ul>
      <dl className="grid grid-cols-2 gap-x-3 gap-y-1 text-meta text-ink-muted">
        <LegendeCasier cls={FOND_CASIER.idle} texte={t.plan.casiers.dispo} />
        <LegendeCasier cls={`${FOND_CASIER.idle} border-dashed`} texte={t.plan.casiers.vide} />
        <LegendeCasier cls={FOND_CASIER.active} texte={t.plan.casiers.sorti} />
        <LegendeCasier cls={FOND_CASIER.returning} texte={t.plan.casiers.ouvert} />
      </dl>
    </>
  )
}

function LegendeCasier({ cls, texte }: { cls: string; texte: string }) {
  return (
    <div className="flex items-center gap-2">
      <dt className={`h-3.5 w-3.5 shrink-0 rounded border-2 ${cls}`} aria-hidden="true" />
      <dd>{texte}</dd>
    </div>
  )
}
