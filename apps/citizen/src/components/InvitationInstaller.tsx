'use client'

import { useEffect, useState } from 'react'
import { useLang } from '@/lib/i18n'
import {
  ecrireMasque,
  invitationAffichee,
  lireMasque,
  type InvitationInstaller as Mode,
} from '@/lib/installer'

/** L'événement non standard de Chrome et Edge. */
interface EvenementInstallation extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

/**
 * Une invite discrète pour ajouter l'app à l'écran d'accueil : un bouton là où
 * le navigateur sait installer, trois mots d'aide sur iPhone où il ne sait
 * pas. Elle se masque d'un geste, et on s'en souvient — sans service worker, la
 * page n'a rien de plus à garder sur le téléphone que ce choix-là.
 */
export function InvitationInstaller() {
  const { t } = useLang()
  const [evenement, setEvenement] = useState<EvenementInstallation | null>(null)
  const [mode, setMode] = useState<Mode>('aucune')
  const [masque, setMasque] = useState(true)
  const [installee, setInstallee] = useState(true)

  useEffect(() => {
    setMasque(lireMasque())
    setInstallee(
      window.matchMedia('(display-mode: standalone)').matches ||
        (navigator as Navigator & { standalone?: boolean }).standalone === true,
    )
    const surInvite = (e: Event) => {
      e.preventDefault()
      setEvenement(e as EvenementInstallation)
    }
    const surInstallee = () => setInstallee(true)
    window.addEventListener('beforeinstallprompt', surInvite)
    window.addEventListener('appinstalled', surInstallee)
    return () => {
      window.removeEventListener('beforeinstallprompt', surInvite)
      window.removeEventListener('appinstalled', surInstallee)
    }
  }, [])

  useEffect(() => {
    setMode(
      invitationAffichee({
        userAgent: navigator.userAgent,
        maxTouchPoints: navigator.maxTouchPoints,
        installee,
        invitePossible: evenement !== null,
        masque,
      }),
    )
  }, [evenement, installee, masque])

  if (mode === 'aucune') return null

  const masquer = () => {
    ecrireMasque()
    setMasque(true)
  }

  const installer = async () => {
    if (!evenement) return
    await evenement.prompt()
    await evenement.userChoice.catch(() => undefined)
    setEvenement(null)
  }

  return (
    <aside className="card flex flex-col gap-3" aria-label={t.installer.title}>
      <div>
        <h2 className="font-display text-[1.125rem] font-bold">
          {mode === 'bouton' ? t.installer.title : t.installer.iosTitle}
        </h2>
        <p className="mt-1 text-ink-muted">
          {mode === 'bouton' ? t.installer.texte : t.installer.iosTexte}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        {mode === 'bouton' ? (
          <button type="button" onClick={() => void installer()} className="btn-secondary">
            {t.installer.bouton}
          </button>
        ) : null}
        <button
          type="button"
          onClick={masquer}
          className="min-h-[44px] px-3 font-semibold text-ink-muted underline"
        >
          {t.installer.masquer}
        </button>
      </div>
    </aside>
  )
}
