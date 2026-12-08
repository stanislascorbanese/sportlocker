import { z } from 'zod'

/**
 * Forme du parc de bornes, telle que l'API simulée la sert.
 *
 * Contrat (agent « simulateur », services/api) :
 *   GET  /v1/sim/fleet     → Parc
 *   GET  /v1/sim/stream    → évènements SSE, un `Evenement` par message
 *   POST /v1/sim/scenario  → { name: Scenario }
 *
 * Le simulateur local de l'app (`simulateur.ts`) produit exactement les mêmes
 * formes : l'écran ne sait pas d'où viennent les points qui bougent.
 */

export const EtatBorne = z.enum(['online', 'offline', 'door_open', 'low_stock'])
export type EtatBorne = z.infer<typeof EtatBorne>

export const EtatCasier = z.enum(['idle', 'active', 'returning', 'maintenance'])
export type EtatCasier = z.infer<typeof EtatCasier>

export const Casier = z.object({
  n: z.number().int().min(1),
  state: EtatCasier,
  /** Le type de matériel rangé dedans, ou null si le casier est vide. */
  kind: z.string().nullable(),
})
export type Casier = z.infer<typeof Casier>

export const BorneParc = z.object({
  serial: z.string(),
  status: EtatBorne,
  available: z.number().int().min(0),
  lastSeen: z.string(),
  lockers: z.array(Casier),
})
export type BorneParc = z.infer<typeof BorneParc>

export const SiteParc = z.object({
  id: z.string(),
  name: z.string(),
  lat: z.number(),
  lng: z.number(),
  kiosks: z.array(BorneParc),
})
export type SiteParc = z.infer<typeof SiteParc>

export const Parc = z.object({
  updatedAt: z.string(),
  sites: z.array(SiteParc),
})
export type Parc = z.infer<typeof Parc>

export const TypeEvenement = z.enum([
  'loan_started',
  'loan_returned',
  'overdue',
  'offline',
  'online',
  'door_open',
])
export type TypeEvenement = z.infer<typeof TypeEvenement>

export const Evenement = z.object({
  type: TypeEvenement,
  serial: z.string(),
  locker: z.number().int().min(1).nullable().optional(),
  at: z.string(),
  kind: z.string().nullable().optional(),
})
export type Evenement = z.infer<typeof Evenement>

export const SCENARIOS = ['journee-calme', 'pic-apres-midi', 'panne-reseau', 'non-rendu'] as const
export type Scenario = (typeof SCENARIOS)[number]

/** D'où viennent les données affichées : l'API simulée ou le simulateur local. */
export type Source = 'api' | 'local'

/** Une alerte à traiter par l'exploitant, déduite de l'état du parc. */
export type TypeAlerte = 'offline' | 'door_open' | 'overdue' | 'low_stock'
