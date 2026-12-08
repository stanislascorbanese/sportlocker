import type { Lang } from '../lang'

/**
 * Dictionnaire de l'écran « Suivi du parc ».
 *
 * L'écran montre des bornes fictives tant qu'il n'est pas branché sur un vrai
 * parc : le mot « Démonstration » doit rester visible, et les textes ne
 * prétendent jamais que ce qu'on voit est mesuré sur le terrain.
 */

type Key =
  | 'title' | 'metaTitle' | 'demoBadge' | 'demoLocal' | 'demoApi'
  | 'kpiSites' | 'kpiKiosks' | 'kpiOnline' | 'kpiAlerts'
  | 'scenario' | 'scCalm' | 'scRush' | 'scOutage' | 'scUnreturned'
  | 'mapTitle' | 'mapLoading' | 'mapAria'
  | 'alertsTitle' | 'alertsNone' | 'alertsNoneHint'
  | 'alertOffline' | 'alertDoorOpen' | 'alertOverdue' | 'alertLowStock'
  | 'locker' | 'since'
  | 'sitesTitle' | 'colKiosk' | 'colStatus' | 'colToTake' | 'colFree' | 'colSeen'
  | 'stOnline' | 'stOffline' | 'stDoorOpen' | 'stLowStock'
  | 'journalTitle' | 'journalEmpty'
  | 'evLoanStarted' | 'evLoanReturned' | 'evOverdue' | 'evOffline' | 'evOnline' | 'evDoorOpen'

const STRINGS: Record<Lang, Record<Key, string>> = {
  fr: {
    title: 'Suivi du parc',
    metaTitle: 'Suivi du parc',
    demoBadge: 'Démonstration',
    demoLocal: 'Bornes et évènements fictifs, simulés dans ce navigateur.',
    demoApi: 'Bornes et évènements fictifs, simulés en direct par l’API.',
    kpiSites: 'Campings',
    kpiKiosks: 'Bornes',
    kpiOnline: 'En ligne',
    kpiAlerts: 'Alertes',
    scenario: 'Scénario de la démo',
    scCalm: 'Journée calme',
    scRush: 'Pic de l’après-midi',
    scOutage: 'Panne de réseau',
    scUnreturned: 'Matériel non rendu',
    mapTitle: 'Campings sur la côte atlantique',
    mapLoading: 'Chargement de la carte…',
    mapAria: 'Carte des campings équipés',
    alertsTitle: 'À traiter',
    alertsNone: 'Aucune alerte',
    alertsNoneHint: 'Toutes les bornes répondent, aucune porte ouverte, rien n’est resté dehors.',
    alertOffline: 'Hors ligne',
    alertDoorOpen: 'Porte ouverte',
    alertOverdue: 'Non rendu',
    alertLowStock: 'Presque vide',
    locker: 'casier',
    since: 'depuis',
    sitesTitle: 'Bornes par camping',
    colKiosk: 'Borne',
    colStatus: 'État',
    colToTake: 'À prendre',
    colFree: 'Casiers libres',
    colSeen: 'Dernier signe',
    stOnline: 'En service',
    stOffline: 'Hors ligne',
    stDoorOpen: 'Porte ouverte',
    stLowStock: 'Presque vide',
    journalTitle: 'Ce qui se passe',
    journalEmpty: 'Rien pour l’instant. Ça arrive.',
    evLoanStarted: 'Emprunt',
    evLoanReturned: 'Retour',
    evOverdue: 'Non rendu',
    evOffline: 'Passée hors ligne',
    evOnline: 'De retour en ligne',
    evDoorOpen: 'Porte ouverte',
  },
  en: {
    title: 'Fleet tracking',
    metaTitle: 'Fleet tracking',
    demoBadge: 'Demo',
    demoLocal: 'Made-up kiosks and events, simulated in this browser.',
    demoApi: 'Made-up kiosks and events, simulated live by the API.',
    kpiSites: 'Campsites',
    kpiKiosks: 'Kiosks',
    kpiOnline: 'Online',
    kpiAlerts: 'Alerts',
    scenario: 'Demo scenario',
    scCalm: 'Quiet day',
    scRush: 'Afternoon rush',
    scOutage: 'Network outage',
    scUnreturned: 'Item not returned',
    mapTitle: 'Campsites on the Atlantic coast',
    mapLoading: 'Loading the map…',
    mapAria: 'Map of equipped campsites',
    alertsTitle: 'To handle',
    alertsNone: 'No alerts',
    alertsNoneHint: 'Every kiosk answers, no door is open, nothing was left out.',
    alertOffline: 'Offline',
    alertDoorOpen: 'Door open',
    alertOverdue: 'Not returned',
    alertLowStock: 'Nearly empty',
    locker: 'locker',
    since: 'since',
    sitesTitle: 'Kiosks by campsite',
    colKiosk: 'Kiosk',
    colStatus: 'Status',
    colToTake: 'To take',
    colFree: 'Free lockers',
    colSeen: 'Last seen',
    stOnline: 'In service',
    stOffline: 'Offline',
    stDoorOpen: 'Door open',
    stLowStock: 'Nearly empty',
    journalTitle: 'What is happening',
    journalEmpty: 'Nothing yet. It will.',
    evLoanStarted: 'Item taken',
    evLoanReturned: 'Item returned',
    evOverdue: 'Not returned',
    evOffline: 'Went offline',
    evOnline: 'Back online',
    evDoorOpen: 'Door open',
  },
}

export function parcStrings(lang: Lang): Record<Key, string> {
  return STRINGS[lang]
}
