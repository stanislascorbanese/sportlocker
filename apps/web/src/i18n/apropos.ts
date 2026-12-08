/** Textes de la page à propos. Le français est la source. */
import type { Lang } from './index'

const fr = {
  titre: 'À propos',
  description:
    'Qui est derrière SportLocker, pourquoi le choix des campings de la côte atlantique, et où en est vraiment le produit : borne, logiciel, premiers pilotes.',
  jsonDescription: 'Qui est derrière SportLocker, pourquoi les campings, et où en est le produit.',
  ariane: 'À propos',
  nomPage: (nom: string) => `À propos — ${nom}`,
  hero: {
    tag: 'À propos',
    title: 'Une borne de prêt de matériel de sport.',
    highlight: 'Une armoire à ballons qui se gère toute seule.',
    desc: 'SportLocker est né en Vendée, premier département français pour la capacité de camping. L’idée est simple, et elle vient du terrain : presque tous les lieux de séjour prêtent du matériel, presque aucun ne sait combien il en perd.',
    primary: 'En parler 15 minutes',
    secondary: 'Voir la borne',
  },
  reperes: [
    { value: '8', label: 'Casiers par borne' },
    { value: '24 h', label: 'Service disponible, nuit comprise' },
    { value: '< 1 h', label: 'De route pour la plupart des sites vendéens' },
    { value: '2027', label: 'Premières installations, saison de printemps' },
  ],
  qui: {
    eyebrow: 'Qui',
    h2: 'Une personne, pas un service commercial',
    p1: 'Je m’appelle Stanislas Corbanese. Je suis élève ingénieur généraliste à l’Icam Vendée, en apprentissage dans l’industrie, et je construis SportLocker en parallèle depuis 2026 : la mécanique, l’électronique, le logiciel embarqué, l’application et le site que vous lisez. Le produit s’adresse d’abord aux campings, et aussi aux [hôtels, villages vacances et bases de loisirs](pourQui).',
    p2: 'Concrètement, la personne qui vous répondra au téléphone est celle qui a dessiné la [borne](borne) et qui viendra la poser. C’est une limite — je ne peux pas être partout — et c’est aussi ce qui fait qu’un problème remonte en une conversation au lieu de trois tickets.',
  },
  pourquoi: {
    eyebrow: 'Pourquoi les campings',
    h2: 'Parce que c’est là que le problème existe vraiment',
    ps: [
      'Le projet visait d’abord les communes. Deux acteurs financés y sont déjà installés, avec une offre gratuite pour l’usager : il n’y avait pas de place, et surtout pas de modèle qui tienne. Nous l’avons écrit noir sur blanc plutôt que de continuer.',
      'En camping, le sujet est différent et il est concret : le prêt de matériel est un critère de classement, il mobilise l’accueil aux heures où il est déjà débordé, et il s’arrête précisément quand les gens veulent jouer. C’est un problème d’exploitation, pas une idée de service.',
      'La Vendée compte plus de 330 campings et 52 000 emplacements, la Charente-Maritime presque autant. Nous sommes au milieu du plus gros marché de France pour ce produit, et à moins d’une heure de route de la plupart des sites.',
    ],
  },
  etat: {
    eyebrow: 'Où on en est',
    h2: 'Aucun camping équipé, et nous le disons',
    ps: [
      'Le logiciel est écrit et déployé : l’application du vacancier, le tableau de bord, l’électronique embarquée. Le prototype matériel est en cours d’assemblage pour des essais en octobre 2026, en vue d’installations au printemps 2027.',
      'Nous cherchons trois campings pilotes pour cette première saison, à conditions préférentielles, en échange de retours d’usage honnêtes. Vous l’apprendrez de toute façon au premier rendez-vous : autant que vous le sachiez avant.',
    ],
    caveatTitre: 'Et si SportLocker s’arrête ?',
    caveat:
      'C’est une question légitime face à une jeune entreprise, et elle a une réponse concrète. La borne n’a pas besoin de nos serveurs pour ouvrir un casier : le code est vérifié localement. Les serrures, les capteurs et l’électronique sont des composants du commerce, pas des pièces propriétaires. Un camping équipé garde une armoire qui fonctionne, et un électricien peut la dépanner.',
  },
  cta: {
    title: 'Le mieux, c’est encore d’en parler.',
    sub: 'Quinze minutes au téléphone, ou trente sur votre site. Même si vous n’achetez rien, votre façon de faire nous intéresse.',
    primary: 'En parler',
    secondary: 'Voir les tarifs',
    fine: 'Devis sous 48 h ouvrées · Visite offerte en Vendée, Loire-Atlantique et Charente-Maritime',
  },
}

