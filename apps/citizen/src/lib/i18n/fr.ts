import type { Copy } from './types'

/**
 * Le français, qui sert de référence aux trois autres.
 *
 * Registre : le vouvoiement, des phrases courtes, aucun terme métier. On ne dit
 * ni « borne » sans contexte, ni « emprunt » là où « article » suffit. Le
 * lecteur type est debout, dehors, pressé, et n'a jamais vu le produit.
 */
export const fr: Copy = {
  langPicker: 'Choisir la langue',
  themeToLight: 'Passer en thème clair',
  themeToDark: 'Passer en thème sombre',

  home: {
    title: 'Trouver une borne',
    hint: 'Cherchez par nom, par lieu ou par le code imprimé sous le QR, en haut de la borne.',
    hasLoan: 'Vous avez un article emprunté.',
    hasLoanLink: 'Le rendre',
  },

  recherche: {
    label: 'Nom, lieu ou code de la borne',
    placeholder: 'Ex. : St-Jean, Places Dorées, SL-001',
    plusProches: 'Les plus proches de vous',
    toutes: 'Toutes les bornes',
    localisation: 'Recherche de votre position…',
    aucune: (requete) => `Aucune borne ne correspond à « ${requete} ».`,
    ouvrirCode: (code) => `Ouvrir la borne dont le code est ${code}`,
    sansPosition: 'emplacement inconnu',
  },

  kiosk: {
    connecting: 'Connexion à la borne…',
    deadTitle: 'Borne injoignable',
    deadFallback: "Cette borne n'a pas répondu.",
    retry: 'Réessayer',
    opening: 'Ouverture du casier…',
  },

  identify: {
    title: 'Bonjour ! Vous séjournez ici ?',
    hint: 'Votre numéro de séjour et votre nom suffisent. Aucun compte, aucune carte bancaire.',
    stayRefLabel: 'Numéro de séjour',
    stayRefHelp: 'Emplacement, chambre ou numéro de réservation — il figure sur votre contrat.',
    lastNameLabel: 'Nom de famille',
    submit: 'Continuer',
    submitBusy: 'Vérification…',
    privacy:
      'Ces informations servent uniquement à savoir à qui prêter le matériel. Elles restent chez votre hébergeur.',
  },

  choose: {
    title: 'Qu’est-ce qui vous ferait plaisir ?',
    greeting: (name) => `Bonjour ${name}.`,
    stock: (available) =>
      available > 0
        ? `${available} article${available > 1 ? 's' : ''} disponible${available > 1 ? 's' : ''} dans cette borne`
        : 'Tout est sorti pour le moment',
    available: (n) => `${n} disponible${n > 1 ? 's' : ''}`,
    soldOut: 'Tout est sorti',
    emptyTitle: 'La borne est vide',
    emptyHint: 'Tout est sorti pour le moment. Le matériel revient au fil de la journée — repassez un peu plus tard, ou demandez à l’accueil.',
    emptyAgain: 'Revérifier',
    footer:
      'Un article à la fois. Rapportez-le quand vous avez fini, un autre vacancier l’attend peut-être.',
  },

  opened: {
    title: 'C’est ouvert',
    instruction: 'Prenez le matériel et refermez la porte. Bon match !',
    seeLoan: 'J’ai pris, voir mon emprunt',
  },

  blocked: {
    title: 'Vous avez déjà :',
    hint: 'Un article à la fois. Rendez celui-ci pour en prendre un autre.',
    cta: 'Rendre l’article',
  },

  loan: {
    loading: 'Chargement…',
    noneTitle: 'Aucun emprunt en cours',
    noneHint: 'Scannez le QR code de la borne pour prendre du matériel.',
    noneCta: 'Saisir le code de la borne',
    borrowedEyebrow: 'Emprunté',
    where: (serial, locker) => `Borne ${serial} · casier ${locker}`,
    giveBack: 'Rendre l’article',
    giveBackBusy: 'Ouverture d’un casier…',
    beforePress:
      'Rendez-vous devant la borne avant d’appuyer : un casier va s’ouvrir pour que vous y déposiez le matériel.',
    returnedTitle: 'Déposez ici',
    returnedHint:
      'Rangez le matériel dans le casier et refermez bien la porte. C’est tout, merci !',
    done: 'Terminé',
  },

  carte: {
    title: 'Où sont les bornes ?',
    hint: 'Touchez une borne pour voir ce qu\'elle contient.',
    chargement: 'Chargement de la carte…',
    erreur: "La carte n'a pas pu se charger. Utilisez le code inscrit sur la borne.",
    disponibles: 'disponibles',
    vide: 'aucun article disponible',
    bornesIndispo: 'Les bornes ne se sont pas affichées. Réessayez dans un instant.',
  },

  notFound: {
    title: 'Page introuvable',
    hint: 'Scannez à nouveau le QR code collé sur la borne, ou saisissez son code.',
    cta: 'Saisir le code de la borne',
  },

  crash: {
    title: 'Ça n’a pas marché',
    hint: 'Réessayez. Si le casier ne s’ouvre toujours pas, passez à l’accueil.',
    cta: 'Réessayer',
  },

  lockerWord: 'Casier',

  items: {
    ballon: 'Ballon de foot',
    basket: 'Ballon de basket',
    volley: 'Ballon de volley',
    raquette: 'Raquette',
    pingpong: 'Raquettes de ping-pong',
    badminton: 'Set de badminton',
    tennis: 'Raquette de tennis',
    disque: 'Frisbee',
    plot: 'Plots',
    corde: 'Corde à sauter',
    boule: 'Boules de pétanque',
    autre: 'Matériel',
  },

  errors: {
    stay_not_found:
      "Ce numéro de séjour n'est pas reconnu. Vérifiez-le sur votre contrat, ou passez à l'accueil.",
    kiosk_not_found: "Cette borne n'est pas reconnue. Vérifiez le code inscrit dessus.",
    item_unavailable: "Ce matériel vient d'être emprunté par quelqu'un d'autre.",
    loan_already_active: 'Vous avez déjà un article emprunté. Rendez-le pour en prendre un autre.',
    loan_not_found: 'Cet emprunt est déjà clôturé.',
    locker_stuck: "Le casier n'a pas répondu. Prévenez l'accueil, on s'en occupe.",
    no_free_locker: "Tous les casiers sont occupés. Prévenez l'accueil.",
    account_required: 'Connectez-vous pour emprunter sur cette borne.',
    regime_clients: "Cette borne est réservée aux clients de l'établissement : utilisez votre numéro de séjour.",
    card_required: 'Enregistrez une carte bancaire pour emprunter. Elle ne sera débitée que si l’article n’est pas rendu.',
    card_not_saved: "La carte n'a pas pu être enregistrée. Réessayez, ou utilisez une autre carte.",
    presence_required: 'Approchez-vous de la borne, ou scannez le QR code collé dessus.',
    payment_failed: "Le paiement de l'emprunt a été refusé par votre banque. Rien n'a été débité.",
    payment_unavailable: "Cette borne ne peut pas encaisser d'emprunt pour le moment. Prévenez l'accueil.",
    network: 'Pas de connexion. Approchez-vous de la borne et réessayez.',
    bad_response: "La borne a répondu quelque chose d'inattendu. Prévenez l'accueil.",
  },
  errorFallback: "Quelque chose n'a pas marché. Réessayez.",
}
