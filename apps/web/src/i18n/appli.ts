/**
 * Textes de la section « L'application » de l'accueil
 * (src/components/Application.astro). Le français est la source ; l'anglais a
 * le même type. Tous les écrans montrés sont des écrans de démonstration, avec
 * des données fictives : rien ici ne vient d'un vrai camping.
 */
import type { Lang } from './index'

const fr = {
  h2: 'L’application, côté client et côté accueil.',
  lead: 'Rien à installer pour le client : la page s’ouvre depuis le code de la borne, avec le numéro de séjour et le nom de famille. De votre côté, vous suivez le parc depuis le tableau de bord.',
  client: {
    titre: 'Ce que voit votre client',
    points: [
      { gras: 'Aucun compte, aucune carte bancaire.', suite: ' Le numéro de séjour et le nom suffisent.' },
      { gras: 'Trouver une borne :', suite: ' la recherche par nom, lieu ou code de la borne, ou le QR code collé dessus.' },
      { gras: 'Quatre langues :', suite: ' français, anglais, néerlandais, allemand.' },
      { gras: 'Le plan du camping :', suite: ' où sont les bornes, combien de casiers sont libres.' },
      { gras: 'Son emprunt :', suite: ' depuis quand, quel casier, où le rendre. Un rappel s’affiche dans la page si l’article reste dehors trop longtemps.' },
    ],
  },
  camping: {
    titre: 'Ce que voit votre accueil',
    points: [
      { gras: 'La liste de réassort :', suite: ' les casiers à regarnir, borne par borne.' },
      { gras: 'La liste des non-rendus :', suite: ' l’article, le séjour, le nom, l’emplacement.' },
      { gras: 'Le suivi du parc :', suite: ' état de chaque borne, porte restée ouverte, borne hors ligne, stock bas.' },
    ],
  },
  galerie: {
    mention: 'Captures de la version de démonstration de l’appli, données fictives.',
    ecrans: {
      accueil: { legende: 'Il trouve une borne', alt: 'Capture de l’appli, thème sombre : l’écran Trouver une borne, avec le champ de recherche par nom, lieu ou code, la liste de toutes les bornes avec le nombre d’articles disponibles et la carte d’installation sur l’écran d’accueil.' },
      ouverture: { legende: 'La page s’ouvre depuis le code', alt: 'Capture de l’appli, thème sombre : la page d’identification qui s’ouvre après le scan du code, avec les champs numéro de séjour et nom de famille.' },
      identification: { legende: 'Séjour et nom, rien d’autre', alt: 'Capture de l’appli, thème sombre : le numéro de séjour 214 et le nom Martin saisis, avec le bouton Continuer.' },
      choix: { legende: 'Il voit ce qu’il reste', alt: 'Capture de l’appli, thème sombre : la liste des articles disponibles, ballons et raquettes, avec le nombre d’exemplaires et un article déjà sorti grisé.' },
      ouvert: { legende: 'Le casier s’ouvre', alt: 'Capture de l’appli, thème sombre : le casier 4 est ouvert, avec le ballon de football à prendre.' },
      emprunt: { legende: 'Son emprunt, avec le rappel', alt: 'Capture de l’appli, thème sombre : le suivi de l’emprunt avec le casier de prise, le casier libre pour le rendre et un rappel de retour au bout de trois heures.' },
      retour: { legende: 'Il rend', alt: 'Capture de l’appli, thème sombre : le casier 7 est ouvert pour déposer le ballon, avec le bouton Terminé.' },
      plan: { legende: 'Le plan du camping', alt: 'Capture de l’appli, thème sombre : le plan d’un camping fictif avec ses bornes, le détail des casiers libres de la borne choisie et le journal en direct.' },
    },
  },
}

export type Appli = typeof fr

const en: Appli = {
  h2: 'The app, for your guests and for your reception.',
  lead: 'Nothing to install for the guest: the page opens from the kiosk’s code, with the stay number and family name. On your side, you follow the fleet from the dashboard.',
  client: {
    titre: 'What your guest sees',
    points: [
      { gras: 'No account, no bank card.', suite: ' The stay number and name are enough.' },
      { gras: 'Find a kiosk:', suite: ' search by name, place or kiosk code, or scan the QR code stuck on it.' },
      { gras: 'Four languages:', suite: ' French, English, Dutch, German.' },
      { gras: 'The campsite map:', suite: ' where the kiosks are, how many lockers are free.' },
      { gras: 'Their loan:', suite: ' since when, which locker, where to return it. A reminder shows in the page if the item stays out too long.' },
    ],
  },
  camping: {
    titre: 'What your reception sees',
    points: [
      { gras: 'The restocking list:', suite: ' the lockers to refill, kiosk by kiosk.' },
      { gras: 'The not-returned list:', suite: ' the item, the stay, the name, the pitch.' },
      { gras: 'Fleet tracking:', suite: ' the state of each kiosk, a door left open, a kiosk offline, low stock.' },
    ],
  },
  galerie: {
    mention: 'Screenshots of the app’s demonstration version, made-up data.',
    ecrans: {
      accueil: { legende: 'They find a kiosk', alt: 'App screenshot, dark theme: the Find a station screen, with the search field by name, place or code, the list of all stations with how many items are available and the add-to-home-screen card.' },
      ouverture: { legende: 'The page opens from the code', alt: 'App screenshot, dark theme: the identification page that opens after scanning the code, with the booking number and surname fields.' },
      identification: { legende: 'Stay number and name, nothing else', alt: 'App screenshot, dark theme: booking number 214 and surname Martin filled in, with the Continue button.' },
      choix: { legende: 'They see what is left', alt: 'App screenshot, dark theme: the list of available items, balls and rackets, with how many are left and one item already out, greyed.' },
      ouvert: { legende: 'The locker opens', alt: 'App screenshot, dark theme: locker 4 is open, with the football to take.' },
      emprunt: { legende: 'Their loan, with the reminder', alt: 'App screenshot, dark theme: loan tracking with the pick-up locker, the free locker to return it and a return reminder after three hours.' },
      retour: { legende: 'They return it', alt: 'App screenshot, dark theme: locker 7 is open to put the ball back, with the Done button.' },
      plan: { legende: 'The campsite map', alt: 'App screenshot, dark theme: the map of a fictional campsite with its kiosks, the free lockers of the chosen kiosk and the live log.' },
    },
  },
}

export const appli: Record<Lang, Appli> = { fr, en }
