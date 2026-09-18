import { BorneFlow } from './BorneFlow'

/**
 * La borne. C'est l'écran qu'ouvre le QR code collé dessus.
 *
 * `serial` est le numéro de série imprimé sur la machine (SL-001). Il n'est pas
 * secret : il désigne un objet public, et rien ne se déclenche sans le couple
 * séjour + nom que seul un client de l’établissement connaît.
 */
export default async function BornePage({
  params,
  searchParams,
}: {
  params: Promise<{ serial: string }>
  searchParams: Promise<{ k?: string | string[] }>
}) {
  const { serial } = await params
  // `k` : le secret imprimé dans le QR code de la borne. Une URL tapée à la
  // main ne l'a pas ; c'est ce qui distingue « j'ai scanné » de « j'ai
  // deviné », et dispense de la vérification de position en libre-service.
  const { k } = await searchParams
  const qrSecret = typeof k === 'string' && /^[A-Za-z0-9_-]{8,64}$/.test(k) ? k : null
  return <BorneFlow serial={decodeURIComponent(serial)} qrSecret={qrSecret} />
}
