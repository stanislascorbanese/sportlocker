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
    placeholder: 'Ex. : St-Jean, Les Dunes, SL-001',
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
    caution: (montant) => `caution ${montant}`,
    tarif: (montant) => `${montant} par emprunt, réglé avec votre carte enregistrée.`,
  },

  connexion: {
    title: 'Se connecter',
    hint: 'Un compte sert à vous rendre ce que vous avez emprunté — et à vous le débiter si ça ne revient pas. Rien d’autre.',
    google: 'Continuer avec Google',
    email: 'Recevoir un lien par e-mail',
    emailLabel: 'Votre adresse e-mail',
    emailSubmit: 'Envoyer le lien',
    emailBusy: 'Envoi…',
    emailSent: (email) => `Un lien de connexion est parti vers ${email}. Ouvrez-le sur ce téléphone.`,
    emailMissing: 'Ce lien a été ouvert sur un autre appareil. Redemandez un lien depuis celui-ci.',
    back: 'Retour',
    busy: 'Connexion…',
    nonConfigure: 'La connexion n’est pas disponible sur cette installation. Utilisez le numéro de séjour, ou prévenez l’accueil.',
    terms: 'En continuant, vous acceptez les conditions d’utilisation de SportLocker.',
  },

  libre: {
    title: 'Emprunter ici, sans être client',
    hint: 'Cette borne est ouverte à tous. Voici comment ça marche.',
    etapeCompte: 'Vous vous connectez, avec Google ou un lien envoyé par e-mail.',
    etapeCarte: (heures) =>
      `Vous enregistrez une carte bancaire, une seule fois. Elle n’est débitée que si l’article n’est pas rendu dans les ${heures} h.`,
    etapeCaution: (min, max) => (min === max ? `Caution : ${min} par article.` : `Caution : de ${min} à ${max} selon l’article.`),
    tarifGratuit: 'L’emprunt est gratuit.',
    tarifPayant: (prix) => `L’emprunt coûte ${prix}, réglé avec la carte enregistrée.`,
    continuer: 'Continuer',
    sejour: 'Je suis client : j’ai un numéro de séjour',
    connecte: 'Connecté',
    changerCompte: 'Changer de compte',
    sessionExpiree: 'Votre session a expiré. Reconnectez-vous pour continuer.',
  },

  carteBancaire: {
    title: 'Votre carte bancaire',
    hint: (heures) =>
      `Elle sert de caution, une seule fois pour tous vos emprunts. Rien n’est bloqué sur votre compte : elle n’est débitée que si un article n’est pas rendu dans les ${heures} h.`,
    submit: 'Enregistrer la carte',
    busy: 'Vérification…',
    simulee: 'Enregistrer une carte de test',
    simuleeHint: 'Installation de démonstration : aucune banque n’est appelée.',
    enregistree: (last4) => `Carte enregistrée : •••• ${last4}`,
    nonConfigure: 'Le paiement n’est pas disponible sur cette installation. Prévenez l’accueil.',
  },

  presence: {
    demande: 'Vérification que vous êtes bien devant la borne…',
    refus: 'Sans votre position, scannez le QR code collé sur la borne pour continuer.',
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
    aPrendre: (n) => (n === 0 ? 'aucun article à prendre' : n === 1 ? '1 article à prendre' : `${n} articles à prendre`),
    casiersLibres: (n) => (n === 0 ? 'aucun casier libre' : n === 1 ? '1 casier libre' : `${n} casiers libres`),
    vide: 'aucun article à prendre',
    bornesIndispo: 'Les bornes ne se sont pas affichées. Réessayez dans un instant.',
  },

  accueil: {
    carteAria: 'Carte des bornes',
    rechercheLabel: 'Nom, lieu ou code de la borne',
    procheBouton: 'Près de moi',
    procheEnCours: 'Recherche de votre position…',
    procheRefusee: "Position refusée. Cherchez par nom ou ouvrez la liste.",
    procheIndispo: "Position indisponible. Cherchez par nom ou ouvrez la liste.",
    voirListe: 'Voir la liste',
    voirCarte: 'Voir la carte',
    volet: 'Détail de la borne',
    voletAgrandir: 'Agrandir le volet',
    voletReduire: 'Réduire le volet',
    voletHauteur: { reduit: 'réduit', mi: 'à moitié ouvert', plein: 'ouvert en grand' },
    plusProche: 'La plus proche',
    toucher: (n) => (n > 1 ? `${n} bornes : touchez-en une pour voir ses casiers.` : 'Touchez la borne pour voir ses casiers.'),
    emprunter: 'Emprunter ici',
    planCamping: 'Plan du camping',
    casiers: 'Casiers',
    articles: 'Articles disponibles',
    aucunArticle: 'Aucun article disponible pour le moment.',
    articlesIndispo: "La liste des articles n'a pas pu se charger. Vous la verrez en ouvrant la borne.",
    chargementArticles: 'Chargement des articles…',
    etats: { service: 'En service', bas: 'Bas de stock', vide: 'Vide', horsligne: 'Hors ligne' },
    groupe: (b, a) => (a === null ? `${b} bornes` : `${b} bornes, ${a === 0 ? 'aucun article' : `${a} article${a > 1 ? 's' : ''}`} à prendre`),
    secours: "La carte n'a pas pu se charger. Les bornes restent dans la liste.",
    aucuneBorne: "Aucune borne à afficher pour l'instant.",
    resultats: 'Bornes trouvées',
    fermerRecherche: 'Effacer la recherche',
    vous: 'Votre position',
    ouvrirCode: (code) => `Ouvrir la borne dont le code est ${code}`,
  },

  plan: {
    title: 'Plan du camping',
    hint: 'Touchez une borne pour voir ses casiers.',
    demo: 'Démonstration',
    demoLocal: 'Données fictives, simulées sur cet appareil.',
    demoApi: 'Données fictives, simulées en direct par le serveur.',
    chargement: 'Chargement du plan…',
    mapAria: 'Plan du camping avec ses bornes',
    free: (n) => (n === 1 ? `${n} casier libre` : `${n} casiers libres`),
    take: (n) => (n === 1 ? `${n} article à prendre` : `${n} articles à prendre`),
    status: { online: 'En service', offline: 'Hors ligne', door_open: 'Porte ouverte', low_stock: 'Presque vide' },
    casiers: { dispo: 'Article disponible', sorti: 'Article sorti', vide: 'Casier libre', ouvert: 'Porte ouverte', maintenance: 'En maintenance' },
    scenarioLabel: 'Scénario de la démo',
    scenarios: {
      'journee-calme': 'Journée calme',
      'pic-apres-midi': 'Pic de l’après-midi',
      'panne-reseau': 'Panne de réseau',
      'non-rendu': 'Matériel non rendu',
    },
    journalTitle: 'Ce qui se passe',
    journalVide: 'Rien pour l’instant. Ça arrive.',
    evenements: {
      loan_started: (s) => `Emprunt à la borne ${s}`,
      loan_returned: (s) => `Retour à la borne ${s}`,
      overdue: (s) => `Non rendu, borne ${s}`,
      offline: (s) => `Borne ${s} hors ligne`,
      online: (s) => `Borne ${s} de retour en ligne`,
      door_open: (s) => `Porte ouverte, borne ${s}`,
    },
    autresSites: 'Autres campings',
  },

  suivi: {
    title: 'Où en est mon emprunt',
    sorti: 'Sorti depuis',
    priseTitle: 'Où je l’ai pris',
    priseTexte: (s, n) => `Borne ${s}, casier ${n}.`,
    renduTitle: 'Où le rendre',
    renduTexte: (s) => `À la même borne : ${s}. Un casier libre vous attend.`,
    casierLibre: (n) => `Casier libre : ${n}`,
    voirPlan: 'Voir le plan du camping',
    demo: 'Démonstration',
  },

  rappel: {
    title: 'Pensez à rendre votre article',
    texte: (d) => `Il est sorti depuis ${d}. Les autres vacanciers l’attendent peut-être.`,
    conseil: 'Rendez-le à la borne quand vous avez fini : un casier libre vous attend.',
  },

  installer: {
    title: 'Retrouvez SportLocker en un geste',
    texte: 'Ajoutez l’appli sur l’écran d’accueil de votre téléphone. Rien à télécharger.',
    bouton: 'Ajouter à l’écran d’accueil',
    masquer: 'Plus tard',
    iosTitle: 'Ajouter à l’écran d’accueil',
    iosTexte: 'Touchez Partager, puis « Sur l’écran d’accueil ».',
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
