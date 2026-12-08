import type { Alerte } from './simulateur'
import type { EtatBorne, Parc, SiteParc } from './types'

const GRAVITE: Record<EtatBorne, number> = { online: 0, low_stock: 1, door_open: 2, offline: 3 }

/** L'état d'un site : celui de sa borne la plus à plaindre. */
export function pireEtat(site: SiteParc): EtatBorne {
  return site.kiosks.reduce<EtatBorne>(
    (pire, k) => (GRAVITE[k.status] > GRAVITE[pire] ? k.status : pire),
    'online',
  )
}

/** Les chiffres du bandeau : campings, bornes, bornes en ligne, alertes. */
export function chiffres(parc: Parc, alertes: Alerte[]) {
  const bornes = parc.sites.flatMap((s) => s.kiosks)
  return {
    sites: parc.sites.length,
    bornes: bornes.length,
    enLigne: bornes.filter((k) => k.status !== 'offline').length,
    alertes: alertes.length,
  }
}
