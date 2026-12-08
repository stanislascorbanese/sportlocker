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
  ecrans: {
    plan: {
      legende: 'Le plan du camping',
      titre: 'Camping Les Dunes',
      aide: 'Touchez une borne pour voir ses casiers.',
      bornes: [
        { n: '1', nom: 'Terrain multisports', etat: '3 casiers libres' },
        { n: '2', nom: 'Piscine', etat: '5 casiers libres' },
      ],
    },
    emprunt: {
      legende: 'Son emprunt',
      titre: 'Votre emprunt',
      objet: 'Ballon de football',
      detail: 'Casier 4 · pris à 10:00',
      sejour: 'Séjour 214',
      rappel: 'Pensez à rendre votre article.',
      rendre: 'Je le rends',
    },
    reassort: {
      legende: 'La liste de réassort',
      titre: 'À regarnir',
      lignes: [
        { borne: 'Terrain multisports', detail: 'casiers 3 et 7' },
        { borne: 'Piscine', detail: 'casier 2' },
      ],
    },
    nonRendus: {
      legende: 'La liste des non-rendus',
      titre: 'Non rendus',
      lignes: [
        { objet: 'Raquette de plage', detail: 'séjour 305 · Lefèvre · emplacement 58' },
      ],
    },
  },
  fictif: 'Écrans de démonstration, noms et chiffres fictifs. Le plan et le suivi du parc sont montrés avec des données inventées.',
  aria: {
    plan: 'Écran de démonstration : plan d’un camping fictif avec deux bornes et leurs casiers libres.',
    emprunt: 'Écran de démonstration : le suivi d’un emprunt, avec un rappel de retour.',
    reassort: 'Écran de démonstration : la liste des casiers à regarnir.',
    nonRendus: 'Écran de démonstration : la liste des articles non rendus.',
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
  ecrans: {
    plan: {
      legende: 'The campsite map',
      titre: 'Camping Les Dunes',
      aide: 'Tap a kiosk to see its lockers.',
      bornes: [
        { n: '1', nom: 'Multi-sport court', etat: '3 free lockers' },
        { n: '2', nom: 'Swimming pool', etat: '5 free lockers' },
      ],
    },
    emprunt: {
      legende: 'Their loan',
      titre: 'Your loan',
      objet: 'Football',
      detail: 'Locker 4 · taken at 10:00',
      sejour: 'Stay 214',
      rappel: 'Remember to return your item.',
      rendre: 'I’m returning it',
    },
    reassort: {
      legende: 'The restocking list',
      titre: 'To restock',
      lignes: [
        { borne: 'Multi-sport court', detail: 'lockers 3 and 7' },
        { borne: 'Swimming pool', detail: 'locker 2' },
      ],
    },
    nonRendus: {
      legende: 'The not-returned list',
      titre: 'Not returned',
      lignes: [
        { objet: 'Beach racket', detail: 'stay 305 · Lefèvre · pitch 58' },
      ],
    },
  },
  fictif: 'Demonstration screens, made-up names and figures. The map and the fleet tracking are shown with invented data.',
  aria: {
    plan: 'Demonstration screen: the map of a fictional campsite with two kiosks and their free lockers.',
    emprunt: 'Demonstration screen: tracking a loan, with a return reminder.',
    reassort: 'Demonstration screen: the list of lockers to restock.',
    nonRendus: 'Demonstration screen: the list of items not returned.',
  },
}

export const appli: Record<Lang, Appli> = { fr, en }
