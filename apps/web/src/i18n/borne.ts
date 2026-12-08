/** Textes de la fiche technique de la borne. Le français est la source. */
import type { Lang } from './index'

const fr = {
  titre: 'La borne — fiche technique et prérequis',
  description:
    'Encombrement, alimentation, connexion, fixation, contenu : tout ce qu’il faut vérifier avant l’installation. Une prise 230 V et un sol plat suffisent.',
  ariane: 'La borne',
  hero: {
    tag: 'Fiche technique',
    title: 'Une borne de huit casiers.',
    highlight: 'Est-ce que ça rentre chez vous ?',
    desc: 'Une prise 230 V, une surface plane, de préférence à l’abri. Pas de génie civil, pas de dalle à couler, aucun raccordement à votre réseau informatique.',
    primary: 'Demander une visite',
    secondary: 'Voir les tarifs',
  },
  specs: {
    eyebrow: 'Spécifications',
    h2: 'La borne en dix lignes',
    caveatTitre: 'Où en est le produit.',
    caveat:
      'Le prototype est en cours d’assemblage pour des essais en octobre 2026, en vue d’installations au printemps 2027. Les cotes ci-dessus seront figées à l’issue de ces essais. Nous préférons vous l’écrire ici plutôt que vous le découvrir le jour de la pose. Les [trois formules et leurs prix](tarifs) de la saison 2027 sont déjà arrêtés, eux.',
  },
  dotation: {
    eyebrow: 'La dotation',
    h2: 'Douze articles, choisis avec vous',
    sub: 'Le contenu s’ajuste à votre clientèle après la première saison : les chiffres du tableau de bord disent ce qui sort et ce qui dort. Le tableau de bord et le parcours du vacancier sont détaillés dans [comment ça marche](comment).',
  },
  dimensionnement: {
    eyebrow: 'Dimensionnement',
    h2a: 'Une borne couvre',
    h2b: 'environ 120 emplacements.',
    borne: ['borne', 'bornes'],
    lignes: [
      { taille: 'Jusqu’à 150 emplacements', lieu: 'À côté du terrain multisports ou de la piscine.' },
      { taille: '150 à 300 emplacements', lieu: 'Une près du terrain, une près de l’espace aquatique.' },
      { taille: 'Plus de 300 emplacements', lieu: 'Une par pôle d’animation, pour éviter les allers-retours.' },
    ],
    note: 'Ordre de grandeur pour situer. La bonne question n’est pas le nombre d’emplacements, c’est la distance entre la borne et vos terrains. Au-delà de deux ou trois minutes de marche, les gens n’y vont plus.',
  },
  cta: {
    title: 'Un doute sur l’emplacement ?',
    sub: 'C’est exactement ce qu’on regarde pendant la visite. Trente minutes, et vous savez où elle irait et ce qu’il faut prévoir.',
    primary: 'Demander une visite',
    secondary: 'Installation & SAV',
    fine: 'Devis sous 48 h · Visite offerte en Vendée, Loire-Atlantique et Charente-Maritime',
  },
}

const en: typeof fr = {
  titre: 'The kiosk — technical sheet and requirements',
  description:
    'Footprint, power, connection, fixing, contents: everything to check before installation. A 230 V socket and a flat floor are enough.',
  ariane: 'The kiosk',
  hero: {
    tag: 'Technical sheet',
    title: 'An eight-locker kiosk.',
    highlight: 'Will it fit at your site?',
    desc: 'A 230 V socket, a flat surface, preferably sheltered. No civil works, no slab to pour, no connection to your IT network.',
    primary: 'Request a visit',
    secondary: 'See pricing',
  },
  specs: {
    eyebrow: 'Specifications',
    h2: 'The kiosk in ten lines',
    caveatTitre: 'Where the product stands.',
    caveat:
      'The prototype is being assembled for trials in October 2026, ahead of installations in spring 2027. The dimensions above will be fixed after those trials. We would rather write that here than have you discover it on installation day. The [three plans and their prices](tarifs) for the 2027 season, on the other hand, are already set.',
  },
  dotation: {
    eyebrow: 'The equipment',
    h2: 'Twelve items, chosen with you',
    sub: 'The selection is adjusted to your guests after the first season: the dashboard figures show what moves and what sits idle. The dashboard and the guest journey are detailed in [how it works](comment).',
  },
  dimensionnement: {
    eyebrow: 'Sizing',
    h2a: 'One kiosk covers',
    h2b: 'about 120 pitches.',
    borne: ['kiosk', 'kiosks'],
    lignes: [
      { taille: 'Up to 150 pitches', lieu: 'Next to the multisport court or the swimming pool.' },
      { taille: '150 to 300 pitches', lieu: 'One near the court, one near the water area.' },
      { taille: 'More than 300 pitches', lieu: 'One per activity area, to avoid walking back and forth.' },
    ],
    note: 'A rough guide. The right question is not the number of pitches but the distance between the kiosk and your courts. Beyond two or three minutes’ walk, people stop going.',
  },
  cta: {
    title: 'Unsure about the location?',
    sub: 'That is exactly what we look at during the visit. Thirty minutes, and you know where it would go and what to plan for.',
    primary: 'Request a visit',
    secondary: 'Installation & support',
    fine: 'Quote within 48 h · Free visit in Vendée, Loire-Atlantique and Charente-Maritime',
  },
}

export const borne: Record<Lang, typeof fr> = { fr, en }
