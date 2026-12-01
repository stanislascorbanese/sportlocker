'use client'

import type { Route } from 'next'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { ArrowRight, CreditCard, KeyRound, RotateCcw, UserRound } from 'lucide-react'
import { CarteBancaire } from '@/components/CarteBancaire'
import { Note, Spinner, StockPill, TopBar } from '@/components/Chrome'
import { ItemGlyph } from '@/components/ItemGlyph'
import { LockerReveal } from '@/components/LockerReveal'
import { api } from '@/lib/api'
import { formaterEuros } from '@/lib/argent'
import { retenirRetour, useCompte } from '@/lib/compte'
import { ApiError, type AvailableItem, type Compte, type Kiosk, type Loan, type PreuvePresence } from '@/lib/contract'
import { useLang } from '@/lib/i18n'
import { forgetSessionToken, getQrSecret, getStay, saveLoanId, saveQrSecret, saveStay } from '@/lib/session'
import { cn } from '@/lib/cn'

/**
 * Le parcours entier, en une page et quatre étapes.
 *
 * Un seul écran à la fois, une seule action possible sur chacun : le vacancier
 * est debout devant une borne, souvent avec un enfant qui tire sur son bras.
 * Tout ce qui ressemble à un menu, un onglet ou un réglage a été écarté.
 *
 * Les erreurs sont gardées sous forme de code, pas de phrase : le vacancier
 * peut changer de langue au milieu du parcours, et un message figé au moment du
 * throw resterait dans la langue précédente.
 */

type Step =
  | 'loading' | 'identify' | 'choose' | 'opening' | 'opened' | 'blocked' | 'dead'
  // Libre-service (régime « ouvert ») : l'explication, puis la carte si elle manque.
  | 'explication' | 'carte'

/**
 * Qui emprunte : un client avec son numéro de séjour, ou n'importe qui avec
 * son compte. Sous le régime « clients » il n'y a que le premier ; sous le
 * régime « ouvert », les deux — le client de l'établissement garde sa porte.
 */
type Mode = 'sejour' | 'compte'

