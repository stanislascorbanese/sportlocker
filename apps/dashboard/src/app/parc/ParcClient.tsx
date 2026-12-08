'use client'

import { AlertTriangle, CheckCircle2 } from 'lucide-react'
import { useMemo } from 'react'

import { cn } from '../../lib/cn'
import { useLang } from '../../lib/lang-client'
import { parcStrings } from '../../lib/i18n/parc'
import { chiffres } from '../../lib/parc/synthese'
import { SCENARIOS, type EtatBorne, type Evenement, type Scenario, type TypeAlerte } from '../../lib/parc/types'
import { useParc } from '../../lib/parc/use-parc'
import { COULEUR_ETAT, ParcMap } from './ParcMap'

/**
 * Le suivi du parc : où sont les bornes, lesquelles demandent qu'on s'en occupe.
 *
 * Même source que l'appli vacancier (API simulée, sinon simulateur local). Tant
 * que ce n'est pas un vrai parc, l'écran l'écrit en haut.
 */
export function ParcClient() {
  const lang = useLang()
  const t = parcStrings(lang)
  const { parc, journal, source, scenario, changerScenario, alertes } = useParc()

  const etat: Record<EtatBorne, string> = useMemo(
    () => ({ online: t.stOnline, offline: t.stOffline, door_open: t.stDoorOpen, low_stock: t.stLowStock }),
    [t],
  )
  const libelleAlerte: Record<TypeAlerte, string> = {
    offline: t.alertOffline,
    door_open: t.alertDoorOpen,
    overdue: t.alertOverdue,
    low_stock: t.alertLowStock,
  }
  const libelleScenario: Record<Scenario, string> = {
    'journee-calme': t.scCalm,
    'pic-apres-midi': t.scRush,
    'panne-reseau': t.scOutage,
    'non-rendu': t.scUnreturned,
  }
  const libelleEvenement: Record<Evenement['type'], string> = {
    loan_started: t.evLoanStarted,
    loan_returned: t.evLoanReturned,
    overdue: t.evOverdue,
    offline: t.evOffline,
    online: t.evOnline,
    door_open: t.evDoorOpen,
  }
  const heure = (iso: string) =>
    new Date(iso).toLocaleTimeString(lang, { hour: '2-digit', minute: '2-digit', second: '2-digit' })

  const kpi = parc ? chiffres(parc, alertes) : null
  const recents = journal.slice(-8).reverse()

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="font-display text-2xl text-navy-900 sm:text-3xl dark:text-white">{t.title}</h2>
            <span className="rounded-full border border-amber-400 bg-amber-50 px-3 py-0.5 text-xs font-semibold text-amber-800 dark:border-amber-400/40 dark:bg-amber-400/10 dark:text-amber-200">
              {t.demoBadge}
            </span>
          </div>
          <p className="mt-1 text-sm text-gray-600 dark:text-white/55">
            {source === 'api' ? t.demoApi : t.demoLocal}
          </p>
        </div>
        <div>
          <label htmlFor="scenario-parc" className="block text-xs font-medium text-gray-600 dark:text-white/55">
            {t.scenario}
          </label>
          <select
            id="scenario-parc"
            value={scenario}
            onChange={(e) => void changerScenario(e.target.value as Scenario)}
            className="mt-1 min-h-[2.5rem] rounded-lg border border-gray-300 bg-white px-3 text-sm text-navy-900 dark:border-white/15 dark:bg-navy-800 dark:text-white"
          >
            {SCENARIOS.map((s) => (
              <option key={s} value={s}>
                {libelleScenario[s]}
              </option>
            ))}
          </select>
        </div>
      </header>

      {kpi ? (
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            [t.kpiSites, kpi.sites],
            [t.kpiKiosks, kpi.bornes],
            [t.kpiOnline, kpi.enLigne],
            [t.kpiAlerts, kpi.alertes],
          ].map(([label, valeur], i) => (
            <div
              key={label}
              className={cn(
                'rounded-card border bg-white p-4 dark:bg-navy-800',
                i === 3 && kpi.alertes > 0
                  ? 'border-rose-300 dark:border-rose-400/40'
                  : 'border-gray-200 dark:border-white/10',
              )}
            >
              <dt className="text-xs text-gray-600 dark:text-white/55">{label}</dt>
              <dd className="mt-1 font-display text-2xl tabular-nums text-navy-900 dark:text-white">{valeur}</dd>
            </div>
          ))}
        </dl>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <section aria-label={t.mapTitle} className="space-y-2">
          <h3 className="text-sm font-semibold text-navy-900 dark:text-white">{t.mapTitle}</h3>
          <ParcMap
            sites={parc?.sites ?? []}
            libelles={{ loading: t.mapLoading, aria: t.mapAria, state: etat, toTake: t.colToTake.toLowerCase() }}
          />
        </section>

        <section aria-label={t.alertsTitle} className="space-y-2">
          <h3 className="text-sm font-semibold text-navy-900 dark:text-white">{t.alertsTitle}</h3>
          {alertes.length === 0 ? (
            <div className="flex gap-3 rounded-card border border-emerald-300 bg-emerald-50 p-4 text-sm text-emerald-900 dark:border-emerald-400/30 dark:bg-emerald-400/10 dark:text-emerald-100">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <div>
                <p className="font-semibold">{t.alertsNone}</p>
                <p className="mt-0.5 text-emerald-800 dark:text-emerald-100/70">{t.alertsNoneHint}</p>
              </div>
            </div>
          ) : (
            <ul className="space-y-2" aria-live="polite">
              {alertes.map((a) => (
                <li
                  key={`${a.type}-${a.serial}-${a.locker ?? ''}`}
                  className="flex gap-3 rounded-card border border-rose-200 bg-white p-3 text-sm dark:border-rose-400/30 dark:bg-navy-800"
                >
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-700 dark:text-rose-300" aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="font-semibold text-navy-900 dark:text-white">
                      {libelleAlerte[a.type]} · {a.serial}
                      {a.locker ? ` · ${t.locker} ${a.locker}` : ''}
                    </p>
                    <p className="truncate text-gray-600 dark:text-white/55">
                      {a.siteName}
                      {a.depuis ? ` · ${t.since} ${heure(a.depuis)}` : ''}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {parc ? (
        <section aria-label={t.sitesTitle} className="space-y-3">
          <h3 className="text-sm font-semibold text-navy-900 dark:text-white">{t.sitesTitle}</h3>
          <div className="overflow-x-auto rounded-card border border-gray-200 bg-white dark:border-white/10 dark:bg-navy-800">
            <table className="w-full min-w-[34rem] text-left text-sm">
              <thead className="text-xs text-gray-600 dark:text-white/55">
                <tr>
                  <th className="px-4 py-2 font-medium">{t.colKiosk}</th>
                  <th className="px-4 py-2 font-medium">{t.colStatus}</th>
                  <th className="px-4 py-2 font-medium">{t.colToTake}</th>
                  <th className="px-4 py-2 font-medium">{t.colFree}</th>
                  <th className="px-4 py-2 font-medium">{t.colSeen}</th>
                </tr>
              </thead>
              {parc.sites.map((s) => (
                <tbody key={s.id} className="border-t border-gray-200 dark:border-white/10">
                  <tr>
                    <th colSpan={5} scope="colgroup" className="bg-gray-50 px-4 py-2 text-left font-semibold text-navy-900 dark:bg-white/5 dark:text-white">
                      {s.name}
                    </th>
                  </tr>
                  {s.kiosks.map((k) => (
                    <tr key={k.serial} className="border-t border-gray-100 dark:border-white/5">
                      <td className="px-4 py-2 font-mono text-navy-900 dark:text-white">{k.serial}</td>
                      <td className="px-4 py-2">
                        <span className="inline-flex items-center gap-2">
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: COULEUR_ETAT[k.status] }}
                            aria-hidden="true"
                          />
                          {etat[k.status]}
                        </span>
                      </td>
                      <td className="px-4 py-2 tabular-nums">{k.available}</td>
                      <td className="px-4 py-2 tabular-nums">
                        {k.lockers.filter((c) => c.state === 'idle' && c.kind === null).length}
                      </td>
                      <td className="px-4 py-2 tabular-nums text-gray-600 dark:text-white/55">{heure(k.lastSeen)}</td>
                    </tr>
                  ))}
                </tbody>
              ))}
            </table>
          </div>
        </section>
      ) : null}

      <section aria-label={t.journalTitle} className="space-y-2">
        <h3 className="text-sm font-semibold text-navy-900 dark:text-white">{t.journalTitle}</h3>
        {recents.length === 0 ? (
          <p className="text-sm text-gray-600 dark:text-white/55">{t.journalEmpty}</p>
        ) : (
          <ul className="space-y-1 text-sm" aria-live="polite">
            {recents.map((e, i) => (
              <li key={`${e.at}-${e.serial}-${i}`} className="text-navy-900 dark:text-white">
                <span className="tabular-nums text-gray-600 dark:text-white/55">{heure(e.at)}</span>{' '}
                {libelleEvenement[e.type]} · <span className="font-mono">{e.serial}</span>
                {e.locker ? ` · ${t.locker} ${e.locker}` : ''}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
