'use client'

import type { Route } from 'next'
import { useRouter, useSearchParams } from 'next/navigation'
import { Suspense, useEffect, useState } from 'react'
import { ArrowLeft, LogIn, Mail } from 'lucide-react'
import { Note, Spinner, TopBar } from '@/components/Chrome'
import {
  connecterAvecGoogle,
  envoyerLienConnexion,
  firebaseConfigure,
  lireRetour,
  retenirRetour,
  terminerLienConnexion,
} from '@/lib/compte'
import { useLang } from '@/lib/i18n'

/**
 * La connexion, pour le libre-service.
 *
 * Deux méthodes, celles de juillet : Google en une touche, ou un lien reçu par
 * e-mail — pas de mot de passe à inventer debout devant une borne. Le lien
 * revient sur cette même page, qui termine la connexion et renvoie là où on
 * était : la borne, le plus souvent (`?retour=/b/<code>`).
 *
 * Firebase n'est chargé qu'ici, à la demande : les vacanciers qui arrivent
 * par le QR d'un camping « réservé à ses clients » n'en ont jamais besoin.
 */
export default function PageConnexion() {
  return (
    <Suspense fallback={null}>
      <Connexion />
    </Suspense>
  )
}

type Methode = 'choix' | 'email' | 'envoye'

function Connexion() {
  const { t, errorText } = useLang()
  const router = useRouter()
  const params = useSearchParams()
  const [methode, setMethode] = useState<Methode>('choix')
  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState<'google' | 'email' | 'lien' | null>(null)
  const [failure, setFailure] = useState<unknown>(null)
  const [message, setMessage] = useState<string | null>(null)

  // Où revenir : dit par l'URL quand on arrive de la borne, relu du
  // navigateur quand on revient par le lien e-mail (qui ne porte rien).
  useEffect(() => {
    const retour = params.get('retour')
    if (retour && retour.startsWith('/') && !retour.startsWith('//')) retenirRetour(retour)
  }, [params])

  // Retour par le lien e-mail : on termine la connexion sans rien demander.
  useEffect(() => {
    // Un lien Firebase porte `oobCode` : sans lui, inutile de charger Firebase
    // ni de faire tourner un spinner pour rien.
    if (!firebaseConfigure || !window.location.search.includes('oobCode=')) return
    let annule = false
    setBusy('lien')
    terminerLienConnexion()
      .then((resultat) => {
        if (annule) return
        if (resultat === true) router.replace(lireRetour() as Route)
        else if (resultat === null) setMessage(t.connexion.emailMissing)
      })
      .catch((err: unknown) => { if (!annule) setFailure(err) })
      .finally(() => { if (!annule) setBusy(null) })
    return () => { annule = true }
    // `t` change avec la langue : le lien, lui, ne se termine qu'une fois.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router])

  async function google() {
    setFailure(null)
    setMessage(null)
    setBusy('google')
    try {
      await connecterAvecGoogle()
      router.replace(lireRetour() as Route)
    } catch (err) {
      setFailure(err)
    } finally {
      setBusy(null)
    }
  }

  async function envoyer(event: React.FormEvent) {
    event.preventDefault()
    setFailure(null)
    setBusy('email')
    try {
      await envoyerLienConnexion(email.trim().toLowerCase())
      setMethode('envoye')
    } catch (err) {
      setFailure(err)
    } finally {
      setBusy(null)
    }
  }

  const error = failure === null ? '' : errorText(failure)

  return (
    <main className="screen">
      <TopBar />
      <div className="flex flex-1 flex-col justify-center gap-6">
        <div>
          <h1 className="font-display text-display-md font-bold leading-tight">{t.connexion.title}</h1>
          <p className="mt-3 text-ink-muted">{t.connexion.hint}</p>
        </div>

        {!firebaseConfigure ? (
          <Note>{t.connexion.nonConfigure}</Note>
        ) : busy === 'lien' ? (
          <Spinner label={t.connexion.busy} />
        ) : methode === 'choix' ? (
          <div className="flex flex-col gap-3">
            <button type="button" className="btn-primary" onClick={() => void google()} disabled={busy !== null}>
              <LogIn size={18} aria-hidden />
              {busy === 'google' ? t.connexion.busy : t.connexion.google}
            </button>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => { setFailure(null); setMessage(null); setMethode('email') }}
              disabled={busy !== null}
            >
              <Mail size={18} aria-hidden />
              {t.connexion.email}
            </button>
          </div>
        ) : methode === 'email' ? (
          <form onSubmit={(e) => void envoyer(e)} className="flex flex-col gap-4">
            <div>
              <label htmlFor="email" className="label">{t.connexion.emailLabel}</label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="field"
                autoComplete="email"
                inputMode="email"
                enterKeyHint="send"
                required
                autoFocus
              />
            </div>
            <button type="submit" className="btn-primary" disabled={busy !== null || !email.includes('@')}>
              {busy === 'email' ? t.connexion.emailBusy : t.connexion.emailSubmit}
            </button>
            <button type="button" className="btn-secondary" onClick={() => setMethode('choix')}>
              <ArrowLeft size={18} aria-hidden />
              {t.connexion.back}
            </button>
          </form>
        ) : (
          <Note>{t.connexion.emailSent(email.trim().toLowerCase())}</Note>
        )}

        {message ? <Note>{message}</Note> : null}
        {error ? <Note tone="error">{error}</Note> : null}

        <p className="text-center text-meta text-ink-muted">{t.connexion.terms}</p>
      </div>
    </main>
  )
}