export function BorneFlow({ serial, qrSecret }: { serial: string; qrSecret: string | null }) {
  const { t, lang, itemLabel, errorText } = useLang()
  const router = useRouter()
  const { etat: etatCompte } = useCompte()

  const [step, setStep] = useState<Step>('loading')
  const [mode, setMode] = useState<Mode>('sejour')
  const [kiosk, setKiosk] = useState<Kiosk | null>(null)
  const [compte, setCompte] = useState<Compte | null>(null)
  const [stayId, setStayId] = useState<string | null>(null)
  const [guestName, setGuestName] = useState('')
  const [loan, setLoan] = useState<Loan | null>(null)
  const [failure, setFailure] = useState<unknown>(null)
  const [attente, setAttente] = useState<string | null>(null)
  const [sessionExpiree, setSessionExpiree] = useState(false)

  // Le secret lu dans le QR vaut pour l'emprunt qui suit sur cette borne :
  // c'est la preuve qu'on est devant, sans demander la position.
  useEffect(() => {
    if (qrSecret) saveQrSecret(serial, qrSecret)
  }, [serial, qrSecret])

  const [stayRef, setStayRef] = useState('')
  const [lastName, setLastName] = useState('')
  const [busy, setBusy] = useState(false)

  const error = failure === null ? '' : errorText(failure)

  /* Relit l'état de la borne sans recharger la page. Sert à l'écran « la borne
   * est vide » : du matériel rentre au fil de la journée, et quelqu'un qui
   * attend devant préfère appuyer sur un bouton que deviner le geste de
   * rafraîchissement de son navigateur. */
  const [relisant, setRelisant] = useState(false)
  async function reload() {
    setRelisant(true)
    try {
      setKiosk(await api.getKiosk(serial))
    } catch (err) {
      setFailure(err)
    } finally {
      setRelisant(false)
    }
  }

  useEffect(() => {
    let cancelled = false
    api
      .getKiosk(serial)
      .then((data) => {
        if (cancelled) return
        setKiosk(data)
        // On repropose ce qu'il a saisi la dernière fois sur cette même borne :
        // sur un lieu de séjour, on revient chercher un ballon plusieurs fois par semaine.
        const remembered = getStay()
        if (remembered?.serial === serial) {
          setStayRef(remembered.stayRef)
          setLastName(remembered.lastName)
        }
        // Ouvert à tous : on explique d'abord ce qui engage (compte, carte,
        // caution) — décision n°2 du 15/09. Réservé aux clients : le séjour,
        // comme avant.
        setStep(data.regime === 'ouvert' ? 'explication' : 'identify')
      })
      .catch((err: unknown) => {
        if (cancelled) return
        setFailure(err)
        setStep('dead')
      })
    return () => {
      cancelled = true
    }
  }, [serial])

  const identify = useCallback(
    async (event: React.FormEvent) => {
      event.preventDefault()
      setBusy(true)
      setFailure(null)
      try {
        const identity = await api.identify(serial, stayRef.trim(), lastName.trim())
        setStayId(identity.stayId)
        setGuestName(identity.guestName)
        saveStay({ stayRef: stayRef.trim(), lastName: lastName.trim(), serial })

        if (identity.activeLoan) {
          setLoan(identity.activeLoan)
          saveLoanId(identity.activeLoan.id)
          setStep('blocked')
        } else {
          setStep('choose')
        }
      } catch (err) {
        setFailure(err)
      } finally {
        setBusy(false)
      }
    },
    [serial, stayRef, lastName],
  )

  /**
   * Libre-service : après l'explication. Pas de compte → la page de connexion,
   * qui ramène ici. Un compte → sa carte s'il en manque une, sinon le choix.
   */
  const continuerEnCompte = useCallback(async () => {
    setFailure(null)
    setSessionExpiree(false)
    setMode('compte')
    if (etatCompte !== 'connecte') {
      const retour = `/b/${encodeURIComponent(serial)}`
      retenirRetour(retour)
      router.push(`/login?retour=${encodeURIComponent(retour)}` as Route)
      return
    }
    setBusy(true)
    try {
      const c = await api.getCompte()
      setCompte(c)
      if (c.activeLoan) {
        setLoan(c.activeLoan)
        saveLoanId(c.activeLoan.id)
        setStep('blocked')
      } else {
        setStep(c.carte ? 'choose' : 'carte')
      }
    } catch (err) {
      if (err instanceof ApiError && err.code === 'account_required') {
        // Jeton de session périmé (7 jours) : on l'oublie, et on le dit.
        forgetSessionToken()
        setSessionExpiree(true)
      } else {
        setFailure(err)
      }
    } finally {
      setBusy(false)
    }
  }, [etatCompte, router, serial])

  /**
   * La preuve qu'on est devant la borne, pour un emprunt par compte : le
   * secret du QR scanné, ou à défaut la position du téléphone. Sans l'un ni
   * l'autre, l'API refuse — et l'écran dit de scanner le QR.
   */
  const preuveDePresence = useCallback(async (): Promise<PreuvePresence> => {
    const secret = getQrSecret(serial)
    if (secret) return { qrSecret: secret }
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      throw new ApiError('', 'presence_required')
    }
    setAttente(t.presence.demande)
    try {
      const p = await new Promise<GeolocationPosition>((resolve, reject) =>
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 15_000,
          maximumAge: 0,
        }),
      )
      return {
        position: { latitude: p.coords.latitude, longitude: p.coords.longitude, precision: p.coords.accuracy },
      }
    } catch {
      throw new ApiError(t.presence.refus, 'presence_required')
    } finally {
      setAttente(null)
    }
  }, [serial, t])

  const borrow = useCallback(
    async (item: AvailableItem) => {
      if (mode === 'sejour' && !stayId) return
      setStep('opening')
      setFailure(null)
      try {
        const created = mode === 'compte'
          ? await api.borrowAsUser(serial, item.itemTypeId, await preuveDePresence())
          : await api.borrow(serial, stayId!, item.itemTypeId)
        setLoan(created)
        saveLoanId(created.id)
        setStep('opened')
      } catch (err) {
        if (err instanceof ApiError && err.code === 'card_required') {
          setStep('carte')
          return
        }
        setFailure(err)
        setStep('choose')
      }
    },
    [mode, serial, stayId, preuveDePresence],
  )

  /* Le total en rayon, affiché sous le titre du choix : il dit d'un coup d'œil
   * si la borne vaut le déplacement, avant qu'on ait lu la moindre tuile. */
  const inStock = useMemo(
    () => (kiosk ? kiosk.items.reduce((sum, item) => sum + item.available, 0) : 0),
    [kiosk],
  )

  if (step === 'loading') {
    return (
      <main className="screen">
        <TopBar />
        <Spinner label={t.kiosk.connecting} />
      </main>
    )
  }

  if (step === 'dead') {
    return (
      <main className="screen">
        <TopBar />
        <div className="flex flex-1 flex-col justify-center gap-6">
          <h1 className="font-display text-display-md font-bold">{t.kiosk.deadTitle}</h1>
          <Note tone="error">{error || t.kiosk.deadFallback}</Note>
          <button type="button" onClick={() => location.reload()} className="btn-secondary">
            <RotateCcw size={18} aria-hidden /> {t.kiosk.retry}
          </button>
        </div>
      </main>
    )
  }

  return (
    <main className="screen">
      <TopBar siteName={kiosk?.siteName} />

      {step === 'explication' && kiosk ? (
        <div className="flex flex-1 flex-col justify-center gap-6">
          <div>
            <h1 className="font-display text-display-md font-bold leading-tight">{t.libre.title}</h1>
            <p className="mt-3 text-ink-muted">{t.libre.hint}</p>
          </div>

          <ol className="flex flex-col gap-3">
            <Etape icone={<UserRound size={20} aria-hidden />}>{t.libre.etapeCompte}</Etape>
            <Etape icone={<CreditCard size={20} aria-hidden />}>
              {t.libre.etapeCarte(kiosk.chargeDelayHours)}
              {' '}
              {cautionsDe(kiosk, (c) => t.libre.etapeCaution(formaterEuros(c.min, lang), formaterEuros(c.max, lang)))}
            </Etape>
            <Etape icone={<KeyRound size={20} aria-hidden />}>
              {kiosk.feeCents > 0 ? t.libre.tarifPayant(formaterEuros(kiosk.feeCents, lang)) : t.libre.tarifGratuit}
            </Etape>
          </ol>

          {sessionExpiree ? <Note tone="error">{t.libre.sessionExpiree}</Note> : null}
          {error ? <Note tone="error">{error}</Note> : null}

          <button type="button" className="btn-primary" disabled={busy} onClick={() => void continuerEnCompte()}>
            {busy ? t.identify.submitBusy : t.libre.continuer}
            {busy ? null : <ArrowRight size={20} aria-hidden />}
          </button>
          <button
            type="button"
            className="btn-secondary"
            disabled={busy}
            onClick={() => { setMode('sejour'); setFailure(null); setStep('identify') }}
          >
            {t.libre.sejour}
          </button>
        </div>
      ) : null}

      {step === 'carte' && kiosk ? (
        <CarteBancaire
          chargeDelayHours={kiosk.chargeDelayHours}
          onEnregistree={(carte) => {
            setCompte((c) => (c ? { ...c, carte } : c))
            setFailure(null)
            setStep('choose')
          }}
        />
      ) : null}

      {step === 'identify' ? (
        <div className="flex flex-1 flex-col justify-center gap-8">
          <div>
            <h1 className="font-display text-display-md font-bold leading-tight">
              {t.identify.title}
            </h1>
            <p className="mt-3 text-ink-muted">{t.identify.hint}</p>
          </div>

          <form onSubmit={identify} className="flex flex-col gap-5">
            <div>
              <label htmlFor="stayRef" className="label">
                {t.identify.stayRefLabel}
              </label>
              <input
                id="stayRef"
                value={stayRef}
                onChange={(event) => setStayRef(event.target.value)}
                className="field"
                inputMode="text"
                autoComplete="off"
                aria-describedby="stayRefHelp"
                placeholder="214"
                enterKeyHint="next"
                required
              />
              <p id="stayRefHelp" className="mt-1.5 text-meta text-ink-muted">
                {t.identify.stayRefHelp}
              </p>
            </div>

            <div>
              <label htmlFor="lastName" className="label">
                {t.identify.lastNameLabel}
              </label>
              <input
                id="lastName"
                value={lastName}
                onChange={(event) => setLastName(event.target.value)}
                className="field"
                autoComplete="family-name"
                autoCapitalize="words"
                placeholder="Martin"
                enterKeyHint="go"
                required
              />
            </div>

            {error ? <Note tone="error">{error}</Note> : null}

            <button type="submit" className="btn-primary" disabled={busy}>
              {busy ? t.identify.submitBusy : t.identify.submit}
              {busy ? null : <ArrowRight size={20} aria-hidden />}
            </button>

            <p className="text-center text-meta text-ink-muted">{t.identify.privacy}</p>
          </form>
        </div>
      ) : null}

      {step === 'choose' && kiosk ? (
        <div className="flex flex-1 flex-col gap-6">
          {/* « Qu'est-ce qui vous ferait plaisir ? » au-dessus d'une borne vide ne
            * veut rien dire, et la pastille de stock répéterait le message de
            * l'écran juste en dessous. Un écran dédié se suffit à lui-même. */}
          {inStock > 0 ? (
            <div>
              <h1 className="font-display text-display-md font-bold leading-tight">
                {t.choose.title}
              </h1>
              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2">
                {guestName ? (
                  <p className="text-ink-muted">{t.choose.greeting(guestName)}</p>
                ) : mode === 'compte' && compte?.displayName ? (
                  <p className="text-ink-muted">{t.choose.greeting(compte.displayName)}</p>
                ) : null}
                <StockPill count={inStock} label={t.choose.stock(inStock)} />
              </div>
              {mode === 'compte' && kiosk.feeCents > 0 ? (
                <p className="mt-2 text-meta text-ink-muted">{t.choose.tarif(formaterEuros(kiosk.feeCents, lang))}</p>
              ) : null}
            </div>
          ) : null}

          {error ? <Note tone="error">{error}</Note> : null}

          {/*
            * Une borne vide n'est pas une grille d'articles indisponibles.
            *
            * Afficher neuf tuiles grises donne l'impression d'une application en
            * panne : le vacancier voit du contenu éteint et ne sait pas si c'est
            * lui, son téléphone ou la borne. Un écran qui dit la vérité en une
            * phrase, et qui dit quoi faire ensuite, vaut mieux que neuf cartes
            * mortes.
            *
            * Le bouton relit la borne sans recharger la page : du matériel rentre
            * au fil de la journée, et quelqu'un qui attend devant préfère un
            * bouton à un geste de rafraîchissement.
            */}
          {inStock === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-5 text-center">
              <ItemGlyph kind="autre" className="h-16 w-16 text-ink-muted opacity-50" />
              <div className="space-y-2">
                <h2 className="font-display text-display-sm font-bold">{t.choose.emptyTitle}</h2>
                <p className="max-w-sm text-ink-muted">{t.choose.emptyHint}</p>
              </div>
              <button
                type="button"
                className="btn-secondary"
                disabled={relisant}
                onClick={() => void reload()}
              >
                {t.choose.emptyAgain}
              </button>
            </div>
          ) : (
          <ul className="grid grid-cols-2 gap-3">
            {kiosk.items.map((item) => {
              const out = item.available <= 0
              return (
                <li key={item.itemTypeId}>
                  <button
                    type="button"
                    disabled={out}
                    onClick={() => void borrow(item)}
                    className={cn(
                      'flex h-full w-full flex-col items-center gap-3 rounded-card border-2 p-5 text-center transition-colors duration-base',
                      out
                        ? 'cursor-not-allowed border-line bg-surface-2 text-ink-muted opacity-60'
                        : 'border-line bg-surface text-ink hover:border-brand hover:bg-brand-soft',
                    )}
                  >
                    <ItemGlyph kind={item.kind} className="h-16 w-16 text-ink" />
                    <span className="text-[1.0625rem] font-bold leading-snug">
                      {itemLabel(item.kind, item.label)}
                    </span>
                    <StockPill
                      count={item.available}
                      label={out ? t.choose.soldOut : t.choose.available(item.available)}
                    />
                    {mode === 'compte' && item.cautionCents > 0 ? (
                      <span className="text-meta text-ink-muted">
                        {t.choose.caution(formaterEuros(item.cautionCents, lang))}
                      </span>
                    ) : null}
                  </button>
                </li>
              )
            })}
          </ul>
          )}

          {inStock > 0 ? (
            <p className="mt-auto pt-4 text-center text-meta text-ink-muted">{t.choose.footer}</p>
          ) : null}
        </div>
      ) : null}

      {step === 'opening' ? (
        <div className="flex flex-1 flex-col justify-center">
          <Spinner label={attente ?? t.kiosk.opening} />
        </div>
      ) : null}

      {step === 'opened' && loan ? (
        <div className="flex flex-1 flex-col justify-center gap-7">
          <LockerReveal
            lockerNumber={loan.lockerNumber}
            title={t.opened.title}
            itemLabel={itemLabel(loan.kind, loan.itemLabel)}
            kind={loan.kind}
          />
          <p className="text-center text-ink-muted">{t.opened.instruction}</p>
          <Link href="/emprunt" className="btn-secondary">
            {t.opened.seeLoan}
          </Link>
        </div>
      ) : null}

      {step === 'blocked' && loan ? (
        <div className="flex flex-1 flex-col justify-center gap-7">
          <div>
            <h1 className="font-display text-display-md font-bold leading-tight">
              {t.blocked.title} {itemLabel(loan.kind, loan.itemLabel)}
            </h1>
            <p className="mt-3 text-ink-muted">{t.blocked.hint}</p>
          </div>
          <Link href="/emprunt" className="btn-primary">
            {t.blocked.cta}
          </Link>
        </div>
      ) : null}
    </main>
  )
}

/** Une ligne de l'écran d'explication : un pictogramme, une phrase. */
function Etape({ icone, children }: { icone: React.ReactNode; children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-3 rounded-card border border-line bg-surface px-4 py-3">
      <span className="mt-0.5 shrink-0 text-brand">{icone}</span>
      <span className="text-[0.9375rem] leading-relaxed">{children}</span>
    </li>
  )
}

/** L'étendue des cautions de la borne, ou rien si tout est à 0. */
function cautionsDe(kiosk: Kiosk, rendre: (c: { min: number; max: number }) => string): string | null {
  // Ce qu'on peut emprunter ici, pas tout le catalogue : un type absent de
  // la borne n'engage aucune caution.
  const presents = kiosk.items.filter((i) => i.available > 0)
  const montants = (presents.length > 0 ? presents : kiosk.items).map((i) => i.cautionCents).filter((c) => c > 0)
  if (montants.length === 0) return null
  return rendre({ min: Math.min(...montants), max: Math.max(...montants) })
}
