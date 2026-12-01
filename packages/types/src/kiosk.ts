import { z } from 'zod'

/**
 * Contrat du parcours vacancier — source unique, partagée par les deux bouts.
 *
 * L'API (`services/api/src/routes/kiosk.ts`) valide ses réponses avec ces
 * schémas, l'app (`apps/citizen/src/lib/contract.ts`) valide ce qu'elle reçoit
 * avec les mêmes. Tant que les deux les importent d'ici, une réponse que l'app
 * ne sait pas lire ne peut plus passer les tests du serveur.
 *
 * C'est le seul endroit du produit où un client final tape quelque chose. Le
 * contrat est donc volontairement minuscule : cinq appels, aucun compte, aucun
 * paiement, aucun prix. Cf. docs/API-VACANCIER.md.
 */

/**
 * Pictogramme affiché par l'app. Il ne pilote que le dessin, jamais une règle
 * métier : un type inconnu tombe sur `autre` et reste empruntable.
 *
 * Les trois ballons ont leur propre motif parce que dans un casier de camping
 * ils coexistent — un glyphe unique obligerait à lire le libellé pour les
 * distinguer, ce qu'on ne fait pas à bout de bras en plein soleil.
 *
 * Les raquettes suivent la même règle depuis septembre 2026, et pour une raison
 * qui s'est vue à l'écran : hors du français, l'app remplace le libellé de
 * l'exploitant par le mot générique du `kind`. Tant que ping-pong, badminton et
 * raquettes de plage partageaient `raquette`, un vacancier néerlandais voyait
 * trois tuiles identiques intitulées « Racket », avec le même dessin — soit
 * exactement ce que les quatre langues étaient censées éviter. `raquette` reste
 * le repli pour une raquette qu'on n'a pas su nommer.
 */
export const ItemKind = z.enum([
  'ballon',
  'basket',
  'volley',
  'pingpong',
  'badminton',
  'tennis',
  'raquette',
  'disque',
  'plot',
  'corde',
  'boule',
  'autre',
])
export type ItemKind = z.infer<typeof ItemKind>

export const AvailableItem = z.object({
  itemTypeId: z.string(),
  label: z.string(),
  /** Exemplaires présents dans la borne. À 0 l'article reste affiché, mais grisé. */
  available: z.number().int().min(0),
  kind: ItemKind,
  /**
   * Caution débitée si l'article ne revient pas, en centimes. Ne concerne que
   * le libre-service (régime « ouvert ») ; sous le régime « clients », c'est
   * la caution que le camping détient déjà qui garantit, et l'app ne l'affiche
   * pas.
   */
  cautionCents: z.number().int().min(0),
})
export type AvailableItem = z.infer<typeof AvailableItem>

/**
 * Qui peut emprunter sur cette borne — décision de l'établissement (15/09).
 *   clients : ses clients seulement, avec leur numéro de séjour.
 *   ouvert  : n'importe qui, avec un compte et une carte enregistrée.
 */
export const AccessRegime = z.enum(['clients', 'ouvert'])
export type AccessRegime = z.infer<typeof AccessRegime>

export const Kiosk = z.object({
  serial: z.string(),
  siteName: z.string(),
  regime: AccessRegime,
  /** Ce que coûte un emprunt en libre-service, en centimes. 0 = gratuit. */
  feeCents: z.number().int().min(0),
  /** Heures entre l'emprunt et le débit automatique de la caution. */
  chargeDelayHours: z.number().int().positive(),
  items: z.array(AvailableItem),
})
export type Kiosk = z.infer<typeof Kiosk>

export const Loan = z.object({
  id: z.string(),
  itemLabel: z.string(),
  kind: ItemKind,
  /**
   * Le numéro peint sur la porte, pas la position en base. Les casiers sont
   * stockés en 0..N-1 et étiquetés 1..N sur la machine ; c'est la seule
   * information que le vacancier doit retenir.
   */
  lockerNumber: z.number().int().positive(),
  borrowedAt: z.string(),
  serial: z.string(),
  siteName: z.string(),
})
export type Loan = z.infer<typeof Loan>

export const Identity = z.object({
  /** Jeton opaque de courte durée, lié au séjour et à la borne. */
  stayId: z.string(),
  guestName: z.string(),
  /** Renseigné si le séjour a déjà un article dehors — l'app propose de rendre. */
  activeLoan: Loan.nullable(),
})
export type Identity = z.infer<typeof Identity>

