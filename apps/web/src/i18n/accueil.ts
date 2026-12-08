/** Textes de l'accueil. Le français est la source ; l'anglais a le même type. */
import type { Lang } from './index'

const fr = {
  titre: 'Matériel de sport de camping, libre-service',
  description:
    'Une borne de 8 casiers connectés dans votre camping. Vos clients empruntent ballon ou raquette 24 h/24 avec leur numéro de séjour. Dès 149 € HT/mois.',
  hero: {
    h1: 'Le matériel de sport de votre camping, en libre-service.',
    sub: 'Une borne de huit casiers, posée près du terrain multisports. Vos clients prennent un ballon ou une raquette avec leur numéro de séjour, à toute heure, sans passer par l’accueil. Vous savez ce qui sort et ce qui ne revient pas.',
    devis: 'Demander un devis',
    voir: 'Voir la borne',
    faits: [
      { gras: '8 casiers', suite: ' par borne' },
      { gras: '24 h sur 24', suite: ', sans l’accueil' },
      { gras: '10 minutes', suite: ' pour former un saisonnier' },
    ],
  },
  borne: {
    h2: 'La borne, de près.',
    lead: 'Huit casiers, un code à scanner, une prise 230 V. Tournez-la, ouvrez les portes, touchez une étiquette pour lire le détail.',
    lien: 'La fiche de la borne',
  },
  comment: {
    h2: 'Essayez : de la borne au terrain, sans compte.',
    lead: 'Scannez, identifiez-vous, prenez un ballon, rendez-le : voilà ce que vit votre client, un seul écran à la fois, une seule action possible. Il n’y a rien à lui expliquer.',
    noteAvant:
      'Côté accueil, deux écrans : le matin, les casiers à regarnir ; ensuite, ce qui n’est pas rentré, avec le nom du client et son emplacement.',
    lien: 'Le détail, pas à pas',
    noteApres: 'Écrans de la version de démonstration, noms et parc fictifs.',
  },
  tarifs: {
    h2: 'Les prix sont écrits.',
    lead: 'Vous saurez en trente secondes si c’est dans votre budget. C’est le minimum qu’on vous doit avant de vous demander un rendez-vous.',
    badge: 'Places limitées',
    lienDetail: 'Le détail de chaque formule',
    lienInstall: 'Installation, assistance, ce qui reste à votre charge',
  },
  contact: {
    h2: 'Racontez-nous votre camping.',
    lead: 'Nous cherchons trois campings pilotes pour la saison 2027, en Vendée et en Loire-Atlantique. Devis sous 48 h, visite offerte en Vendée, Loire-Atlantique et Charente-Maritime.',
    avant: 'Vous n’êtes pas un camping ? La borne s’installe aussi en',
    hotel: 'hôtel ou résidence',
    sep1: ', en',
    village: 'village vacances',
    sep2: 'et sur une',
    loisirs: 'base de loisirs',
    fin: '.',
  },
}

export type Accueil = typeof fr

const en: Accueil = {
  titre: 'Sports equipment for campsites, self-service',
  description:
    'A kiosk with 8 connected lockers at your campsite. Guests borrow a ball or racket 24/7 with their stay number. From €149 excl. VAT/month.',
  hero: {
    h1: 'Your campsite’s sports equipment, in self-service.',
    sub: 'A kiosk with eight lockers, set down next to the multi-sport court. Your guests take a ball or a racket with their stay number, at any hour, without going through reception. You know what goes out and what doesn’t come back.',
    devis: 'Request a quote',
    voir: 'See the kiosk',
    faits: [
      { gras: '8 lockers', suite: ' per kiosk' },
      { gras: '24/7', suite: ', no reception needed' },
      { gras: '10 minutes', suite: ' to train a seasonal worker' },
    ],
  },
  borne: {
    h2: 'The kiosk, up close.',
    lead: 'Eight lockers, a code to scan, a 230 V socket. Rotate it, open the doors, tap a label to read the detail.',
    lien: 'The kiosk datasheet',
  },
  comment: {
    h2: 'Try it: from the kiosk to the court, no account.',
    lead: 'Scan, identify yourself, take a ball, bring it back: this is what your guest goes through, one screen at a time, one possible action. There is nothing to explain to them.',
    noteAvant:
      'At reception, two screens: in the morning, the lockers to restock; then what has not come back, with the guest’s name and pitch.',
    lien: 'The details, step by step',
    noteApres: 'Screens from the demonstration version, fictional names and fleet.',
  },
  tarifs: {
    h2: 'The prices are written down.',
    lead: 'You will know in thirty seconds whether it fits your budget. It is the least we owe you before asking for a meeting.',
    badge: 'Limited places',
    lienDetail: 'The detail of each plan',
    lienInstall: 'Installation, support, what stays your responsibility',
  },
  contact: {
    h2: 'Tell us about your campsite.',
    lead: 'We are looking for three pilot campsites for the 2027 season, in Vendée and Loire-Atlantique. Quote within 48 h, free visit in Vendée, Loire-Atlantique and Charente-Maritime.',
    avant: 'Not a campsite? The kiosk also fits',
    hotel: 'hotels and residences',
    sep1: ',',
    village: 'holiday villages',
    sep2: 'and',
    loisirs: 'leisure parks',
    fin: ' (pages in French).',
  },
}

export const accueil: Record<Lang, Accueil> = { fr, en }
