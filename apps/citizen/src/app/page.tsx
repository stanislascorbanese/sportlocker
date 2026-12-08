'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { CarteBornes } from '@/components/CarteBornes'
import { InvitationInstaller } from '@/components/InvitationInstaller'
import { Note, TopBar } from '@/components/Chrome'
import { RechercheBornes } from '@/components/RechercheBornes'
import { useLang } from '@/lib/i18n'
import { usePosition } from '@/lib/position'
import { getLoanId } from '@/lib/session'
import { useBornes } from '@/lib/use-bornes'

/**
 * L'accueil : ou sont les bornes, avant toute identification.
 *
 * Le chemin le plus court reste le QR code colle sur la borne, qui mene droit
 * a /b/<code>. On arrive ici quand on n'a pas de borne sous les yeux — ou pas
 * encore : la recherche classe les bornes par distance des qu'on sait ou est
 * la personne, et la carte en dessous montre le reste.
 */
export default function Home() {
  const { t } = useLang()
  const { bornes, etat: etatBornes } = useBornes()
  const { position, etat: etatPosition, demander } = usePosition()
  const [loanId, setLoanId] = useState<string | null>(null)

  useEffect(() => {
    setLoanId(getLoanId())
  }, [])

  return (
    <main className="screen">
      <TopBar />

      <div className="flex flex-1 flex-col gap-6">
        <div>
          <h1 className="font-display text-display-md font-bold leading-tight">{t.home.title}</h1>
          <p className="mt-2 text-ink-muted">{t.home.hint}</p>
        </div>

        {loanId ? (
          <Note>
            {t.home.hasLoan}{' '}
            <a href="/emprunt" className="font-bold text-brand underline">
              {t.home.hasLoanLink}
            </a>
          </Note>
        ) : null}

        <RechercheBornes
          bornes={bornes}
          etatBornes={etatBornes}
          position={position}
          etatPosition={etatPosition}
          onPremierGeste={demander}
        />

        <InvitationInstaller />

        <Link href="/plan" className="btn-secondary">
          {t.plan.title}
        </Link>

        <section aria-label={t.carte.title} className="flex flex-col gap-2">
          <p className="text-meta font-semibold uppercase tracking-wide text-ink-muted">
            {t.carte.title}
          </p>
          <CarteBornes bornes={bornes} />
        </section>
      </div>
    </main>
  )
}
