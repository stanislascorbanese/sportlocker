'use client'

import { useCallback, useEffect, useState } from 'react'
import { ApiError, messageFor } from './contract'
import { forgetSessionToken, getSessionToken, saveSessionToken } from './session'

/**
 * Le compte du vacancier, pour le libre-service.
 *
 * Ce que l'API reconnaît, c'est un jeton de session (7 jours) qu'elle émet
 * contre un jeton Firebase, une fois, à la connexion. Le reste de l'app ne
 * touche jamais Firebase : elle lit le jeton de session, l'envoie dans
 * `Authorization`, et l'oublie quand l'API le refuse. Firebase n'est chargé
 * que sur la page de connexion (~150 Ko de JS que les autres écrans ne paient
 * pas), avec deux méthodes, celles de juillet : Google, et un lien par e-mail
 * envoyé par l'API — pas de mot de passe à inventer debout devant une borne.
 */

const BASE = process.env.NEXT_PUBLIC_API_URL ?? ''
const EMAIL_LIEN_KEY = 'sl-email-lien'
const RETOUR_KEY = 'sl-retour'

export type EtatCompte = 'inconnu' | 'anonyme' | 'connecte'

/** Connecté ou pas : c'est le jeton de session qui fait foi, pas Firebase. */
export function useCompte() {
  const [etat, setEtat] = useState<EtatCompte>('inconnu')

  useEffect(() => {
    setEtat(getSessionToken() ? 'connecte' : 'anonyme')
  }, [])

  const deconnecter = useCallback(async () => {
    forgetSessionToken()
    setEtat('anonyme')
    try {
      const { getAuth, signOut } = await import('firebase/auth')
      await signOut(getAuth(await appFirebase()))
    } catch {
      /* Firebase pas chargé ou pas configuré : le jeton de session suffisait */
    }
  }, [])

  return { etat, deconnecter }
}

/**
 * Où revenir après la connexion. Gardé dans le navigateur plutôt que dans
 * l'URL : le lien par e-mail revient sur /login sans rien d'autre.
 */
export function retenirRetour(path: string): void {
  try { window.localStorage.setItem(RETOUR_KEY, path) } catch { /* tant pis */ }
}
export function lireRetour(): string {
  try {
    const v = window.localStorage.getItem(RETOUR_KEY)
    // Un chemin de l'app seulement : jamais une URL externe glissée là par
    // quelqu'un d'autre.
    return v && v.startsWith('/') && !v.startsWith('//') ? v : '/'
  } catch {
    return '/'
  }
}

function configFirebase() {
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY
  const authDomain = process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID
  const appId = process.env.NEXT_PUBLIC_FIREBASE_APP_ID
  if (!apiKey || !authDomain || !projectId || !appId) return null
  return { apiKey, authDomain, projectId, appId }
}

/** Firebase est configuré quand les quatre NEXT_PUBLIC_FIREBASE_* sont posées au build. */
export const firebaseConfigure = configFirebase() !== null

async function appFirebase() {
  const config = configFirebase()
  if (!config) throw new ApiError(messageFor('network'), 'firebase_absent')
  const { getApps, getApp, initializeApp } = await import('firebase/app')
  return getApps().length ? getApp() : initializeApp(config)
}

/**
 * Échange le jeton Firebase contre la session SportLocker. C'est ici que le
 * compte existe côté API (création ou rafraîchissement de la ligne users).
 */
async function ouvrirSession(idToken: string): Promise<void> {
  let res: Response
  try {
    res = await fetch(`${BASE}/v1/auth/register`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ idToken }),
    })
  } catch {
    throw new ApiError(messageFor('network'), 'network')
  }
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string }
    throw new ApiError(messageFor(body.error ?? `http_${res.status}`), body.error ?? `http_${res.status}`)
  }
  const data = (await res.json()) as { sessionToken?: string }
  if (!data.sessionToken) throw new ApiError(messageFor('bad_response'), 'bad_response')
  saveSessionToken(data.sessionToken)
}

export async function connecterAvecGoogle(): Promise<void> {
  const { getAuth, GoogleAuthProvider, signInWithPopup } = await import('firebase/auth')
  const auth = getAuth(await appFirebase())
  const cred = await signInWithPopup(auth, new GoogleAuthProvider())
  await ouvrirSession(await cred.user.getIdToken())
}

/**
 * Demande à l'API d'envoyer le lien de connexion : e-mail en français, aux
 * couleurs de SportLocker, via Resend — plutôt que le modèle anglais de
 * Firebase qui finit en spam. L'API répond toujours « ok » (anti-énumération).
 */
export async function envoyerLienConnexion(email: string): Promise<void> {
  let res: Response
  try {
    res = await fetch(`${BASE}/v1/auth/signin-link`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email }),
    })
  } catch {
    throw new ApiError(messageFor('network'), 'network')
  }
  if (!res.ok) throw new ApiError(messageFor(`http_${res.status}`), `http_${res.status}`)
  try { window.localStorage.setItem(EMAIL_LIEN_KEY, email) } catch { /* on redemandera l'adresse */ }
}

/**
 * Au retour par le lien : finalise la connexion si l'URL courante est un lien
 * Firebase. Renvoie `false` si ce n'en est pas un, `null` si l'adresse à
 * confirmer manque (autre appareil, navigation privée), `true` une fois la
 * session ouverte.
 */
export async function terminerLienConnexion(): Promise<boolean | null> {
  const { getAuth, isSignInWithEmailLink, signInWithEmailLink } = await import('firebase/auth')
  const auth = getAuth(await appFirebase())
  const url = window.location.href
  if (!isSignInWithEmailLink(auth, url)) return false
  let email: string | null = null
  try { email = window.localStorage.getItem(EMAIL_LIEN_KEY) } catch { /* rien */ }
  if (!email) return null
  const cred = await signInWithEmailLink(auth, email, url)
  try { window.localStorage.removeItem(EMAIL_LIEN_KEY) } catch { /* rien */ }
  await ouvrirSession(await cred.user.getIdToken())
  return true
}
