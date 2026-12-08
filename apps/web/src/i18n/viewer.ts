/**
 * Textes du viewer 3D de la borne (src/components/LockerDistributor3D.astro).
 *
 * Le français est la source ; l'anglais a le même type, donc une clé oubliée fait
 * échouer `astro check`. La partie `js` est sérialisée dans la page et lue par le
 * script du viewer (un script en ligne, qui ne peut pas importer ce module).
 */
import type { Lang } from './index'

const fr = {
  cartes: [
    { k: 'Borne', v: 'Terrain multisports', accent: false },
    { k: 'État', v: 'En ligne', accent: true },
    { k: 'Alimentation', v: '230 V · 4G', accent: false },
    { k: 'Casiers', v: '8', accent: false },
  ],
  aria: 'Rendu 3D interactif annoté d’une borne SportLocker à huit casiers : deux grandes portes pour le matériel long, six casiers à ballons, et la plaque QR code que le vacancier scanne avec son téléphone. Des étiquettes reliées par des lignes de repère désignent les composants principaux.',
  // Les six étiquettes, restituées en texte pour les lecteurs d'écran.
  a11y: [
    { t: 'Casiers matériel long', d: 'Deux grandes portes pour raquettes, cordes à sauter, plots et frisbees. Verrou électromécanique IP54.' },
    { t: 'Casiers ballons', d: 'Six casiers 30×30×30 cm pour les ballons de football, basket et volley. Un article par casier.' },
    { t: 'QR code de la borne', d: 'Le vacancier le scanne avec son propre téléphone. Aucun écran tactile à casser, à nettoyer ni à remplacer.' },
    { t: 'Alimentation 230 V', d: 'Une prise standard, environ 30 W en veille. Onduleur intégré : la borne survit à une coupure de courant.' },
    { t: '4G intégrée', d: 'Carte SIM fournie. Aucun raccordement à votre réseau, aucun accès à votre wifi, aucun câble à tirer.' },
    { t: 'Capteur de fermeture', d: 'Sur chaque porte. Le retour est détecté tout seul, sans que le vacancier ait quoi que ce soit à valider.' },
  ],
  boutons: { ouvrir: 'Ouvrir toutes les portes', rotation: 'Rotation auto', masquer: 'Masquer les étiquettes', reinit: 'Réinitialiser la vue' },
  legende: ['Disponible', 'Emprunté', 'À regarnir', 'Maintenance'],
  aide: 'Glissez pour pivoter · molette pour zoomer · cliquez une porte pour l’ouvrir · survolez (ou touchez) une étiquette pour en lire le détail. Les couleurs sont celles de votre tableau de bord : vert disponible, bleu emprunté, orange casier vide à regarnir.',
  js: {
    ouvrir: 'Ouvrir toutes les portes',
    fermer: 'Fermer toutes les portes',
    masquer: 'Masquer les étiquettes',
    afficher: 'Afficher les étiquettes',
    scan1: 'Scannez ce QR code',
    scan2: 'avec votre téléphone',
    plaque: ['Borne 8 casiers', 'S/N  SL-0000', '230 V ~ 50 Hz', '30 W en veille', '4G intégrée', 'IP54  ·  CE'],
    portes: ['Raquettes', 'Plage', 'Football', 'Basket', 'Volley', 'Frisbee', 'Mölkky', 'Boules'],
    etats: { idle: 'Disponible', active: 'Emprunté', refill: 'À regarnir' },
    etiquettes: [
      { t: 'Casiers matériel long', d: 'Deux portes de 1 m pour raquettes, cordes à sauter, plots et frisbees. Verrou électromécanique IP54.' },
      { t: 'Casiers ballons', d: 'Six casiers 30×30×30 cm : football, basket, volley. Un article par casier, rien à trier au retour.' },
      { t: 'Alimentation 230 V', d: 'Une prise standard, environ 30 W en veille. Onduleur intégré : la borne survit à une coupure de courant.' },
      { t: '4G intégrée', d: 'Carte SIM fournie. Aucun raccordement à votre réseau, aucun accès à votre wifi, aucun câble à tirer.' },
      { t: 'QR code de la borne', d: 'Le vacancier le scanne avec son propre téléphone. Aucun écran tactile à casser, à nettoyer ni à remplacer.' },
      { t: 'Capteur de fermeture', d: 'Sur chaque porte. Le retour est détecté tout seul, sans que le vacancier ait quoi que ce soit à valider.' },
    ],
    interrompu: 'Aperçu 3D temporairement interrompu',
    interrompuAide: 'Le navigateur a fermé le contexte graphique. Rechargez la page pour relancer le rendu.',
    recharger: 'Recharger la page',
    moteur: 'Le moteur 3D n’a pas pu se charger.',
  },
}

