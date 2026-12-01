'use client'

import { useEffect, useState } from 'react'
import { Elements, PaymentElement, useElements, useStripe } from '@stripe/react-stripe-js'
import { loadStripe, type Stripe } from '@stripe/stripe-js'
import { Note, Spinner } from '@/components/Chrome'
import { api, ApiError, type Carte, type CarteASaisir } from '@/lib/api'
import { useLang, type Lang } from '@/lib/i18n'
import { useTheme } from '@/lib/theme'

const CLE_PUBLIQUE = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY ?? ''

let stripePromise: Promise<Stripe | null> | undefined
function chargerStripe() {
  stripePromise ??= loadStripe(CLE_PUBLIQUE)
  return stripePromise
}

/**
 * L'enregistrement de la carte, une fois pour toutes.
 *
 * Un SetupIntent, pas un paiement : rien n'est débité ni bloqué aujourd'hui.
 * La banque peut demander une authentification forte (3-D Secure), et c'est
 * Stripe qui l'affiche dans le formulaire — d'où `redirect: 'if_required'` :
 * on reste sur la page sauf si l'émetteur impose un aller-retour.
 *
 * En mode simulé (installation sans clé Stripe), l'API renvoie un intent sans
 * secret client : un bouton suffit, et il dit que c'est une carte de test.
 */
export function CarteBancaire({
  chargeDelayHours,
  onEnregistree,
}: {
  chargeDelayHours: number
  onEnregistree: (carte: Carte) => void
}) {
  const { t, errorText } = useLang()
  const [demande, setDemande] = useState<CarteASaisir | null>(null)
  const [failure, setFailure] = useState<unknown>(null)

  useEffect(() => {
    let annule = false
    api.demanderCarte()
      .then((d) => { if (!annule) setDemande(d) })
      .catch((err: unknown) => { if (!annule) setFailure(err) })
    return () => { annule = true }
  }, [])

  const error = failure === null ? '' : errorText(failure)

  return (
    <div className="flex flex-1 flex-col gap-6">
      <div>
        <h1 className="font-display text-display-md font-bold leading-tight">{t.carteBancaire.title}</h1>
        <p className="mt-3 text-ink-muted">{t.carteBancaire.hint(chargeDelayHours)}</p>
      </div>

      {error ? <Note tone="error">{error}</Note> : null}

      {!demande && !error ? <Spinner label={t.carteBancaire.busy} /> : null}

      {demande?.provider === 'simulate' ? (
        <CarteSimulee demande={demande} onEnregistree={onEnregistree} onErreur={setFailure} />
      ) : null}

      {demande?.provider === 'stripe' && demande.clientSecret ? (
        CLE_PUBLIQUE ? (
          <FormulaireStripe demande={demande} clientSecret={demande.clientSecret} onEnregistree={onEnregistree} onErreur={setFailure} />
        ) : (
          <Note tone="error">{t.carteBancaire.nonConfigure}</Note>
        )
      ) : null}
    </div>
  )
}

function CarteSimulee({
  demande,
  onEnregistree,
  onErreur,
}: {
  demande: CarteASaisir
  onEnregistree: (carte: Carte) => void
  onErreur: (err: unknown) => void
}) {
  const { t } = useLang()
  const [busy, setBusy] = useState(false)

  async function confirmer() {
    setBusy(true)
    onErreur(null)
    try {
      onEnregistree(await api.confirmerCarte(demande.setupIntentId))
    } catch (err) {
      onErreur(err)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <Note>{t.carteBancaire.simuleeHint}</Note>
      <button type="button" className="btn-primary" onClick={() => void confirmer()} disabled={busy}>
        {busy ? t.carteBancaire.busy : t.carteBancaire.simulee}
      </button>
    </div>
  )
}

function FormulaireStripe({
  demande,
  clientSecret,
  onEnregistree,
  onErreur,
}: {
  demande: CarteASaisir
  clientSecret: string
  onEnregistree: (carte: Carte) => void
  onErreur: (err: unknown) => void
}) {
  const { lang } = useLang()
  const { theme } = useTheme()
  return (
    <Elements
      stripe={chargerStripe()}
      options={{
        clientSecret,
        locale: lang as Lang,
        appearance: {
          theme: theme === 'dark' ? 'night' : 'stripe',
          variables: { colorPrimary: '#1D9E75', borderRadius: '12px', fontSizeBase: '17px' },
        },
      }}
    >
      <ChampsStripe demande={demande} onEnregistree={onEnregistree} onErreur={onErreur} />
    </Elements>
  )
}

function ChampsStripe({
  demande,
  onEnregistree,
  onErreur,
}: {
  demande: CarteASaisir
  onEnregistree: (carte: Carte) => void
  onErreur: (err: unknown) => void
}) {
  const { t } = useLang()
  const stripe = useStripe()
  const elements = useElements()
  const [busy, setBusy] = useState(false)
  const [pret, setPret] = useState(false)

  async function soumettre(event: React.FormEvent) {
    event.preventDefault()
    if (!stripe || !elements) return
    setBusy(true)
    onErreur(null)
    try {
      const { error, setupIntent } = await stripe.confirmSetup({
        elements,
        confirmParams: { return_url: window.location.href },
        redirect: 'if_required',
      })
      if (error || setupIntent?.status !== 'succeeded') {
        onErreur(new ApiError(error?.message ?? '', 'card_not_saved'))
        return
      }
      onEnregistree(await api.confirmerCarte(setupIntent.id ?? demande.setupIntentId))
    } catch (err) {
      onErreur(err)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={(e) => void soumettre(e)} className="flex flex-col gap-4">
      <PaymentElement onReady={() => setPret(true)} options={{ layout: 'tabs' }} />
      <button type="submit" className="btn-primary" disabled={!stripe || !pret || busy}>
        {busy ? t.carteBancaire.busy : t.carteBancaire.submit}
      </button>
    </form>
  )
}
