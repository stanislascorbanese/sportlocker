/** Textes de la page tarifs. Le français est la source ; l'anglais a le même type. */
import type { Lang } from './index'
import { REPERE_MARCHE } from '@/data/site'

const fr = {
  titre: 'Tarifs — saison pilote, achat, location',
  description:
    'Saison pilote 149 € HT/mois, achat 4 500 € HT + 790 €/saison, location 349 € HT/mois. Matériel, maintenance et remplacement compris partout.',
  ariane: 'Tarifs',
  hero: {
    tag: 'Tarifs',
    title: 'Le prix d’une borne de sport.',
    highlight: 'Trois formules, et les prix écrits.',
    desc: 'Vous saurez en trente secondes si c’est dans votre budget. Matériel sportif, maintenance et remplacement des pièces d’usure sont compris dans les trois cas.',
    primary: 'Demander un devis',
    secondary: 'Fiche technique',
  },
  vedette: 'Places limitées',
  devis: 'Demander un devis',
  repere: REPERE_MARCHE.texte as string,
  repereSource: REPERE_MARCHE.source as string,
  repereSuite:
    'Nos trois formules comprennent l’installation, la maintenance et le remplacement des pièces d’usure. Le détail est sur la page [installation et SAV](installation).',
  budget: {
    eyebrow: 'Votre budget',
    h2: 'Combien pour votre établissement ?',
    sub: 'Déplacez le curseur sur la taille de votre site. Le calcul vaut pour un camping comme pour un [hôtel ou une base de loisirs](pourQui) : c’est la même [borne](borne) et le même tarif.',
  },
  comparatif: {
    eyebrow: 'Comparatif',
    h2: 'Les trois formules, ligne à ligne',
    aria: 'Comparatif des trois formules, défile horizontalement',
    critere: 'Critère',
    colonnes: ['Saison pilote', 'Achat', 'Location'],
    lignes: [
      { critere: 'Investissement de départ', pilote: '0 €', achat: '4 500 € HT', location: '0 €' },
      { critere: 'Coût sur la saison', pilote: '894 € HT', achat: '790 € HT d’abonnement', location: '2 094 € HT' },
      { critere: 'Propriétaire de la borne', pilote: 'SportLocker', achat: 'Vous', location: 'SportLocker' },
      { critere: 'Matériel sportif fourni', pilote: 'Oui', achat: 'Oui', location: 'Oui' },
      { critere: 'Maintenance et pièces', pilote: 'Incluses', achat: 'Incluses dans l’abonnement', location: 'Incluses' },
      { critere: 'Engagement', pilote: 'Une saison', achat: 'Aucun', location: 'Une saison' },
      { critere: 'Dépose en fin de saison', pilote: 'Incluse', achat: 'Vous la gardez', location: 'Incluse' },
      { critere: 'Coût la 2ᵉ année', pilote: 'Vous basculez sur achat ou location', achat: '790 € HT', location: '2 094 € HT' },
    ],
    note: 'Prix hors taxes, hors frais de déplacement au-delà de la Vendée, de la Loire-Atlantique et de la Charente-Maritime. Une saison va d’avril à septembre.',
  },
  faq: {
    eyebrow: 'Questions',
    h2: 'Ce qu’on nous demande',
    items: [
      {
        q: 'Pourquoi affichez-vous vos prix alors que personne ne le fait ?',
        a: 'Parce que vous avez autre chose à faire que demander un devis pour savoir si c’est dans votre budget. Un prix écrit vous fait gagner un appel, et nous fait gagner les rendez-vous où nous n’avons rien à proposer.',
      },
      {
        q: 'À partir de quand faut-il décider ?',
        a: 'La borne s’installe avant l’ouverture d’avril, et la fabrication demande quatre à six semaines. Concrètement, une décision prise entre novembre et février tient le calendrier ; en mars, c’est tendu.',
      },
      {
        q: 'Que se passe-t-il si la saison n’est pas concluante ?',
        a: 'En saison pilote et en location, nous reprenons la borne à la fermeture et vous ne devez rien de plus. En achat, elle vous appartient. Vous pouvez arrêter l’abonnement : la borne continue de fonctionner pour le prêt, vous perdez seulement les mises à jour et la maintenance à distance.',
      },
      {
        q: 'Les prix sont-ils négociables sur plusieurs bornes ?',
        a: 'Oui, à partir de deux bornes sur le même site : l’installation se fait en une seule visite et le coût baisse. Dites-nous combien vous en envisagez, le devis en tiendra compte.',
      },
      {
        q: 'Et si je facture le prêt à mes clients ?',
        a: 'La recette est intégralement la vôtre. SportLocker ne prélève aucune commission et n’intervient jamais dans l’encaissement — la ligne part sur le compte séjour, réglée au départ, comme la laverie.',
      },
      {
        q: 'Y a-t-il des frais cachés ?',
        a: 'La carte SIM, l’hébergement, les mises à jour et le remplacement du matériel d’usure sont dans l’abonnement. Restent à votre charge l’électricité de la borne, environ 30 W. Et le remplacement de ce qu’un client casse ou ne rend pas — que vous lui facturez.',
      },
    ],
  },
  cta: {
    title: 'Un devis, sous 48 h.',
    sub: 'Dites-nous la taille de votre établissement et où sont vos terrains. On vous répond avec un prix ferme et un calendrier.',
    primary: 'Demander un devis',
    secondary: 'Fiche technique',
    fine: 'Devis sous 48 h ouvrées · Visite offerte en Vendée, Loire-Atlantique et Charente-Maritime',
  },
  simulateur: {
    emplacements: 'Nombre d’emplacements',
    emplacementsUnite: 'emplacements',
    borne: ['borne', 'bornes'],
    parSaison: 'la saison, rien à investir',
    achat: 'Achat',
    premiere: 'la 1ʳᵉ année, puis',
    location: 'Location',
    toutCompris: 'par saison, tout compris',
    pilote: 'Saison pilote',
    noteAvant: 'Environ une borne pour',
    noteApres:
      'emplacements. Le nombre exact se décide sur place. Ce qui compte n’est pas la taille du camping, mais la distance entre la borne et vos terrains.',
    locale: 'fr-FR',
  },
}

