'use client'

import { useEffect, useMemo, useState } from 'react'
import { Note, Spinner, TopBar } from '@/components/Chrome'
import { DetailBorne, PlanCamping } from '@/components/PlanCamping'
import { useLang } from '@/lib/i18n'
import { useParc } from '@/lib/parc/use-parc'
import { SCENARIOS, type Scenario } from '@/lib/parc/types'

/**
 * Le plan du camping, en direct.
 *
 * Ce que montre l'écran est une simulation, et il le dit en haut : les données
 * viennent de l'API simulée quand elle répond, du simulateur local sinon. Les
 * bornes bougent à chaque évènement (emprunt, retour, panne) pour qu'on voie le
 * suivi tel qu'il sera avec de vraies bornes.
 */
export function PlanClient() {
  const { t } = useLang()
  const { parc, journal, source, scenario, changerScenario } = useParc()
  const [siteId, setSiteId] = useState<string | null>(null)
  const [serial, setSerial] = useState<string | null>(null)

  // ?serial=SL-001 : on arrive depuis « Mon emprunt », sur la bonne borne.
  useEffect(() => {
    const voulu = new URLSearchParams(window.location.search).get('serial')
    if (voulu) setSerial(voulu)
  }, [])

  const site = useMemo(() => {
    if (!parc) return null
    return (
      parc.sites.find((s) => s.id === siteId) ??
      parc.sites.find((s) => s.kiosks.some((k) => k.serial === serial)) ??
      parc.sites[0] ??
      null
    )
  }, [parc, siteId, serial])

  const borne = site?.kiosks.find((k) => k.serial === serial) ?? site?.kiosks[0] ?? null

  const dernier = journal[journal.length - 1]
  const flash = dernier ? { serial: dernier.serial, cle: journal.length } : null
  const recents = journal.slice(-6).reverse()

  return (
    <main className="screen">
      <TopBar siteName={site?.name} />

      <div className="flex flex-1 flex-col gap-5">
        <div>
          <div className="flex items-start justify-between gap-3">
            <h1 className="font-display text-display-md font-bold leading-tight">{t.plan.title}</h1>
            <span className="mt-1 shrink-0 rounded-full border-2 border-warn bg-warn-soft px-3 py-1 text-meta font-bold text-warn">
              {t.plan.demo}
            </span>
          </div>
          <p className="mt-2 text-ink-muted">{t.plan.hint}</p>
        </div>

        {!parc || !site ? (
          <Spinner label={t.plan.chargement} />
        ) : (
          <>
            {parc.sites.length > 1 ? (
              <nav aria-label={t.plan.autresSites} className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
                {parc.sites.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    aria-pressed={s.id === site.id}
                    onClick={() => {
                      setSiteId(s.id)
                      setSerial(s.kiosks[0]?.serial ?? null)
                    }}
                    className={`min-h-[2.75rem] shrink-0 rounded-full border-2 px-4 text-[0.9375rem] font-semibold ${
                      s.id === site.id ? 'border-brand bg-brand text-brand-on' : 'border-line bg-surface text-ink'
                    }`}
                  >
                    {s.name}
                  </button>
                ))}
              </nav>
            ) : null}

            <PlanCamping site={site} choisie={borne?.serial} onChoisir={setSerial} flash={flash} />

            {borne ? <DetailBorne borne={borne} /> : null}

            <section className="flex flex-col gap-2" aria-label={t.plan.journalTitle}>
              <p className="text-meta font-semibold uppercase tracking-wide text-ink-muted">
                {t.plan.journalTitle}
              </p>
              {recents.length === 0 ? (
                <p className="text-[0.9375rem] text-ink-muted">{t.plan.journalVide}</p>
              ) : (
                <ul className="flex flex-col gap-1.5" aria-live="polite">
                  {recents.map((e, i) => (
                    <li key={`${e.at}-${e.serial}-${i}`} className="text-[0.9375rem]">
                      <span className="text-ink-muted">
                        {new Date(e.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                      </span>{' '}
                      {t.plan.evenements[e.type](e.serial)}
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <div>
              <label htmlFor="scenario" className="label">
                {t.plan.scenarioLabel}
              </label>
              <select
                id="scenario"
                className="field"
                value={scenario}
                onChange={(e) => void changerScenario(e.target.value as Scenario)}
              >
                {SCENARIOS.map((s) => (
                  <option key={s} value={s}>
                    {t.plan.scenarios[s]}
                  </option>
                ))}
              </select>
            </div>

            <Note>{source === 'api' ? t.plan.demoApi : t.plan.demoLocal}</Note>
          </>
        )}
      </div>
    </main>
  )
}