export type Viewer = typeof fr

const en: Viewer = {
  cartes: [
    { k: 'Kiosk', v: 'Multi-sport court', accent: false },
    { k: 'Status', v: 'Online', accent: true },
    { k: 'Power', v: '230 V · 4G', accent: false },
    { k: 'Lockers', v: '8', accent: false },
  ],
  aria: 'Interactive, annotated 3D model of a SportLocker kiosk with eight lockers: two tall doors for long equipment, six ball lockers, and the QR code plate that guests scan with their phone. Labels joined by guide lines point to the main components.',
  a11y: [
    { t: 'Long-equipment lockers', d: 'Two tall doors for rackets, skipping ropes, cones and frisbees. IP54 electromechanical lock.' },
    { t: 'Ball lockers', d: 'Six 30×30×30 cm lockers for footballs, basketballs and volleyballs. One item per locker.' },
    { t: 'Kiosk QR code', d: 'Guests scan it with their own phone. No touchscreen to break, clean or replace.' },
    { t: '230 V power', d: 'A standard socket, about 30 W on standby. Built-in UPS: the kiosk rides through a power cut.' },
    { t: 'Built-in 4G', d: 'SIM card supplied. No connection to your network, no access to your wifi, no cable to run.' },
    { t: 'Closing sensor', d: 'On every door. The return is detected on its own, with nothing for the guest to confirm.' },
  ],
  boutons: { ouvrir: 'Open all doors', rotation: 'Auto-rotate', masquer: 'Hide labels', reinit: 'Reset view' },
  legende: ['Available', 'Borrowed', 'Needs restocking', 'Maintenance'],
  aide: 'Drag to rotate · scroll to zoom · click a door to open it · hover (or tap) a label to read the detail. The colours are those of your dashboard: green available, blue borrowed, orange empty locker to restock.',
  js: {
    ouvrir: 'Open all doors',
    fermer: 'Close all doors',
    masquer: 'Hide labels',
    afficher: 'Show labels',
    scan1: 'Scan this QR code',
    scan2: 'with your phone',
    plaque: ['8-locker kiosk', 'S/N  SL-0000', '230 V ~ 50 Hz', '30 W on standby', 'Built-in 4G', 'IP54  ·  CE'],
    portes: ['Rackets', 'Beach', 'Football', 'Basketball', 'Volleyball', 'Frisbee', 'Mölkky', 'Boules'],
    etats: { idle: 'Available', active: 'Borrowed', refill: 'Restock' },
    etiquettes: [
      { t: 'Long-equipment lockers', d: 'Two 1 m doors for rackets, skipping ropes, cones and frisbees. IP54 electromechanical lock.' },
      { t: 'Ball lockers', d: 'Six 30×30×30 cm lockers: football, basketball, volleyball. One item per locker, nothing to sort on return.' },
      { t: '230 V power', d: 'A standard socket, about 30 W on standby. Built-in UPS: the kiosk rides through a power cut.' },
      { t: 'Built-in 4G', d: 'SIM card supplied. No connection to your network, no access to your wifi, no cable to run.' },
      { t: 'Kiosk QR code', d: 'Guests scan it with their own phone. No touchscreen to break, clean or replace.' },
      { t: 'Closing sensor', d: 'On every door. The return is detected on its own, with nothing for the guest to confirm.' },
    ],
    interrompu: '3D preview temporarily interrupted',
    interrompuAide: 'The browser closed the graphics context. Reload the page to restart the rendering.',
    recharger: 'Reload the page',
    moteur: 'The 3D engine could not be loaded.',
  },
}

export const viewer: Record<Lang, Viewer> = { fr, en }
