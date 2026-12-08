import { AccueilCarte } from '@/components/AccueilCarte'

/**
 * L'accueil : on arrive sur la carte des bornes (voir AccueilCarte).
 *
 * Le QR code collé sur la borne, lui, mène toujours droit à /b/<code> : cette
 * page n'est que pour qui n'a pas de borne sous les yeux.
 */
export default function Home() {
  return <AccueilCarte />
}
