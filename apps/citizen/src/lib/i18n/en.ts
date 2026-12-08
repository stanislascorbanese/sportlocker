import type { Copy } from './types'

/**
 * L'anglais, qui sert aussi de repli à toutes les langues non servies.
 *
 * Écrit pour être lu par des non-anglophones autant que par des Britanniques :
 * pas d'idiome, pas de contraction ambiguë, un mot par idée. « Station » plutôt
 * que « kiosk » ou « unit », parce que c'est le mot que les gens emploient
 * spontanément devant l'objet.
 */
export const en: Copy = {
  langPicker: 'Choose your language',
  themeToLight: 'Switch to light theme',
  themeToDark: 'Switch to dark theme',

  home: {
    title: 'Find a station',
    hint: 'Search by name, by place, or by the code printed under the QR code at the top of the station.',
    hasLoan: 'You have an item on loan.',
    hasLoanLink: 'Return it',
  },

  recherche: {
    label: 'Station name, place or code',
    placeholder: 'E.g. St-Jean, Les Dunes, SL-001',
    plusProches: 'Closest to you',
    toutes: 'All stations',
    localisation: 'Finding your position…',
    aucune: (requete) => `No station matches “${requete}”.`,
    ouvrirCode: (code) => `Open the station with code ${code}`,
    sansPosition: 'location unknown',
  },

  kiosk: {
    connecting: 'Connecting to the station…',
    deadTitle: 'Station not responding',
    deadFallback: 'This station did not answer.',
    retry: 'Try again',
    opening: 'Opening the locker…',
  },

  identify: {
    title: 'Hello! Are you staying here?',
    hint: 'Your booking number and your surname are enough. No account, no bank card.',
    stayRefLabel: 'Booking number',
    stayRefHelp: 'Pitch, room or reservation number — it is on your booking confirmation.',
    lastNameLabel: 'Surname',
    submit: 'Continue',
    submitBusy: 'Checking…',
    privacy:
      'This is only used to know who borrowed what. It stays with the place you are staying at.',
  },

  choose: {
    title: 'What would you like?',
    greeting: (name) => `Hello ${name}.`,
    stock: (available) =>
      available > 0
        ? `${available} item${available > 1 ? 's' : ''} available in this station`
        : 'Everything is out at the moment',
    available: (n) => `${n} available`,
    soldOut: 'All out',
    emptyTitle: 'The station is empty',
    emptyHint: 'Everything is out right now. Gear comes back through the day — try again a little later, or ask at reception.',
    emptyAgain: 'Check again',
    caution: (montant) => `deposit ${montant}`,
    tarif: (montant) => `${montant} per loan, paid with your saved card.`,
    footer: 'One item at a time. Bring it back when you are done — someone else may be waiting.',
  },

  connexion: {
    title: 'Sign in',
    hint: 'An account is there to return what you borrowed — and to charge you if it does not come back. Nothing else.',
    google: 'Continue with Google',
    email: 'Get a sign-in link by email',
    emailLabel: 'Your email address',
    emailSubmit: 'Send the link',
    emailBusy: 'Sending…',
    emailSent: (email) => `A sign-in link is on its way to ${email}. Open it on this phone.`,
    emailMissing: 'This link was opened on another device. Request a new link from this one.',
    back: 'Back',
    busy: 'Signing in…',
    nonConfigure: 'Sign-in is not available on this installation. Use your stay number, or tell the front desk.',
    terms: 'By continuing you accept the SportLocker terms of use.',
  },

  libre: {
    title: 'Borrow here, without being a guest',
    hint: 'This station is open to everyone. Here is how it works.',
    etapeCompte: 'You sign in, with Google or a link sent by email.',
    etapeCarte: (heures) =>
      `You save a bank card, once. It is only charged if the item is not returned within ${heures} h.`,
    etapeCaution: (min, max) => (min === max ? `Deposit: ${min} per item.` : `Deposit: from ${min} to ${max} depending on the item.`),
    tarifGratuit: 'Borrowing is free.',
    tarifPayant: (prix) => `A loan costs ${prix}, paid with the saved card.`,
    continuer: 'Continue',
    sejour: 'I am a guest: I have a stay number',
    connecte: 'Signed in',
    changerCompte: 'Switch account',
    sessionExpiree: 'Your session has expired. Sign in again to continue.',
  },

  carteBancaire: {
    title: 'Your bank card',
    hint: (heures) =>
      `It acts as a deposit, once for all your loans. Nothing is held on your account: it is only charged if an item is not returned within ${heures} h.`,
    submit: 'Save the card',
    busy: 'Checking…',
    simulee: 'Save a test card',
    simuleeHint: 'Demo installation: no bank is called.',
    enregistree: (last4) => `Card saved: •••• ${last4}`,
    nonConfigure: 'Payments are not available on this installation. Tell the front desk.',
  },

  presence: {
    demande: 'Checking that you are at the station…',
    refus: 'Without your location, scan the QR code on the station to continue.',
  },

  opened: {
    title: 'It is open',
    instruction: 'Take the equipment and close the door. Have fun!',
    seeLoan: 'Got it, see my loan',
  },

  blocked: {
    title: 'You already have:',
    hint: 'One item at a time. Return this one to take another.',
    cta: 'Return the item',
  },

  loan: {
    loading: 'Loading…',
    noneTitle: 'Nothing on loan',
    noneHint: 'Scan the QR code on the station to borrow equipment.',
    noneCta: 'Enter the station code',
    borrowedEyebrow: 'On loan',
    where: (serial, locker) => `Station ${serial} · locker ${locker}`,
    giveBack: 'Return the item',
    giveBackBusy: 'Opening a locker…',
    beforePress:
      'Stand in front of the station before you press: a locker will open for you to put the equipment back.',
    returnedTitle: 'Put it here',
    returnedHint: 'Place the equipment in the locker and close the door firmly. That is all, thank you!',
    done: 'Done',
  },

  carte: {
    title: 'Where are the stations?',
    hint: 'Tap a station to see what it holds.',
    chargement: 'Loading the map…',
    erreur: 'The map could not load. Use the code written on the station.',
    aPrendre: (n) => (n === 0 ? 'nothing to take' : n === 1 ? '1 item to take' : `${n} items to take`),
    casiersLibres: (n) => (n === 0 ? 'no free locker' : n === 1 ? '1 free locker' : `${n} free lockers`),
    vide: 'nothing to take',
    bornesIndispo: 'The stations could not be shown. Try again in a moment.',
  },

  accueil: {
    carteAria: 'Map of kiosks',
    rechercheLabel: 'Kiosk name, place or code',
    procheBouton: 'Near me',
    procheEnCours: 'Finding your location…',
    procheRefusee: 'Location refused. Search by name or open the list.',
    procheIndispo: 'Location unavailable. Search by name or open the list.',
    voirListe: 'See the list',
    voirCarte: 'See the map',
    volet: 'Kiosk details',
    voletAgrandir: 'Expand the panel',
    voletReduire: 'Collapse the panel',
    voletHauteur: { reduit: 'collapsed', mi: 'half open', plein: 'fully open' },
    plusProche: 'Nearest',
    toucher: (n) => (n > 1 ? `${n} kiosks: tap one to see its lockers.` : 'Tap the kiosk to see its lockers.'),
    emprunter: 'Borrow here',
    planCamping: 'Campsite plan',
    casiers: 'Lockers',
    articles: 'Available items',
    aucunArticle: 'No item available right now.',
    articlesIndispo: "The item list couldn't load. You'll see it when you open the kiosk.",
    chargementArticles: 'Loading items…',
    etats: { service: 'In service', bas: 'Low stock', vide: 'Empty', horsligne: 'Offline' },
    groupe: (b, a) => (a === null ? `${b} kiosks` : `${b} kiosks, ${a === 0 ? 'nothing' : `${a} item${a === 1 ? '' : 's'}`} to take`),
    secours: "The map couldn't load. The kiosks are still in the list.",
    aucuneBorne: 'No kiosk to show right now.',
    resultats: 'Kiosks found',
    fermerRecherche: 'Clear search',
    vous: 'Your location',
    ouvrirCode: (code) => `Open the kiosk with code ${code}`,
  },

  plan: {
    title: 'Campsite map',
    hint: 'Tap a kiosk to see its lockers.',
    demo: 'Demo',
    demoLocal: 'Made-up data, simulated on this device.',
    demoApi: 'Made-up data, simulated live by the server.',
    chargement: 'Loading the map…',
    mapAria: 'Campsite map with its kiosks',
    free: (n) => (n === 1 ? `${n} free locker` : `${n} free lockers`),
    take: (n) => (n === 1 ? `${n} item to take` : `${n} items to take`),
    status: { online: 'In service', offline: 'Offline', door_open: 'Door open', low_stock: 'Nearly empty' },
    casiers: { dispo: 'Item available', sorti: 'Item out', vide: 'Free locker', ouvert: 'Door open', maintenance: 'Under maintenance' },
    scenarioLabel: 'Demo scenario',
    scenarios: {
      'journee-calme': 'Quiet day',
      'pic-apres-midi': 'Afternoon rush',
      'panne-reseau': 'Network outage',
      'non-rendu': 'Item not returned',
    },
    journalTitle: 'What is happening',
    journalVide: 'Nothing yet. It will.',
    evenements: {
      loan_started: (s) => `Item taken at kiosk ${s}`,
      loan_returned: (s) => `Item returned at kiosk ${s}`,
      overdue: (s) => `Not returned, kiosk ${s}`,
      offline: (s) => `Kiosk ${s} went offline`,
      online: (s) => `Kiosk ${s} is back online`,
      door_open: (s) => `Door open, kiosk ${s}`,
    },
    autresSites: 'Other campsites',
  },

  suivi: {
    title: 'Where my item stands',
    sorti: 'Out for',
    priseTitle: 'Where I took it',
    priseTexte: (s, n) => `Kiosk ${s}, locker ${n}.`,
    renduTitle: 'Where to return it',
    renduTexte: (s) => `At the same kiosk: ${s}. A free locker is waiting.`,
    casierLibre: (n) => `Free locker: ${n}`,
    voirPlan: 'See the campsite map',
    demo: 'Demo',
  },

  rappel: {
    title: 'Remember to return your item',
    texte: (d) => `It has been out for ${d}. Other guests may be waiting for it.`,
    conseil: 'Bring it back to the kiosk when you are done: a free locker is waiting.',
  },

  installer: {
    title: 'Keep SportLocker one tap away',
    texte: 'Add the app to your phone’s home screen. Nothing to download.',
    bouton: 'Add to home screen',
    masquer: 'Not now',
    iosTitle: 'Add to home screen',
    iosTexte: 'Tap Share, then “Add to Home Screen”.',
  },

  notFound: {
    title: 'Page not found',
    hint: 'Scan the QR code on the station again, or type its code.',
    cta: 'Enter the station code',
  },

  crash: {
    title: 'That did not work',
    hint: 'Try again. If the locker still will not open, ask at reception.',
    cta: 'Try again',
  },

  lockerWord: 'Locker',

  items: {
    ballon: 'Football',
    basket: 'Basketball',
    volley: 'Volleyball',
    raquette: 'Racket',
    pingpong: 'Table tennis bats',
    badminton: 'Badminton set',
    tennis: 'Tennis racket',
    disque: 'Frisbee',
    plot: 'Cones',
    corde: 'Skipping rope',
    boule: 'Pétanque balls',
    autre: 'Equipment',
  },

  errors: {
    stay_not_found:
      'We do not recognise this booking number. Check it on your confirmation, or ask at reception.',
    kiosk_not_found: 'We do not recognise this station. Check the code written on it.',
    item_unavailable: 'Someone else has just borrowed this item.',
    loan_already_active: 'You already have an item on loan. Return it to take another.',
    loan_not_found: 'This loan is already closed.',
    locker_stuck: 'The locker did not respond. Tell reception and we will sort it out.',
    no_free_locker: 'Every locker is full. Please tell reception.',
    account_required: 'Sign in to borrow from this station.',
    regime_clients: 'This station is reserved for the establishment’s guests: use your stay number.',
    card_required: 'Save a bank card to borrow. It is only charged if the item is not returned.',
    card_not_saved: 'The card could not be saved. Try again, or use another card.',
    presence_required: 'Get closer to the station, or scan the QR code on it.',
    payment_failed: 'Your bank declined the payment for this loan. Nothing was charged.',
    payment_unavailable: 'This station cannot take payments right now. Tell the front desk.',
    network: 'No connection. Move closer to the station and try again.',
    bad_response: 'The station gave an unexpected answer. Please tell reception.',
  },
  errorFallback: 'Something went wrong. Please try again.',
}
