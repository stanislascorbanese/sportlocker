'use client'

import { useEffect, useState } from 'react'
import { useLang } from '@/lib/i18n'
import type { Loan } from '@/lib/contract'
import { formaterDuree } from '@/lib/parc/plan'
import { rappelDu } from '@/lib/rappel'

/**
 * « Pensez à rendre votre article » : un avertissement lisible quand l'emprunt
 * dure trop longtemps. Il ne vit que tant que la page est ouverte — pas de
 * notification, pas de compte, rien de stocké — et se calcule sur l'heure de
 * sortie déjà fournie par l'API. Sans animation, donc rien à couper pour
 * `prefers-reduced-motion`.
 */
export function RappelRetour({ loan }: { loan: Loan }) {
  const { t } = useLang()
  const [maintenant, setMaintenant] = useState(() => Date.now())

  useEffect(() => {
    const id = setInterval(() => setMaintenant(Date.now()), 30_000)
    return () => clearInterval(id)
  }, [])

  if (!rappelDu(loan.borrowedAt, maintenant)) return null

  return (
    <section
      role="status"
      className="rounded-card border-2 border-warn bg-warn-soft px-4 py-4 text-ink"
    >
      <h2 className="font-display text-[1.125rem] font-bold text-warn">{t.rappel.title}</h2>
      <p className="mt-1">{t.rappel.texte(formaterDuree(loan.borrowedAt, maintenant))}</p>
      <p className="mt-1 text-ink-muted">{t.rappel.conseil}</p>
    </section>
  )
}
