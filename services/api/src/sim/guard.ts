/**
 * Garde-fou du serveur de démonstration (`SIM_DEMO_SERVER=1`).
 *
 * Le simulateur est refusé en production : une variable oubliée ne doit pas
 * exposer des routes factices sur la vraie API. Un service de démonstration
 * séparé (même image Docker, donc NODE_ENV=production) a pourtant besoin de le
 * monter. Ce module décide si ce service est *vraiment* une démo : il ne
 * l'autorise que si rien, dans son environnement, ne le relie à des données
 * ou à des services réels. Dès qu'un seul critère échoue, le démarrage est
 * refusé (cf. config/env.ts), et le simulateur reste éteint (cf. app.ts).
 *
 * Fichier pur : aucun import de la configuration, testable sans base.
 */
import { z } from 'zod'

export type EnvRecord = Readonly<Record<string, string | undefined>>

const Flag = z.union([z.literal('true'), z.literal('false'), z.literal('1'), z.literal('0')])

/** Lit un drapeau 0/1/true/false. Toute autre valeur (y compris vide) vaut faux. */
export function isFlagOn(value: string | undefined): boolean {
  const parsed = Flag.safeParse(value)
  return parsed.success && (parsed.data === 'true' || parsed.data === '1')
}

/** Secrets et accès qui n'ont rien à faire sur un service de démonstration. */
export const FORBIDDEN_DEMO_VARIABLES = [
  'STRIPE_SECRET_KEY',
  'STRIPE_WEBHOOK_SECRET',
  'STRIPE_CONNECT_WEBHOOK_SECRET',
  'FIREBASE_SERVICE_ACCOUNT_KEY',
  'RESEND_API_KEY',
  'MQTT_USERNAME',
  'MQTT_PASSWORD',
  'VAPID_PRIVATE_KEY',
  'EXPO_ACCESS_TOKEN',
] as const

/** Origines des vraies applications : la démo ne doit jamais leur répondre. */
export const PRODUCTION_ORIGINS = [
  'https://sportlocker.fr',
  'https://www.sportlocker.fr',
  'https://app.sportlocker.fr',
  'https://ops.sportlocker.fr',
  'https://espace.sportlocker.fr',
] as const

/**
 * Un hôte « hors service » : boucle locale ou domaine réservé `.invalid`
 * (RFC 2606), qui ne résout jamais. C'est la seule valeur admise pour la base,
 * Redis et le broker MQTT d'une démo, qui n'en utilise aucun.
 */
export function isOfflineHost(hostname: string): boolean {
  const h = hostname.toLowerCase().replace(/^\[|\]$/g, '')
  return h === 'localhost' || h === '127.0.0.1' || h === '::1' || h.endsWith('.invalid') || h.endsWith('.localhost')
}

function checkOfflineUrl(name: string, raw: string | undefined, required: boolean, reasons: string[]): void {
  if (raw === undefined || raw === '') {
    if (required) reasons.push(`${name} absent`)
    return
  }
  let host: string
  try {
    host = new URL(raw).hostname
  } catch {
    reasons.push(`${name} illisible`)
    return
  }
  if (!isOfflineHost(host)) {
    reasons.push(`${name} pointe un hôte réel (${host}) : une démo ne se connecte à aucune base ni service`)
  }
}

export interface SimDemoVerdict {
  /** Le service se déclare serveur de démonstration (SIM_DEMO_SERVER). */
  requested: boolean
  /** Il s'est déclaré démo ET aucun critère n'a échoué. */
  allowed: boolean
  /** Raisons du refus, vide si autorisé ou non demandé. */
  reasons: string[]
}

/**
 * Évalue l'environnement d'un service qui demande à être serveur de démo.
 *
 * Critères (tous obligatoires) :
 *   1. SIM_FLEET est activé ;
 *   2. DATABASE_URL, REDIS_URL et MQTT_URL (si posées) visent la boucle locale
 *      ou un domaine `.invalid` — jamais une vraie base ;
 *   3. aucun secret de la liste `FORBIDDEN_DEMO_VARIABLES` n'est posé ;
 *   4. PAYMENTS_PROVIDER n'est pas `stripe` ;
 *   5. CORS_ALLOWED_ORIGINS est renseigné, sans joker ni origine de production.
 */
export function evaluateSimDemoGuard(env: EnvRecord): SimDemoVerdict {
  const requested = isFlagOn(env.SIM_DEMO_SERVER)
  if (!requested) return { requested: false, allowed: false, reasons: [] }

  const reasons: string[] = []

  if (!isFlagOn(env.SIM_FLEET)) reasons.push('SIM_FLEET doit être activé')

  checkOfflineUrl('DATABASE_URL', env.DATABASE_URL, true, reasons)
  checkOfflineUrl('REDIS_URL', env.REDIS_URL, false, reasons)
  checkOfflineUrl('MQTT_URL', env.MQTT_URL, false, reasons)

  for (const name of FORBIDDEN_DEMO_VARIABLES) {
    const value = env[name]
    if (value !== undefined && value !== '') reasons.push(`${name} est posé : aucun secret réel sur une démo`)
  }

  if (env.PAYMENTS_PROVIDER === 'stripe') reasons.push('PAYMENTS_PROVIDER=stripe est interdit sur une démo')

  const origins = (env.CORS_ALLOWED_ORIGINS ?? '').split(',').map((o) => o.trim().replace(/\/+$/, '')).filter(Boolean)
  if (origins.length === 0) {
    reasons.push('CORS_ALLOWED_ORIGINS vide : liste les origines de l’app de démonstration')
  }
  for (const origin of origins) {
    if (origin === '*') reasons.push('CORS_ALLOWED_ORIGINS contient un joker')
    else if ((PRODUCTION_ORIGINS as readonly string[]).includes(origin.toLowerCase())) {
      reasons.push(`CORS_ALLOWED_ORIGINS contient l’origine de production ${origin}`)
    }
  }

  return { requested: true, allowed: reasons.length === 0, reasons }
}

/** Vrai seulement si le service est un serveur de démonstration valide. */
export function isSimDemoServer(env: EnvRecord): boolean {
  return evaluateSimDemoGuard(env).allowed
}
