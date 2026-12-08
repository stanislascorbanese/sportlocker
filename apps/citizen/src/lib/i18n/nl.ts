import type { Copy } from './types'

/**
 * Le néerlandais.
 *
 * Vouvoiement (« u ») partout : on s'adresse à un adulte inconnu, et le
 * tutoiement, courant aux Pays-Bas entre jeunes, passerait mal auprès d'une
 * clientèle familiale et plus âgée. « Uitleenpunt » — point de prêt — plutôt
 * qu'un mot inventé autour de « zuil » : c'est le terme qu'emploient les
 * bibliothèques et les clubs sportifs pour exactement cet objet.
 *
 * À faire relire par un néerlandophone avant la saison.
 */
export const nl: Copy = {
  langPicker: 'Kies uw taal',
  themeToLight: 'Naar licht thema',
  themeToDark: 'Naar donker thema',

  home: {
    title: 'Een uitleenpunt vinden',
    hint: 'Zoek op naam, op plaats of op de code onder de QR-code, boven aan het uitleenpunt.',
    hasLoan: 'U heeft iets geleend.',
    hasLoanLink: 'Terugbrengen',
  },

  recherche: {
    label: 'Naam, plaats of code van het uitleenpunt',
    placeholder: 'Bijv. St-Jean, Les Dunes, SL-001',
    plusProches: 'Het dichtst bij u',
    toutes: 'Alle uitleenpunten',
    localisation: 'Uw positie wordt bepaald…',
    aucune: (requete) => `Geen uitleenpunt komt overeen met “${requete}”.`,
    ouvrirCode: (code) => `Het uitleenpunt met code ${code} openen`,
    sansPosition: 'locatie onbekend',
  },

  kiosk: {
    connecting: 'Verbinding maken…',
    deadTitle: 'Uitleenpunt reageert niet',
    deadFallback: 'Dit uitleenpunt gaf geen antwoord.',
    retry: 'Opnieuw proberen',
    opening: 'Het kluisje gaat open…',
  },

  identify: {
    title: 'Hallo! Verblijft u hier?',
    hint: 'Uw boekingsnummer en uw achternaam zijn genoeg. Geen account, geen bankpas.',
    stayRefLabel: 'Boekingsnummer',
    stayRefHelp: 'Plaatsnummer, kamernummer of reserveringsnummer — het staat op uw bevestiging.',
    lastNameLabel: 'Achternaam',
    submit: 'Verder',
    submitBusy: 'Controleren…',
    privacy:
      'Dit gebruiken we alleen om te weten wie wat heeft geleend. Het blijft bij uw accommodatie.',
  },

  choose: {
    title: 'Wat wilt u lenen?',
    greeting: (name) => `Hallo ${name}.`,
    stock: (available) =>
      available > 0
        ? `${available} stuk${available > 1 ? 's' : ''} beschikbaar in dit uitleenpunt`
        : 'Op dit moment is alles uitgeleend',
    available: (n) => `${n} beschikbaar`,
    soldOut: 'Alles uitgeleend',
    emptyTitle: 'Het uitleenpunt is leeg',
    emptyHint: 'Alles is momenteel uitgeleend. Materiaal komt gedurende de dag terug — kom straks nog eens langs, of vraag het bij de receptie.',
    emptyAgain: 'Opnieuw kijken',
    caution: (montant) => `borg ${montant}`,
    tarif: (montant) => `${montant} per lening, betaald met uw opgeslagen kaart.`,
    footer:
      'Eén stuk tegelijk. Breng het terug als u klaar bent — iemand anders wacht er misschien op.',
  },

  connexion: {
    title: 'Aanmelden',
    hint: 'Een account dient om terug te brengen wat u leende — en om af te schrijven als het niet terugkomt. Verder niets.',
    google: 'Doorgaan met Google',
    email: 'Een aanmeldlink per e-mail ontvangen',
    emailLabel: 'Uw e-mailadres',
    emailSubmit: 'Link versturen',
    emailBusy: 'Versturen…',
    emailSent: (email) => `Er is een aanmeldlink onderweg naar ${email}. Open die op deze telefoon.`,
    emailMissing: 'Deze link is op een ander apparaat geopend. Vraag een nieuwe link aan vanaf dit apparaat.',
    back: 'Terug',
    busy: 'Aanmelden…',
    nonConfigure: 'Aanmelden is op deze installatie niet beschikbaar. Gebruik uw verblijfsnummer of waarschuw de receptie.',
    terms: 'Door verder te gaan aanvaardt u de gebruiksvoorwaarden van SportLocker.',
  },

  libre: {
    title: 'Hier lenen, zonder gast te zijn',
    hint: 'Dit uitleenpunt staat open voor iedereen. Zo werkt het.',
    etapeCompte: 'U meldt zich aan, met Google of met een link per e-mail.',
    etapeCarte: (heures) =>
      `U slaat één keer een bankkaart op. Er wordt alleen afgeschreven als het artikel niet binnen ${heures} u terug is.`,
    etapeCaution: (min, max) => (min === max ? `Borg: ${min} per artikel.` : `Borg: van ${min} tot ${max}, afhankelijk van het artikel.`),
    tarifGratuit: 'Lenen is gratis.',
    tarifPayant: (prix) => `Een lening kost ${prix}, betaald met de opgeslagen kaart.`,
    continuer: 'Verder',
    sejour: 'Ik ben gast: ik heb een verblijfsnummer',
    connecte: 'Aangemeld',
    changerCompte: 'Ander account',
    sessionExpiree: 'Uw sessie is verlopen. Meld u opnieuw aan om verder te gaan.',
  },

  carteBancaire: {
    title: 'Uw bankkaart',
    hint: (heures) =>
      `Ze dient als borg, één keer voor al uw leningen. Er wordt niets geblokkeerd op uw rekening: er wordt alleen afgeschreven als een artikel niet binnen ${heures} u terug is.`,
    submit: 'Kaart opslaan',
    busy: 'Controleren…',
    simulee: 'Een testkaart opslaan',
    simuleeHint: 'Demo-installatie: er wordt geen bank aangesproken.',
    enregistree: (last4) => `Kaart opgeslagen: •••• ${last4}`,
    nonConfigure: 'Betalen is op deze installatie niet beschikbaar. Waarschuw de receptie.',
  },

  presence: {
    demande: 'We controleren of u bij het uitleenpunt staat…',
    refus: 'Zonder uw locatie: scan de QR-code op het uitleenpunt om verder te gaan.',
  },

  opened: {
    title: 'Het staat open',
    instruction: 'Neem het materiaal en doe het deurtje dicht. Veel plezier!',
    seeLoan: 'Gepakt, mijn lening bekijken',
  },

  blocked: {
    title: 'U heeft al:',
    hint: 'Eén stuk tegelijk. Breng dit terug om iets anders te lenen.',
    cta: 'Terugbrengen',
  },

  loan: {
    loading: 'Laden…',
    noneTitle: 'Niets geleend',
    noneHint: 'Scan de QR-code op het uitleenpunt om materiaal te lenen.',
    noneCta: 'Code invoeren',
    borrowedEyebrow: 'Geleend',
    where: (serial, locker) => `Uitleenpunt ${serial} · kluisje ${locker}`,
    giveBack: 'Terugbrengen',
    giveBackBusy: 'Een kluisje gaat open…',
    beforePress:
      'Ga eerst naar het uitleenpunt en druk dan pas: er gaat een kluisje open om het materiaal in te leggen.',
    returnedTitle: 'Leg het hier',
    returnedHint: 'Leg het materiaal in het kluisje en doe het deurtje goed dicht. Dat was het, bedankt!',
    done: 'Klaar',
  },

  carte: {
    title: 'Waar staan de stations?',
    hint: 'Tik op een station om te zien wat erin zit.',
    chargement: 'De kaart wordt geladen…',
    erreur: 'De kaart kon niet worden geladen. Gebruik de code op het station.',
    aPrendre: (n) => (n === 0 ? 'niets om mee te nemen' : n === 1 ? '1 artikel om mee te nemen' : `${n} artikelen om mee te nemen`),
    casiersLibres: (n) => (n === 0 ? 'geen vrij kluisje' : n === 1 ? '1 vrij kluisje' : `${n} vrije kluisjes`),
    vide: 'niets om mee te nemen',
    bornesIndispo: 'De stations konden niet worden getoond. Probeer het zo opnieuw.',
  },

  accueil: {
    carteAria: 'Kaart van de zuilen',
    rechercheLabel: 'Naam, plaats of code van de zuil',
    procheBouton: 'Bij mij in de buurt',
    procheEnCours: 'Uw locatie wordt gezocht…',
    procheRefusee: 'Locatie geweigerd. Zoek op naam of open de lijst.',
    procheIndispo: 'Locatie niet beschikbaar. Zoek op naam of open de lijst.',
    voirListe: 'Lijst bekijken',
    voirCarte: 'Kaart bekijken',
    volet: 'Details van de zuil',
    voletAgrandir: 'Paneel vergroten',
    voletReduire: 'Paneel verkleinen',
    voletHauteur: { reduit: 'ingeklapt', mi: 'half open', plein: 'volledig open' },
    plusProche: 'Dichtstbijzijnde',
    toucher: (n) => (n > 1 ? `${n} zuilen: tik op één om de kluisjes te zien.` : 'Tik op de zuil om de kluisjes te zien.'),
    emprunter: 'Hier lenen',
    planCamping: 'Plattegrond van de camping',
    casiers: 'Kluisjes',
    articles: 'Beschikbare artikelen',
    aucunArticle: 'Op dit moment is er niets beschikbaar.',
    articlesIndispo: 'De artikellijst kon niet laden. U ziet hem zodra u de zuil opent.',
    chargementArticles: 'Artikelen laden…',
    etats: { service: 'In gebruik', bas: 'Bijna leeg', vide: 'Leeg', horsligne: 'Offline' },
    groupe: (b, a) => (a === null ? `${b} zuilen` : `${b} zuilen, ${a === 0 ? 'niets' : `${a} artikel${a === 1 ? '' : 'en'}`} om mee te nemen`),
    secours: 'De kaart kon niet laden. De zuilen staan nog in de lijst.',
    aucuneBorne: 'Er is nu geen zuil om te tonen.',
    resultats: 'Gevonden zuilen',
    fermerRecherche: 'Zoekopdracht wissen',
    vous: 'Uw locatie',
    ouvrirCode: (code) => `Zuil met code ${code} openen`,
  },

  plan: {
    title: 'Plattegrond van de camping',
    hint: 'Tik op een zuil om de kluisjes te zien.',
    demo: 'Demonstratie',
    demoLocal: 'Verzonnen gegevens, gesimuleerd op dit toestel.',
    demoApi: 'Verzonnen gegevens, live gesimuleerd door de server.',
    chargement: 'Plattegrond laden…',
    mapAria: 'Plattegrond van de camping met zijn zuilen',
    free: (n) => (n === 1 ? `${n} kluisje vrij` : `${n} kluisjes vrij`),
    take: (n) => (n === 1 ? `${n} artikel om mee te nemen` : `${n} artikelen om mee te nemen`),
    status: { online: 'In bedrijf', offline: 'Offline', door_open: 'Deur open', low_stock: 'Bijna leeg' },
    casiers: { dispo: 'Artikel beschikbaar', sorti: 'Artikel uitgeleend', vide: 'Kluisje vrij', ouvert: 'Deur open', maintenance: 'In onderhoud' },
    scenarioLabel: 'Demoscenario',
    scenarios: {
      'journee-calme': 'Rustige dag',
      'pic-apres-midi': 'Drukte in de middag',
      'panne-reseau': 'Netwerkstoring',
      'non-rendu': 'Niet teruggebracht',
    },
    journalTitle: 'Wat er gebeurt',
    journalVide: 'Nog niets. Dat komt.',
    evenements: {
      loan_started: (s) => `Artikel genomen bij zuil ${s}`,
      loan_returned: (s) => `Artikel terug bij zuil ${s}`,
      overdue: (s) => `Niet teruggebracht, zuil ${s}`,
      offline: (s) => `Zuil ${s} is offline`,
      online: (s) => `Zuil ${s} weer online`,
      door_open: (s) => `Deur open, zuil ${s}`,
    },
    autresSites: 'Andere campings',
  },

  suivi: {
    title: 'Waar staat mijn artikel',
    sorti: 'Uitgeleend sinds',
    priseTitle: 'Waar ik het nam',
    priseTexte: (s, n) => `Zuil ${s}, kluisje ${n}.`,
    renduTitle: 'Waar terugbrengen',
    renduTexte: (s) => `Bij dezelfde zuil: ${s}. Er wacht een vrij kluisje.`,
    casierLibre: (n) => `Vrij kluisje: ${n}`,
    voirPlan: 'Bekijk de plattegrond',
    demo: 'Demonstratie',
  },

  rappel: {
    title: 'Vergeet niet uw spullen terug te brengen',
    texte: (d) => `Het is al ${d} uitgeleend. Andere gasten wachten er misschien op.`,
    conseil: 'Breng het terug naar de zuil als u klaar bent: er wacht een vrij kluisje.',
  },

  installer: {
    title: 'SportLocker met één tik bij de hand',
    texte: 'Zet de app op het beginscherm van uw telefoon. Niets te downloaden.',
    bouton: 'Aan beginscherm toevoegen',
    masquer: 'Later',
    iosTitle: 'Aan beginscherm toevoegen',
    iosTexte: 'Tik op Deel en kies “Zet op beginscherm”.',
  },

  notFound: {
    title: 'Pagina niet gevonden',
    hint: 'Scan de QR-code op het uitleenpunt opnieuw, of voer de code in.',
    cta: 'Code invoeren',
  },

  crash: {
    title: 'Dat ging niet goed',
    hint: 'Probeer het opnieuw. Gaat het kluisje nog steeds niet open, meld het bij de receptie.',
    cta: 'Opnieuw proberen',
  },

  lockerWord: 'Kluisje',

  items: {
    ballon: 'Voetbal',
    basket: 'Basketbal',
    volley: 'Volleybal',
    raquette: 'Racket',
    pingpong: 'Pingpongbatjes',
    badminton: 'Badmintonset',
    tennis: 'Tennisracket',
    disque: 'Frisbee',
    plot: 'Pionnen',
    corde: 'Springtouw',
    boule: 'Jeu de boules',
    autre: 'Materiaal',
  },

  errors: {
    stay_not_found:
      'Dit boekingsnummer kennen we niet. Kijk het na op uw bevestiging, of vraag het bij de receptie.',
    kiosk_not_found: 'Dit uitleenpunt kennen we niet. Kijk de code na die erop staat.',
    item_unavailable: 'Iemand anders heeft dit net geleend.',
    loan_already_active: 'U heeft al iets geleend. Breng het terug om iets anders te lenen.',
    loan_not_found: 'Deze lening is al afgesloten.',
    locker_stuck: 'Het kluisje reageerde niet. Meld het bij de receptie, wij lossen het op.',
    no_free_locker: 'Alle kluisjes zijn bezet. Meld het bij de receptie.',
    account_required: 'Meld u aan om bij dit uitleenpunt te lenen.',
    regime_clients: 'Dit uitleenpunt is alleen voor gasten van de accommodatie: gebruik uw verblijfsnummer.',
    card_required: 'Sla een bankkaart op om te lenen. Er wordt alleen afgeschreven als het artikel niet terugkomt.',
    card_not_saved: 'De kaart kon niet worden opgeslagen. Probeer het opnieuw of gebruik een andere kaart.',
    presence_required: 'Kom dichter bij het uitleenpunt, of scan de QR-code erop.',
    payment_failed: 'Uw bank heeft de betaling voor deze lening geweigerd. Er is niets afgeschreven.',
    payment_unavailable: 'Dit uitleenpunt kan nu geen betalingen aannemen. Waarschuw de receptie.',
    network: 'Geen verbinding. Ga dichter bij het uitleenpunt staan en probeer het opnieuw.',
    bad_response: 'Het uitleenpunt gaf een onverwacht antwoord. Meld het bij de receptie.',
  },
  errorFallback: 'Er ging iets mis. Probeer het opnieuw.',
}
