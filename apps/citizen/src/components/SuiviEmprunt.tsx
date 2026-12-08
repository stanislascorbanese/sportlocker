'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { PlanCamping } from '@/components/PlanCamping'
import { useLang } from '@/lib/i18n'
import type { Loan } from '@/lib/contract'
import { casierLibre, formaterDuree } from '@/lib/parc/plan'
import { useParc } from '@/lib/parc/use-parc'

/**
 * Le suivi d'un emprunt : depuis combien de temps, où je l'ai pris, où le rendre.
 *
 * La durée tourne sur l'horloge du téléphone et se met à jour chaque minute. Le
 * plan n'apparaît que si la borne de l'emprunt figure dans le parc suivi ; sinon
 * le bloc se limite à ce que l'emprunt lui-même sait (la borne, le casier, la
 * durée) — jamais un plan d'un autre camping.
 */
export function SuiviEmprunt({ loan }: { loan: Loan }) {
  const { t } = useLang()
  const { parc } = useParc()
  const [maintenant, setMaintenant] = useState(() => Date.now())

  useEffect(() => {
    const id = setInterval(() => setMaintenant(Date.now()), 30_000)
    return () => clearInterval(id)
  }, [])

  const site = parc?.sites.find((s) => s.kiosks.some((k) => k.serial === loan.serial))
  const borne = site?.kiosks.find((k) => k.serial === loan.serial)
  const libre = borne ? casierLibre(borne) : undefined

  return (
    <section className="card flex flex-col gap-4" aria-label={t.suivi.title}>
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="font-display text-[1.125rem] font-bold">{t.suivi.title}</h2>
        {site ? (
          <span className="rounded-full border-2 border-warn bg-warn-soft px-2.5 py-0.5 text-meta font-bold text-warn">
            {t.suivi.demo}
          </span>
        ) : null}
      </div>

      <p>
        <span className="text-ink-muted">{t.suivi.sorti} </span>
        <strong className="text-[1.25rem] tabular-nums">{formaterDuree(loan.borrowedAt, maintenant)}</strong>
      </p>

      <div>
        <p className="text-meta font-bold uppercase tracking-wide text-ink-muted">{t.suivi.priseTitle}</p>
        <p>{t.suivi.priseTexte(loan.serial, loan.lockerNumber)}</p>
      </div>

      <div>
        <p className="text-meta font-bold uppercase tracking-wide text-ink-muted">{t.suivi.renduTitle}</p>
        <p>{t.suivi.renduTexte(loan.serial)}</p>
        {libre ? <p className="mt-1 font-semibold text-brand">{t.suivi.casierLibre(libre.n)}</p> : null}
      </div>

      {site ? (
        <>
          <PlanCamping site={site} choisie={loan.serial} serialMis={loan.serial} />
          <Link href={`/plan?serial=${encodeURIComponent(loan.serial)}`} className="btn-secondary">
            {t.suivi.voirPlan}
          </Link>
        </>
      ) : null}
    </section>
  )
}