const en: typeof fr = {
  titre: 'Pricing — pilot season, purchase, rental',
  description:
    'Pilot season €149 excl. VAT/month, purchase €4,500 excl. VAT + €790/season, rental €349 excl. VAT/month. Equipment, maintenance and replacement included in every plan.',
  ariane: 'Pricing',
  hero: {
    tag: 'Pricing',
    title: 'The price of a sports kiosk.',
    highlight: 'Three plans, prices in writing.',
    desc: 'You will know within thirty seconds whether it fits your budget. Sports equipment, maintenance and replacement of worn parts are included in all three plans.',
    primary: 'Request a quote',
    secondary: 'Technical sheet',
  },
  vedette: 'Limited places',
  devis: 'Request a quote',
  repere:
    'A self-service sports equipment station is advertised at around €4,500 a year, all inclusive, by the established suppliers serving local authorities.',
  repereSource: 'Equip Sport, public price list 2025',
  repereSuite:
    'Our three plans include installation, maintenance and replacement of worn parts. The details are on the [installation and support](installation) page.',
  budget: {
    eyebrow: 'Your budget',
    h2: 'How much for your site?',
    sub: 'Move the slider to the size of your site. The calculation works for a campsite as well as for a [hotel or a leisure centre](pourQui): it is the same [kiosk](borne) and the same price.',
  },
  comparatif: {
    eyebrow: 'Comparison',
    h2: 'The three plans, line by line',
    aria: 'Comparison of the three plans, scrolls horizontally',
    critere: 'Criterion',
    colonnes: ['Pilot season', 'Purchase', 'Rental'],
    lignes: [
      { critere: 'Up-front investment', pilote: '€0', achat: '€4,500 excl. VAT', location: '€0' },
      { critere: 'Cost over the season', pilote: '€894 excl. VAT', achat: '€790 excl. VAT subscription', location: '€2,094 excl. VAT' },
      { critere: 'Kiosk owner', pilote: 'SportLocker', achat: 'You', location: 'SportLocker' },
      { critere: 'Sports equipment supplied', pilote: 'Yes', achat: 'Yes', location: 'Yes' },
      { critere: 'Maintenance and parts', pilote: 'Included', achat: 'Included in the subscription', location: 'Included' },
      { critere: 'Commitment', pilote: 'One season', achat: 'None', location: 'One season' },
      { critere: 'Removal at the end of the season', pilote: 'Included', achat: 'You keep it', location: 'Included' },
      { critere: 'Cost in year 2', pilote: 'You switch to purchase or rental', achat: '€790 excl. VAT', location: '€2,094 excl. VAT' },
    ],
    note: 'Prices exclude VAT and travel costs outside Vendée, Loire-Atlantique and Charente-Maritime. A season runs from April to September.',
  },
  faq: {
    eyebrow: 'Questions',
    h2: 'What we are asked',
    items: [
      {
        q: 'Why do you publish your prices when nobody else does?',
        a: 'Because you have better things to do than ask for a quote to find out whether it fits your budget. A written price saves you a call, and saves us the meetings where we have nothing to offer.',
      },
      {
        q: 'When do I need to decide?',
        a: 'The kiosk is installed before the April opening, and manufacturing takes four to six weeks. In practice, a decision made between November and February keeps to the schedule; in March, it is tight.',
      },
      {
        q: 'What happens if the season is not a success?',
        a: 'With the pilot season and with rental, we take the kiosk back at closing and you owe nothing more. With purchase, it belongs to you. You can stop the subscription: the kiosk keeps working for lending, you only lose updates and remote maintenance.',
      },
      {
        q: 'Are prices negotiable for several kiosks?',
        a: 'Yes, from two kiosks on the same site: installation is done in a single visit and the cost goes down. Tell us how many you are considering and the quote will take it into account.',
      },
      {
        q: 'What if I charge my guests for lending?',
        a: 'The revenue is entirely yours. SportLocker takes no commission and is never involved in collecting payment — the line goes onto the guest’s stay account, settled at departure, like the laundry room.',
      },
      {
        q: 'Are there any hidden costs?',
        a: 'The SIM card, hosting, updates and replacement of worn equipment are in the subscription. You pay for the kiosk’s electricity, about 30 W. And for replacing anything a guest breaks or does not return — which you charge to them.',
      },
    ],
  },
  cta: {
    title: 'A quote within 48 h.',
    sub: 'Tell us the size of your site and where your courts are. We reply with a firm price and a schedule.',
    primary: 'Request a quote',
    secondary: 'Technical sheet',
    fine: 'Quote within 48 working hours · Free site visit in Vendée, Loire-Atlantique and Charente-Maritime',
  },
  simulateur: {
    emplacements: 'Number of pitches',
    emplacementsUnite: 'pitches',
    borne: ['kiosk', 'kiosks'],
    parSaison: 'for the season, nothing to invest',
    achat: 'Purchase',
    premiere: 'in year 1, then',
    location: 'Rental',
    toutCompris: 'per season, all inclusive',
    pilote: 'Pilot season',
    noteAvant: 'About one kiosk for',
    noteApres:
      'pitches. The exact number is decided on site. What matters is not the size of the campsite but the distance between the kiosk and your courts.',
    locale: 'en-GB',
  },
}

export const tarifs: Record<Lang, typeof fr> = { fr, en }
