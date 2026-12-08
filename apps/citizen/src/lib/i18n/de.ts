import type { Copy } from './types'

/**
 * L'allemand.
 *
 * Vouvoiement (« Sie ») partout, pour la même raison qu'en néerlandais.
 * « Station » plutôt que « Automat » : un Automat, en allemand, rend quelque
 * chose contre de l'argent — le mot ferait croire à un service payant, ce que
 * le prêt n'est pas.
 *
 * À faire relire par un germanophone avant la saison.
 */
export const de: Copy = {
  langPicker: 'Sprache wählen',
  themeToLight: 'Zum hellen Design wechseln',
  themeToDark: 'Zum dunklen Design wechseln',

  home: {
    title: 'Eine Station finden',
    hint: 'Suchen Sie nach Name, Ort oder dem Code unter dem QR-Code, oben an der Station.',
    hasLoan: 'Sie haben etwas ausgeliehen.',
    hasLoanLink: 'Zurückgeben',
  },

  recherche: {
    label: 'Name, Ort oder Code der Station',
    placeholder: 'Z. B. St-Jean, Les Dunes, SL-001',
    plusProches: 'Am nächsten bei Ihnen',
    toutes: 'Alle Stationen',
    localisation: 'Ihr Standort wird ermittelt…',
    aucune: (requete) => `Keine Station passt zu „${requete}“.`,
    ouvrirCode: (code) => `Die Station mit dem Code ${code} öffnen`,
    sansPosition: 'Standort unbekannt',
  },

  kiosk: {
    connecting: 'Verbindung zur Station…',
    deadTitle: 'Station antwortet nicht',
    deadFallback: 'Diese Station hat nicht geantwortet.',
    retry: 'Erneut versuchen',
    opening: 'Das Fach wird geöffnet…',
  },

  identify: {
    title: 'Hallo! Übernachten Sie hier?',
    hint: 'Ihre Buchungsnummer und Ihr Nachname genügen. Kein Konto, keine Bankkarte.',
    stayRefLabel: 'Buchungsnummer',
    stayRefHelp: 'Stellplatz-, Zimmer- oder Reservierungsnummer — sie steht auf Ihrer Bestätigung.',
    lastNameLabel: 'Nachname',
    submit: 'Weiter',
    submitBusy: 'Wird geprüft…',
    privacy:
      'Wir verwenden das nur, um zu wissen, wer was ausgeliehen hat. Es bleibt bei Ihrer Unterkunft.',
  },

  choose: {
    title: 'Was möchten Sie ausleihen?',
    greeting: (name) => `Hallo ${name}.`,
    stock: (available) =>
      available > 0
        ? `${available} Artikel in dieser Station verfügbar`
        : 'Im Moment ist alles ausgeliehen',
    available: (n) => `${n} verfügbar`,
    soldOut: 'Alles ausgeliehen',
    emptyTitle: 'Die Station ist leer',
    emptyHint: 'Momentan ist alles ausgeliehen. Im Laufe des Tages kommt das Material zurück — schauen Sie später noch einmal vorbei oder fragen Sie an der Rezeption.',
    emptyAgain: 'Erneut prüfen',
    caution: (montant) => `Kaution ${montant}`,
    tarif: (montant) => `${montant} pro Ausleihe, bezahlt mit Ihrer hinterlegten Karte.`,
    footer:
      'Ein Artikel nach dem anderen. Bringen Sie ihn zurück, wenn Sie fertig sind — jemand wartet vielleicht darauf.',
  },

  connexion: {
    title: 'Anmelden',
    hint: 'Ein Konto dient dazu, Ihnen das Ausgeliehene zuzuordnen — und es zu belasten, wenn es nicht zurückkommt. Sonst nichts.',
    google: 'Mit Google fortfahren',
    email: 'Anmeldelink per E-Mail erhalten',
    emailLabel: 'Ihre E-Mail-Adresse',
    emailSubmit: 'Link senden',
    emailBusy: 'Wird gesendet…',
    emailSent: (email) => `Ein Anmeldelink ist unterwegs an ${email}. Öffnen Sie ihn auf diesem Telefon.`,
    emailMissing: 'Dieser Link wurde auf einem anderen Gerät geöffnet. Fordern Sie von diesem Gerät aus einen neuen an.',
    back: 'Zurück',
    busy: 'Anmeldung…',
    nonConfigure: 'Die Anmeldung ist bei dieser Installation nicht verfügbar. Nutzen Sie Ihre Aufenthaltsnummer oder sagen Sie an der Rezeption Bescheid.',
    terms: 'Wenn Sie fortfahren, akzeptieren Sie die Nutzungsbedingungen von SportLocker.',
  },

  libre: {
    title: 'Hier ausleihen, ohne Gast zu sein',
    hint: 'Diese Station steht allen offen. So funktioniert es.',
    etapeCompte: 'Sie melden sich an, mit Google oder einem Link per E-Mail.',
    etapeCarte: (heures) =>
      `Sie hinterlegen einmal eine Bankkarte. Sie wird nur belastet, wenn der Artikel nicht innerhalb von ${heures} Std. zurückkommt.`,
    etapeCaution: (min, max) => (min === max ? `Kaution: ${min} pro Artikel.` : `Kaution: ${min} bis ${max}, je nach Artikel.`),
    tarifGratuit: 'Das Ausleihen ist kostenlos.',
    tarifPayant: (prix) => `Eine Ausleihe kostet ${prix}, bezahlt mit der hinterlegten Karte.`,
    continuer: 'Weiter',
    sejour: 'Ich bin Gast: ich habe eine Aufenthaltsnummer',
    connecte: 'Angemeldet',
    changerCompte: 'Konto wechseln',
    sessionExpiree: 'Ihre Sitzung ist abgelaufen. Melden Sie sich erneut an, um fortzufahren.',
  },

  carteBancaire: {
    title: 'Ihre Bankkarte',
    hint: (heures) =>
      `Sie dient als Kaution, einmal für alle Ihre Ausleihen. Auf Ihrem Konto wird nichts gesperrt: Sie wird nur belastet, wenn ein Artikel nicht innerhalb von ${heures} Std. zurückkommt.`,
    submit: 'Karte hinterlegen',
    busy: 'Prüfung…',
    simulee: 'Eine Testkarte hinterlegen',
    simuleeHint: 'Demo-Installation: es wird keine Bank angesprochen.',
    enregistree: (last4) => `Karte hinterlegt: •••• ${last4}`,
    nonConfigure: 'Zahlungen sind bei dieser Installation nicht verfügbar. Sagen Sie an der Rezeption Bescheid.',
  },

  presence: {
    demande: 'Wir prüfen, ob Sie an der Station stehen…',
    refus: 'Ohne Ihren Standort: Scannen Sie den QR-Code an der Station, um fortzufahren.',
  },

  opened: {
    title: 'Es ist offen',
    instruction: 'Nehmen Sie das Material heraus und schließen Sie die Tür. Viel Spaß!',
    seeLoan: 'Habe ich, Ausleihe ansehen',
  },

  blocked: {
    title: 'Sie haben bereits:',
    hint: 'Ein Artikel nach dem anderen. Geben Sie diesen zurück, um einen anderen zu nehmen.',
    cta: 'Artikel zurückgeben',
  },

  loan: {
    loading: 'Wird geladen…',
    noneTitle: 'Nichts ausgeliehen',
    noneHint: 'Scannen Sie den QR-Code an der Station, um Material auszuleihen.',
    noneCta: 'Code eingeben',
    borrowedEyebrow: 'Ausgeliehen',
    where: (serial, locker) => `Station ${serial} · Fach ${locker}`,
    giveBack: 'Artikel zurückgeben',
    giveBackBusy: 'Ein Fach wird geöffnet…',
    beforePress:
      'Stellen Sie sich vor die Station, bevor Sie drücken: ein Fach öffnet sich, damit Sie das Material hineinlegen können.',
    returnedTitle: 'Hier hineinlegen',
    returnedHint: 'Legen Sie das Material in das Fach und schließen Sie die Tür gut. Das war es, danke!',
    done: 'Fertig',
  },

  carte: {
    title: 'Wo stehen die Stationen?',
    hint: 'Tippen Sie auf eine Station, um zu sehen, was sie enthält.',
    chargement: 'Die Karte wird geladen…',
    erreur: 'Die Karte konnte nicht geladen werden. Verwenden Sie den Code an der Station.',
    aPrendre: (n) => (n === 0 ? 'nichts zum Mitnehmen' : n === 1 ? '1 Artikel zum Mitnehmen' : `${n} Artikel zum Mitnehmen`),
    casiersLibres: (n) => (n === 0 ? 'kein freies Fach' : n === 1 ? '1 freies Fach' : `${n} freie Fächer`),
    vide: 'nichts zum Mitnehmen',
    bornesIndispo: 'Die Stationen konnten nicht angezeigt werden. Versuchen Sie es gleich erneut.',
  },

  accueil: {
    carteAria: 'Karte der Stationen',
    rechercheLabel: 'Name, Ort oder Code der Station',
    procheBouton: 'In meiner Nähe',
    procheEnCours: 'Standort wird gesucht…',
    procheRefusee: 'Standort abgelehnt. Suchen Sie nach Namen oder öffnen Sie die Liste.',
    procheIndispo: 'Standort nicht verfügbar. Suchen Sie nach Namen oder öffnen Sie die Liste.',
    voirListe: 'Liste anzeigen',
    voirCarte: 'Karte anzeigen',
    volet: 'Details der Station',
    voletAgrandir: 'Bereich vergrößern',
    voletReduire: 'Bereich verkleinern',
    voletHauteur: { reduit: 'eingeklappt', mi: 'halb geöffnet', plein: 'ganz geöffnet' },
    plusProche: 'Nächste',
    toucher: (n) => (n > 1 ? `${n} Stationen: Tippen Sie eine an, um die Fächer zu sehen.` : 'Tippen Sie die Station an, um die Fächer zu sehen.'),
    emprunter: 'Hier ausleihen',
    planCamping: 'Plan des Campingplatzes',
    casiers: 'Fächer',
    articles: 'Verfügbare Artikel',
    aucunArticle: 'Im Moment ist nichts verfügbar.',
    articlesIndispo: 'Die Artikelliste konnte nicht geladen werden. Sie sehen sie beim Öffnen der Station.',
    chargementArticles: 'Artikel werden geladen…',
    etats: { service: 'In Betrieb', bas: 'Wenig Bestand', vide: 'Leer', horsligne: 'Offline' },
    groupe: (b, a) => (a === null ? `${b} Stationen` : `${b} Stationen, ${a === 0 ? 'nichts' : `${a} Artikel`} zum Mitnehmen`),
    secours: 'Die Karte konnte nicht geladen werden. Die Stationen stehen weiter in der Liste.',
    aucuneBorne: 'Im Moment gibt es keine Station anzuzeigen.',
    resultats: 'Gefundene Stationen',
    fermerRecherche: 'Suche löschen',
    vous: 'Ihr Standort',
    ouvrirCode: (code) => `Station mit Code ${code} öffnen`,
  },

  plan: {
    title: 'Campingplatzplan',
    hint: 'Tippen Sie auf eine Säule, um ihre Fächer zu sehen.',
    demo: 'Demonstration',
    demoLocal: 'Erfundene Daten, auf diesem Gerät simuliert.',
    demoApi: 'Erfundene Daten, live vom Server simuliert.',
    chargement: 'Plan wird geladen…',
    mapAria: 'Campingplatzplan mit seinen Säulen',
    free: (n) => (n === 1 ? `${n} Fach frei` : `${n} Fächer frei`),
    take: (n) => (n === 1 ? `${n} Artikel zum Mitnehmen` : `${n} Artikel zum Mitnehmen`),
    status: { online: 'In Betrieb', offline: 'Offline', door_open: 'Tür offen', low_stock: 'Fast leer' },
    casiers: { dispo: 'Artikel verfügbar', sorti: 'Artikel ausgeliehen', vide: 'Fach frei', ouvert: 'Tür offen', maintenance: 'In Wartung' },
    scenarioLabel: 'Demo-Szenario',
    scenarios: {
      'journee-calme': 'Ruhiger Tag',
      'pic-apres-midi': 'Andrang am Nachmittag',
      'panne-reseau': 'Netzausfall',
      'non-rendu': 'Nicht zurückgegeben',
    },
    journalTitle: 'Was gerade passiert',
    journalVide: 'Noch nichts. Das kommt.',
    evenements: {
      loan_started: (s) => `Artikel entnommen an Säule ${s}`,
      loan_returned: (s) => `Artikel zurück an Säule ${s}`,
      overdue: (s) => `Nicht zurückgegeben, Säule ${s}`,
      offline: (s) => `Säule ${s} ist offline`,
      online: (s) => `Säule ${s} wieder online`,
      door_open: (s) => `Tür offen, Säule ${s}`,
    },
    autresSites: 'Andere Campingplätze',
  },

  suivi: {
    title: 'Wo mein Artikel steht',
    sorti: 'Ausgeliehen seit',
    priseTitle: 'Wo ich ihn genommen habe',
    priseTexte: (s, n) => `Säule ${s}, Fach ${n}.`,
    renduTitle: 'Wo zurückgeben',
    renduTexte: (s) => `An derselben Säule: ${s}. Ein freies Fach wartet.`,
    casierLibre: (n) => `Freies Fach: ${n}`,
    voirPlan: 'Campingplatzplan ansehen',
    demo: 'Demonstration',
  },

  rappel: {
    title: 'Bitte denken Sie an die Rückgabe',
    texte: (d) => `Der Artikel ist seit ${d} ausgeliehen. Andere Gäste warten vielleicht darauf.`,
    conseil: 'Bringen Sie ihn zur Säule zurück, wenn Sie fertig sind: Ein freies Fach wartet.',
  },

  installer: {
    title: 'SportLocker mit einem Fingertipp',
    texte: 'Legen Sie die App auf den Startbildschirm Ihres Handys. Nichts herunterzuladen.',
    bouton: 'Zum Startbildschirm hinzufügen',
    masquer: 'Später',
    iosTitle: 'Zum Startbildschirm hinzufügen',
    iosTexte: 'Tippen Sie auf Teilen und dann auf „Zum Home-Bildschirm“.',
  },

  notFound: {
    title: 'Seite nicht gefunden',
    hint: 'Scannen Sie den QR-Code an der Station erneut, oder geben Sie den Code ein.',
    cta: 'Code eingeben',
  },

  crash: {
    title: 'Das hat nicht geklappt',
    hint: 'Versuchen Sie es erneut. Öffnet sich das Fach weiterhin nicht, wenden Sie sich an die Rezeption.',
    cta: 'Erneut versuchen',
  },

  lockerWord: 'Fach',

  items: {
    ballon: 'Fußball',
    basket: 'Basketball',
    volley: 'Volleyball',
    raquette: 'Schläger',
    pingpong: 'Tischtennisschläger',
    badminton: 'Badminton-Set',
    tennis: 'Tennisschläger',
    disque: 'Frisbee',
    plot: 'Hütchen',
    corde: 'Springseil',
    boule: 'Boulekugeln',
    autre: 'Material',
  },

  errors: {
    stay_not_found:
      'Diese Buchungsnummer kennen wir nicht. Prüfen Sie sie auf Ihrer Bestätigung, oder fragen Sie an der Rezeption.',
    kiosk_not_found: 'Diese Station kennen wir nicht. Prüfen Sie den Code, der darauf steht.',
    item_unavailable: 'Jemand anderes hat das gerade ausgeliehen.',
    loan_already_active:
      'Sie haben bereits einen Artikel ausgeliehen. Geben Sie ihn zurück, um einen anderen zu nehmen.',
    loan_not_found: 'Diese Ausleihe ist bereits abgeschlossen.',
    locker_stuck: 'Das Fach hat nicht reagiert. Sagen Sie der Rezeption Bescheid, wir kümmern uns darum.',
    no_free_locker: 'Alle Fächer sind belegt. Bitte wenden Sie sich an die Rezeption.',
    account_required: 'Melden Sie sich an, um an dieser Station auszuleihen.',
    regime_clients: 'Diese Station ist den Gästen der Anlage vorbehalten: Nutzen Sie Ihre Aufenthaltsnummer.',
    card_required: 'Hinterlegen Sie eine Bankkarte, um auszuleihen. Sie wird nur belastet, wenn der Artikel nicht zurückkommt.',
    card_not_saved: 'Die Karte konnte nicht gespeichert werden. Versuchen Sie es erneut oder nutzen Sie eine andere Karte.',
    presence_required: 'Gehen Sie näher an die Station, oder scannen Sie den QR-Code darauf.',
    payment_failed: 'Ihre Bank hat die Zahlung für diese Ausleihe abgelehnt. Es wurde nichts abgebucht.',
    payment_unavailable: 'Diese Station kann derzeit keine Zahlungen annehmen. Sagen Sie an der Rezeption Bescheid.',
    network: 'Keine Verbindung. Gehen Sie näher an die Station und versuchen Sie es erneut.',
    bad_response: 'Die Station hat unerwartet geantwortet. Bitte wenden Sie sich an die Rezeption.',
  },
  errorFallback: 'Etwas ist schiefgelaufen. Bitte versuchen Sie es erneut.',
}
