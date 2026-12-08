/** Textes de la page « pour qui ». Le français est la source. */
import type { Lang } from './index'

const fr = {
  titre: 'Campings, hôtels et bases de loisirs',
  description:
    'La borne s’installe partout où il y a une réception, un logiciel de réservation et une prise 230 V : campings, hôtels, villages vacances, bases de loisirs.',
  nomPage: 'Campings, hôtels et bases de loisirs',
  ariane: 'Pour qui',
  eyebrow: 'Pour qui',
  h1a: 'Campings, hôtels, bases de loisirs.',
  h1b: 'La borne ne sait pas où elle est posée.',
  intro:
    'Elle demande quatre choses, et aucune n’est propre au camping. Si vous les avez, elle fonctionne chez vous exactement comme ailleurs — au même [prix](tarifs), avec la même [borne de huit casiers](borne).',
  prerequisH2: 'Les quatre prérequis.',
  prerequis: [
    { titre: 'Une réception', detail: 'Ou au moins quelqu’un qui enregistre les arrivées. C’est de là que vient la référence du séjour, et c’est la seule chose que la borne demande à votre organisation.' },
    { titre: 'Un logiciel de réservation', detail: 'N’importe lequel, du moment qu’il sait sortir un export CSV — ils le savent tous. Rien à développer, rien à connecter : nous ne touchons pas à votre PMS.' },
    { titre: 'Une référence par client', detail: 'Numéro d’emplacement, de chambre ou de dossier. Peu importe la forme : c’est ce que le client saisit sur son téléphone pour ouvrir un casier.' },
    { titre: 'Une prise 230 V', detail: 'À moins de vingt mètres du point de pose, sur un sol plat. Pas de dalle à couler, pas de tranchée, pas de raccordement à votre réseau informatique.' },
  ],
  prerequisNote:
    'Si les quatre sont réunis, la borne fonctionne chez vous. Si l’un manque, dites-le nous avant le devis. C’est le genre de détail qui se règle en dix minutes au téléphone, et qui coûte une demi-journée le jour de la pose.',
  meme: {
    eyebrow: 'Le même objet',
    h2: 'Une seule borne, un seul tarif.',
    sub: 'Il n’y a pas de version hôtel ni de version base de loisirs. C’est la même borne de huit casiers, la même [grille de prix](tarifs), les mêmes délais d’[intervention](installation). Ce qui change d’un établissement à l’autre, c’est la dotation — et elle se décide avec vous.',
    suite:
      'L’encombrement, l’alimentation et les prérequis de pose sont détaillés sur la [fiche technique](borne), et le parcours du client dans [comment ça marche](comment).',
  },
  publics: {
    eyebrow: 'Les publics',
    h2: 'Ce que chacun vient chercher.',
    priorite: 'Notre priorité',
    voirOffre: 'Voir l’offre →',
    enSavoir: 'En savoir plus →',
    langueSegment: '',
    segments: {
      camping: { label: 'Campings', argument: 'Deux critères de la grille Atout France, sans embaucher personne.' },
      hotel: { label: 'Hôtels et résidences', argument: 'Un service de plus à la réception, sans une minute de réception en plus.' },
      village: { label: 'Villages vacances', argument: 'De quoi occuper les familles quand l’animateur est ailleurs.' },
      loisirs: { label: 'Bases de loisirs', argument: 'Une activité de plus sur le site, sans personnel dédié.' },
    },
  },
  communes: {
    eyebrow: 'Et les communes ?',
    h2: 'Pas aujourd’hui, et on préfère le dire.',
    texte:
      'Sur l’espace public, un opérateur installé propose déjà le même service gratuitement. Et la commande publique impose un circuit que nous ne savons pas encore tenir : régie de recettes, autorisation d’occupation du domaine public. Nous préférons ne pas vous vendre quelque chose que nous ne saurions pas livrer proprement. Si vous êtes une collectivité et que le sujet vous intéresse quand même, écrivez-nous : nous vous dirons franchement où nous en sommes.',
  },
}

const en: typeof fr = {
  titre: 'Campsites, hotels and leisure centres',
  description:
    'The kiosk can be installed wherever there is a reception, a booking system and a 230 V socket: campsites, hotels, holiday villages, leisure centres.',
  nomPage: 'Campsites, hotels and leisure centres',
  ariane: 'Who it’s for',
  eyebrow: 'Who it’s for',
  h1a: 'Campsites, hotels, leisure centres.',
  h1b: 'The kiosk doesn’t know where it is installed.',
  intro:
    'It needs four things, and none of them is specific to campsites. If you have them, it works for you exactly as it does elsewhere — at the same [price](tarifs), with the same [eight-locker kiosk](borne).',
  prerequisH2: 'The four requirements.',
  prerequis: [
    { titre: 'A reception', detail: 'Or at least someone who registers arrivals. That is where the stay reference comes from, and it is the only thing the kiosk asks of your organisation.' },
    { titre: 'A booking system', detail: 'Any one, as long as it can produce a CSV export — they all can. Nothing to develop, nothing to connect: we do not touch your PMS.' },
    { titre: 'A reference per guest', detail: 'Pitch, room or booking number. The form does not matter: it is what the guest types on their phone to open a locker.' },
    { titre: 'A 230 V socket', detail: 'Within twenty metres of the installation point, on a flat surface. No slab to pour, no trench, no connection to your IT network.' },
  ],
  prerequisNote:
    'If all four are in place, the kiosk works for you. If one is missing, tell us before the quote. It is the kind of detail that is settled in ten minutes on the phone, and costs half a day on installation day.',
  meme: {
    eyebrow: 'The same object',
    h2: 'One kiosk, one price.',
    sub: 'There is no hotel version or leisure-centre version. It is the same eight-locker kiosk, the same [price list](tarifs), the same [response](installation) times. What changes from one site to another is the equipment selection — and it is decided with you.',
    suite:
      'Dimensions, power supply and installation requirements are detailed on the [technical sheet](borne), and the guest journey in [how it works](comment).',
  },
  publics: {
    eyebrow: 'Who benefits',
    h2: 'What each one is looking for.',
    priorite: 'Our priority',
    voirOffre: 'See the offer →',
    enSavoir: 'Learn more →',
    langueSegment: ' (in French)',
    segments: {
      camping: { label: 'Campsites', argument: 'Two criteria of the Atout France rating grid, without hiring anyone.' },
      hotel: { label: 'Hotels and residences', argument: 'One more service at reception, without one more minute of reception time.' },
      village: { label: 'Holiday villages', argument: 'Something to keep families busy when the activity leader is elsewhere.' },
      loisirs: { label: 'Leisure centres', argument: 'One more activity on site, with no dedicated staff.' },
    },
  },
  communes: {
    eyebrow: 'What about local authorities?',
    h2: 'Not today, and we would rather say so.',
    texte:
      'On public space, an established operator already offers the same service for free. And public procurement requires a process we cannot yet follow: a revenue collection account, an authorisation to occupy public land. We would rather not sell you something we could not deliver properly. If you are a local authority and the subject interests you anyway, write to us: we will tell you frankly where we stand.',
  },
}

export const pourQui: Record<Lang, typeof fr> = { fr, en }