const en: typeof fr = {
  titre: 'About',
  description:
    'Who is behind SportLocker, why we chose campsites on the Atlantic coast, and where the product really stands: kiosk, software, first pilots.',
  jsonDescription: 'Who is behind SportLocker, why campsites, and where the product stands.',
  ariane: 'About',
  nomPage: (nom: string) => `About — ${nom}`,
  hero: {
    tag: 'About',
    title: 'A sports equipment lending kiosk.',
    highlight: 'A ball cabinet that runs itself.',
    desc: 'SportLocker was born in Vendée, France’s leading département for campsite capacity. The idea is simple, and it comes from the field: almost every holiday site lends equipment, and almost none knows how much it loses.',
    primary: 'Talk for 15 minutes',
    secondary: 'See the kiosk',
  },
  reperes: [
    { value: '8', label: 'Lockers per kiosk' },
    { value: '24 h', label: 'Service available, night included' },
    { value: '< 1 h', label: 'Drive to most Vendée sites' },
    { value: '2027', label: 'First installations, spring season' },
  ],
  qui: {
    eyebrow: 'Who',
    h2: 'A person, not a sales department',
    p1: 'My name is Stanislas Corbanese. I am a general engineering student at Icam Vendée, on a work-study placement in industry, and I have been building SportLocker alongside it since 2026: the mechanics, the electronics, the embedded software, the app and the website you are reading. The product is aimed first at campsites, and also at [hotels, holiday villages and leisure centres](pourQui).',
    p2: 'In practice, the person who answers the phone is the one who designed the [kiosk](borne) and who will come to install it. That is a limit — I cannot be everywhere — and it is also why a problem gets solved in one conversation instead of three tickets.',
  },
  pourquoi: {
    eyebrow: 'Why campsites',
    h2: 'Because that is where the problem really exists',
    ps: [
      'The project first targeted local authorities. Two well-funded players are already installed there, with a free offer for users: there was no room, and above all no model that held up. We wrote that down in black and white rather than carry on.',
      'In campsites, the subject is different and it is concrete: lending equipment is a rating criterion, it ties up reception at the hours when it is already overwhelmed, and it stops precisely when people want to play. It is an operating problem, not a service idea.',
      'Vendée has more than 330 campsites and 52,000 pitches, and Charente-Maritime almost as many. We are in the middle of France’s biggest market for this product, and less than an hour’s drive from most sites.',
    ],
  },
  etat: {
    eyebrow: 'Where we stand',
    h2: 'No campsite equipped yet, and we say so',
    ps: [
      'The software is written and deployed: the guest app, the dashboard, the embedded electronics. The hardware prototype is being assembled for trials in October 2026, ahead of installations in spring 2027.',
      'We are looking for three pilot campsites for this first season, on preferential terms, in exchange for honest feedback on use. You would find this out at the first meeting anyway: better that you know beforehand.',
    ],
    caveatTitre: 'What if SportLocker stops?',
    caveat:
      'It is a legitimate question to ask of a young company, and it has a concrete answer. The kiosk does not need our servers to open a locker: the code is verified locally. The locks, sensors and electronics are off-the-shelf components, not proprietary parts. An equipped campsite keeps a cabinet that works, and an electrician can repair it.',
  },
  cta: {
    title: 'Best of all, let’s talk.',
    sub: 'Fifteen minutes on the phone, or thirty on your site. Even if you buy nothing, the way you do things interests us.',
    primary: 'Talk to us',
    secondary: 'See pricing',
    fine: 'Quote within 48 working hours · Free visit in Vendée, Loire-Atlantique and Charente-Maritime',
  },
}

export const aPropos: Record<Lang, typeof fr> = { fr, en }
