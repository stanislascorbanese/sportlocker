import type { ItemKind } from '@/lib/contract'

/**
 * Les langues servies par l'app vacancier.
 *
 * Le choix ne vient pas d'une ambition d'internationalisation : il vient de qui
 * dort dans un camping de la côte atlantique en juillet. Après les Français,
 * les deux nationalités les plus présentes sont les Néerlandais et les
 * Allemands, et ce sont précisément les deux qui lisent le moins bien le
 * français. L'anglais sert de repli pour tous les autres.
 *
 * Ajouter une langue ici casse la compilation tant que son dictionnaire n'est
 * pas écrit — c'est voulu : une langue à moitié traduite est pire qu'absente,
 * parce qu'elle mélange deux langues sur le même écran.
 */
export const LANGS = ['fr', 'en', 'nl', 'de'] as const
export type Lang = (typeof LANGS)[number]

/** Ce qu'on affiche dans le sélecteur. Le nom est écrit dans sa propre langue. */
export const LANG_NAMES: Record<Lang, string> = {
  fr: 'Français',
  en: 'English',
  nl: 'Nederlands',
  de: 'Deutsch',
}

/**
 * Tout le texte de l'app, en un seul objet.
 *
 * Il n'y a pas de clés plates du genre `t('choose.title')` : les quatre
 * dictionnaires sont typés contre cette interface, donc une clé oubliée dans
 * une langue est une erreur de compilation, pas une chaîne manquante découverte
 * par un vacancier devant la borne.
 */
export interface Copy {
  /** Nom du bouton de langue, pour les lecteurs d'écran. */
  langPicker: string
  themeToLight: string
  themeToDark: string

  /** L'accueil : la carte publique et la recherche de borne, avant toute identification. */
  home: {
    title: string
    hint: string
    hasLoan: string
    hasLoanLink: string
  }

  /** Recherche de borne par nom, lieu ou code, classee par distance. */
  recherche: {
    label: string
    placeholder: string
    /** En-tete de la liste quand rien n'est tape et que la position est connue. */
    plusProches: string
    /** En-tete de la liste quand rien n'est tape et que la position est inconnue. */
    toutes: string
    localisation: string
    /** Aucune borne ne correspond a ce qui est tape. */
    aucune: (requete: string) => string
    /** Ouvrir quand meme la page de la borne avec ce qui est tape, pris pour un code. */
    ouvrirCode: (code: string) => string
    /** Borne dont on ne connait pas l'emplacement. */
    sansPosition: string
  }

  kiosk: {
    connecting: string
    deadTitle: string
    deadFallback: string
    retry: string
    opening: string
  }

  identify: {
    title: string
    hint: string
    stayRefLabel: string
    stayRefHelp: string
    lastNameLabel: string
    submit: string
    submitBusy: string
    privacy: string
  }

  choose: {
    title: string
    greeting: (name: string) => string
    stock: (available: number) => string
    available: (n: number) => string
    soldOut: string
    /** Écran dédié quand la borne ne contient plus rien. */
    emptyTitle: string
    emptyHint: string
    emptyAgain: string
    footer: string
    /** Libre-service : la caution d'un article, sur sa tuile — « caution 25 € ». */
    caution: (montant: string) => string
    /** Libre-service : le tarif de l'emprunt, sous le titre. */
    tarif: (montant: string) => string
  }

  /** Page de connexion (libre-service) : Google, ou un lien par e-mail. */
  connexion: {
    title: string
    hint: string
    google: string
    email: string
    emailLabel: string
    emailSubmit: string
    emailBusy: string
    emailSent: (email: string) => string
    /** Le lien a été ouvert sur un autre appareil : l'adresse à confirmer manque. */
    emailMissing: string
    back: string
    busy: string
    nonConfigure: string
    terms: string
  }

  /** Écran d'explication avant d'emprunter en libre-service (décision n°2 du 15/09). */
  libre: {
    title: string
    hint: string
    etapeCompte: string
    etapeCarte: (heures: number) => string
    etapeCaution: (min: string, max: string) => string
    tarifGratuit: string
    tarifPayant: (prix: string) => string
    continuer: string
    /** Le client de l'établissement garde sa porte : le numéro de séjour. */
    sejour: string
    connecte: string
    changerCompte: string
    sessionExpiree: string
  }

  /** Enregistrement de la carte bancaire (libre-service). */
  carteBancaire: {
    title: string
    hint: (heures: number) => string
    submit: string
    busy: string
    /** Mode simulé, sans banque : le bouton dit ce qu'il fait. */
    simulee: string
    simuleeHint: string
    enregistree: (last4: string) => string
    nonConfigure: string
  }

  /** Preuve de présence sans QR : la position du téléphone. */
  presence: {
    demande: string
    refus: string
  }

  opened: {
    title: string
    instruction: string
    seeLoan: string
  }