export const ReturnResult = z.object({
  lockerNumber: z.number().int().positive(),
})
export type ReturnResult = z.infer<typeof ReturnResult>

// ─── Libre-service (décisions du 15 et du 18/09) ───────────────────────────

/** La carte enregistrée, telle qu'on l'affiche : jamais le numéro. */
export const Carte = z.object({
  brand: z.string(),
  last4: z.string().length(4),
})
export type Carte = z.infer<typeof Carte>

/** Le compte du vacancier connecté, vu depuis la borne. */
export const Compte = z.object({
  email: z.string(),
  displayName: z.string().nullable(),
  carte: Carte.nullable(),
  /** Renseigné si le compte a déjà un article dehors — l'app propose de rendre. */
  activeLoan: Loan.nullable(),
})
export type Compte = z.infer<typeof Compte>

/** Ce qu'il faut pour enregistrer une carte : un SetupIntent Stripe côté client. */
export const CarteASaisir = z.object({
  provider: z.enum(['stripe', 'simulate']),
  setupIntentId: z.string(),
  /** Nul en mode simulé : il n'y a pas d'étape bancaire. */
  clientSecret: z.string().nullable(),
})
export type CarteASaisir = z.infer<typeof CarteASaisir>

/**
 * Comment on prouve qu'on est devant la borne sans numéro de séjour.
 *   qrSecret : le secret imprimé dans le QR code de la borne — une URL se
 *              devine, un QR non ;
 *   position : à défaut, la position du téléphone, à moins de 150 m.
 */
export const PreuvePresence = z.object({
  qrSecret: z.string().min(8).max(64).optional(),
  position: z
    .object({
      latitude: z.number().min(-90).max(90),
      longitude: z.number().min(-180).max(180),
      /** Rayon d'incertitude annoncé par le téléphone, en mètres. */
      precision: z.number().min(0).optional(),
    })
    .optional(),
})
export type PreuvePresence = z.infer<typeof PreuvePresence>

/** Rayon accepté pour la preuve par position, en mètres. */
export const RAYON_PRESENCE_M = 150

/**
 * Codes d'erreur du contrat. Le serveur ne renvoie jamais de message
 * utilisateur — seulement un de ces codes, dans `{ "error": "<code>" }`. Les
 * libellés français vivent dans l'app, ce qui évite d'avoir deux endroits où
 * corriger une tournure.
 */
export const KIOSK_ERROR_CODES = [
  'kiosk_not_found',
  'stay_not_found',
  'item_unavailable',
  'loan_already_active',
  'loan_not_found',
  'locker_stuck',
  'no_free_locker',
  // Libre-service
  'account_required',   // pas de séjour et pas de compte connecté
  'regime_clients',     // l'établissement réserve ses bornes à ses clients
  'card_required',      // compte sans carte enregistrée
  'card_not_saved',     // l'enregistrement de la carte n'a pas abouti
  'presence_required',  // ni QR ni position à moins de 150 m
  'payment_failed',     // le tarif de l'emprunt n'a pas pu être encaissé
  'payment_unavailable', // tarif fixé mais aucun compte Stripe pour l'encaisser
] as const
export type KioskErrorCode = typeof KIOSK_ERROR_CODES[number]

/**
 * Signature du client, implémentée par le vrai HTTP comme par le mode démo.
 *
 * Les cinq premiers appels sont le parcours par séjour, inchangé. Les quatre
 * suivants sont le libre-service : ils supposent un compte connecté (jeton de
 * session en `Authorization`), et `borrowAsUser` remplace `borrow` quand le
 * régime de l'établissement est « ouvert ».
 */
export interface VacancierApi {
  getKiosk(serial: string): Promise<Kiosk>
  identify(serial: string, stayRef: string, lastName: string): Promise<Identity>
  borrow(serial: string, stayId: string, itemTypeId: string): Promise<Loan>
  getLoan(loanId: string): Promise<Loan>
  returnLoan(loanId: string): Promise<ReturnResult>

  getCompte(): Promise<Compte>
  demanderCarte(): Promise<CarteASaisir>
  confirmerCarte(setupIntentId: string): Promise<Carte>
  borrowAsUser(serial: string, itemTypeId: string, preuve: PreuvePresence): Promise<Loan>
}