  blocked: {
    title: string
    hint: string
    cta: string
  }

  loan: {
    loading: string
    noneTitle: string
    noneHint: string
    noneCta: string
    borrowedEyebrow: string
    where: (serial: string, locker: number) => string
    giveBack: string
    giveBackBusy: string
    beforePress: string
    returnedTitle: string
    returnedHint: string
    done: string
  }

  /** Carte publique des bornes — deuxième porte d'entrée, quand le QR n'est pas là. */
  carte: {
    title: string
    hint: string
    chargement: string
    erreur: string
    /** « 3 articles à prendre » : ce qu'on peut emprunter. Jamais confondu avec les casiers libres. */
    aPrendre: (n: number) => string
    /** « 3 casiers libres » : des casiers vides, prêts à recevoir un article rendu. */
    casiersLibres: (n: number) => string
    /** Borne sans aucun article à prendre. */
    vide: string
    /** La carte s'affiche mais la liste des bornes n'a pas repondu. */
    bornesIndispo: string
  }
  /** Accueil « carte d'abord » : la carte, le volet de la borne, la recherche flottante. */
  accueil: {
    /** Nom accessible de la zone de carte. */
    carteAria: string
    rechercheLabel: string
    procheBouton: string
    procheEnCours: string
    procheRefusee: string
    procheIndispo: string
    voirListe: string
    voirCarte: string
    volet: string
    voletAgrandir: string
    voletReduire: string
    /** Le volet et ses trois hauteurs, dit au lecteur d'écran. */
    voletHauteur: { reduit: string; mi: string; plein: string }
    plusProche: string
    toucher: (n: number) => string
    emprunter: string
    planCamping: string
    casiers: string
    articles: string
    aucunArticle: string
    articlesIndispo: string
    chargementArticles: string
    etats: { service: string; bas: string; vide: string; horsligne: string }
    /** « 3 bornes, 12 articles » : un groupe de bornes trop proches pour être séparées. */
    groupe: (bornes: number, articles: number | null) => string
    /** La carte n'a pas pu se charger : les bornes restent atteignables par la liste. */
    secours: string
    aucuneBorne: string
    resultats: string
    fermerRecherche: string
    /** Position de la personne, sur la carte. */
    vous: string
    ouvrirCode: (code: string) => string
  }
  /** Plan du camping : les bornes d'un site, leur état, et le suivi en direct (simulé). */
  plan: {
    title: string
    hint: string
    /** Le mot qui dit que ce qu'on voit n'est pas réel. */
    demo: string
    demoLocal: string
    demoApi: string
    chargement: string
    mapAria: string
    /** « 3 libres » : casiers prêts à recevoir un article. */
    free: (n: number) => string
    /** « 4 à prendre » : articles disponibles. */
    take: (n: number) => string
    status: Record<'online' | 'offline' | 'door_open' | 'low_stock', string>
    casiers: Record<'dispo' | 'sorti' | 'vide' | 'ouvert' | 'maintenance', string>
    scenarioLabel: string
    scenarios: Record<'journee-calme' | 'pic-apres-midi' | 'panne-reseau' | 'non-rendu', string>
    journalTitle: string
    journalVide: string
    evenements: Record<'loan_started' | 'loan_returned' | 'overdue' | 'offline' | 'online' | 'door_open', (serial: string) => string>
    autresSites: string
  }

  /** « Mon emprunt » : où prendre, où rendre, depuis quand. */
  suivi: {
    title: string
    sorti: string
    priseTitle: string
    priseTexte: (serial: string, casier: number) => string
    renduTitle: string
    renduTexte: (serial: string) => string
    casierLibre: (casier: number) => string
    voirPlan: string
    demo: string
  }

  /** Rappel affiché tant que la page d'emprunt est ouverte : ni push, ni compte. */
  rappel: {
    title: string
    texte: (duree: string) => string
    conseil: string
  }

  /** Invitation à installer l'app sur l'écran d'accueil. */
  installer: {
    title: string
    texte: string
    bouton: string
    masquer: string
    iosTitle: string
    iosTexte: string
  }

  notFound: { title: string; hint: string; cta: string }
  crash: { title: string; hint: string; cta: string }

  /** Le mot peint au-dessus du grand numéro. */
  lockerWord: string

  /**
   * Le nom du matériel par famille.
   *
   * En français on garde le libellé saisi par l'exploitant — « Ballon de foot
   * taille 5 » est plus précis que « Ballon ». Dans les trois autres langues on
   * bascule sur ces mots-là : un Néerlandais préfère lire « Voetbal » que le
   * libellé exact d'un article qu'il ne peut pas déchiffrer, et le pictogramme
   * porte déjà la distinction fine.
   */
  items: Record<ItemKind, string>

  /** Les codes d'erreur du serveur, traduits. Le serveur n'envoie que le code. */
  errors: Record<string, string>
  errorFallback: string
}
