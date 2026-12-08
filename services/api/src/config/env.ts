import { z } from 'zod'
import { parseCorsAllowedOrigins, validateProductionAllowedOrigins } from '../lib/cors.js'
import { evaluateSimDemoGuard } from '../sim/guard.js'

const EnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  API_PORT: z.coerce.number().int().positive().default(3000),
  API_HOST: z.string().default('0.0.0.0'),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace']).default('info'),

  DATABASE_URL: z.string().url(),
  REDIS_URL: z.string().url().default('redis://localhost:6379'),

  MQTT_URL: z.string().default('mqtt://localhost:1883'),
  MQTT_USERNAME: z.string().optional(),
  MQTT_PASSWORD: z.string().optional(),
  // Chemin du CA cert pour valider le broker en TLS (`mqtts://`).
  // Sur Railway, le cert public EMQX est bundlé dans l'image à
  // `/app/emqxsl-ca.crt` (cf. Dockerfile). Si `MQTT_URL=mqtts://…` sans CA,
  // le boot du subscriber échoue plutôt que d'accepter un cert non vérifié —
  // un MITM sur le canal pourrait sinon injecter des events forgés en DB.
  MQTT_CA_CERT_PATH: z.string().optional(),
  // Active le plugin mqtt-subscriber au boot. Désactivable pour les tests
  // d'intégration qui n'ont pas de broker, ou en local quand on veut couper
  // le bruit. Default `true` sauf `NODE_ENV=test`.
  MQTT_SUBSCRIBER_ENABLED: z
    .union([z.literal('true'), z.literal('false'), z.literal('1'), z.literal('0')])
    .optional()
    .transform((v) => (v === undefined ? undefined : v === 'true' || v === '1')),

  // Active le rate-limit global @fastify/rate-limit (100 req/min/IP, skip
  // pour utilisateurs authentifiés et webhooks). Désactivé en tests pour ne
  // pas faire échouer les suites qui spamment plusieurs centaines de requêtes
  // en quelques secondes. Default `true` sauf `NODE_ENV=test`.
  RATE_LIMIT_ENABLED: z
    .union([z.literal('true'), z.literal('false'), z.literal('1'), z.literal('0')])
    .optional()
    .transform((v) => (v === undefined ? undefined : v === 'true' || v === '1')),

  JWT_SESSION_SECRET: z.string().min(32),
  JWT_DEVICE_SECRET: z.string().min(32),

  FIREBASE_PROJECT_ID: z.string().optional(),
  FIREBASE_SERVICE_ACCOUNT_KEY: z.string().optional(),

  STRIPE_SECRET_KEY: z.string().optional(),
  STRIPE_WEBHOOK_SECRET: z.string().optional(),
  // Secret de signature dédié à l'endpoint webhook Stripe CONNECT
  // (/v1/webhooks/stripe → account.updated). Stripe attribue un `whsec_…`
  // DISTINCT par endpoint : si tu enregistres deux endpoints dans le dashboard
  // Stripe (un pour les paiements, un pour Connect), chacun a son propre secret.
  // Optionnel : si absent, on retombe sur STRIPE_WEBHOOK_SECRET (endpoint unique
  // ou config legacy) → aucune régression.
  STRIPE_CONNECT_WEBHOOK_SECRET: z.string().optional(),
  // Clé publishable Stripe (pk_test_… / pk_live_…). Exposée au client via
  // NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY côté PWA — déclarée ici uniquement pour
  // documentation/validation, l'API ne s'en sert pas directement.
  STRIPE_PUBLISHABLE_KEY: z.string().optional(),
  // Provider de paiement. `simulate` (défaut) = aucun appel Stripe, le paiement
  // auto-réussit (dev offline, même esprit que les routes /v1/dev). `stripe` =
  // vraie API Stripe (clés requises, cf. garde-fou boot plus bas).
  PAYMENTS_PROVIDER: z.enum(['stripe', 'simulate']).default('simulate'),
  // Délai (minutes) au-delà duquel une résa `pending_payment` impayée est
  // expirée par le cron, libérant le slot/item.
  PAYMENT_TTL_MINUTES: z.coerce.number().int().positive().default(15),

  // Pénalité de trust_score appliquée par le cron detect-overdue à chaque
  // réservation qui passe `overdue` (retour non rendu dans les temps).
  // Bornée 0..100 ; le score résultant est clampé à 0 côté SQL (la colonne a
  // un CHECK trust_score BETWEEN 0 AND 100). Mettre à 0 désactive la pénalité
  // sans toucher au code.
  OVERDUE_TRUST_PENALTY: z.coerce.number().int().min(0).max(100).default(10),

  EXPO_ACCESS_TOKEN: z.string().optional(),

  // Resend — e-mails transactionnels brandés (reset password, etc.).
  // Clé créée sur resend.com → API Keys. Si absente, les routes d'e-mail
  // répondent quand même 200 mais loggent un warning (aucun envoi).
  RESEND_API_KEY: z.string().optional(),
  // Expéditeur des e-mails (RFC 5322 : "Nom <adresse@domaine>"). Le domaine
  // DOIT être vérifié dans Resend (SPF/DKIM) sinon l'envoi est rejeté.
  EMAIL_FROM: z.string().default('SportLocker <noreply@sportlocker.fr>'),

  // Web Push VAPID — clé de signature + identité du push agent.
  // Génération : `npx web-push generate-vapid-keys` puis copier les valeurs
  // dans les env Railway. Si absentes, l'API démarre quand même mais les
  // routes /v1/push-subscriptions renvoient 503 (pas d'envoi possible).
  // Subject : URL ou mailto: identifiant l'expéditeur des notifs (RFC 8292).
  VAPID_PUBLIC_KEY: z.string().optional(),
  VAPID_PRIVATE_KEY: z.string().optional(),
  VAPID_SUBJECT: z.string().default('mailto:contact@sportlocker.fr'),

  // Base URL utilisée pour construire les inviteUrl envoyés aux admins tenant.
  // Ex : https://app.sportlocker.fr → inviteUrl = https://app.sportlocker.fr/accept-invite?token=...
  DASHBOARD_INVITE_BASE_URL: z.string().url().default('http://localhost:3001'),

  // Base URL de la PWA citoyenne — sert de `continueUrl` aux liens de connexion
  // magic-link (`/v1/auth/signin-link`). Ex : https://app.sportlocker.fr →
  // le lien Firebase ramène l'utilisateur sur https://app.sportlocker.fr/login
  // où `signInWithEmailLink` finalise la connexion. URL contrôlée côté serveur
  // (et non fournie par le client) pour éviter qu'on détourne l'endpoint afin
  // d'envoyer des liens de connexion valides pointant vers un domaine tiers.
  CITIZEN_APP_BASE_URL: z.string().url().default('http://localhost:3002'),

  // Sentry — observability. Si SENTRY_DSN absent, le SDK reste no-op silencieux.
  // Plan free : 5k errors + 10k perf events/mois.
  SENTRY_DSN: z.string().url().optional(),
  SENTRY_TRACES_SAMPLE_RATE: z.coerce.number().min(0).max(1).default(0.1),

  // CORS — whitelist explicite des Origin acceptés (CSV). Voir docs/SECURITY.md §9 item #4.
  // En dev, autorise dashboard (:3001) + citizen (:3002). En prod, doit lister les
  // vraies URLs publiques (ex: https://app.sportlocker.fr,https://espace.sportlocker.fr).
  // Les requêtes sans header Origin (mobile native, curl) sont toujours autorisées.
  CORS_ALLOWED_ORIGINS: z.string().default('http://localhost:3001,http://localhost:3002'),

  // Simulateur de parc (docs/SIMULATEUR.md). SIM_FLEET=1 monte /v1/sim et remplace
  // /v1/kiosk par une version qui parle à des bornes fictives, sans base ni MQTT.
  // Ignoré en production, quoi qu'on y mette.
  SIM_FLEET: z
    .union([z.literal('true'), z.literal('false'), z.literal('1'), z.literal('0')])
    .optional()
    .transform((v) => (v === undefined ? undefined : v === 'true' || v === '1')),
  // Serveur de démonstration : service Railway séparé qui monte le simulateur même
  // avec NODE_ENV=production, sans base ni secret réel. Refusé au boot si le
  // garde-fou (sim/guard.ts, docs/SIMULATEUR.md) trouve le moindre lien avec du réel.
  SIM_DEMO_SERVER: z
    .union([z.literal('true'), z.literal('false'), z.literal('1'), z.literal('0'), z.literal('')])
    .optional()
    .transform((v) => (v === undefined || v === '' ? undefined : v === 'true' || v === '1')),
  // Secondes simulées par seconde réelle : 1 = temps réel, 60 = une heure en une minute.
  SIM_SPEED: z.coerce.number().min(1).max(3600).default(1),
  SIM_SEED: z.coerce.number().int().default(20261208),
  // Âge, en minutes simulées, d'un emprunt non rendu pour être signalé « overdue ».
  SIM_OVERDUE_MIN: z.coerce.number().int().min(1).default(120),
})

export type Env = z.infer<typeof EnvSchema>

const parsed = EnvSchema.safeParse(process.env)
if (!parsed.success) {
  console.error('Invalid environment variables:', parsed.error.flatten().fieldErrors)
  process.exit(1)
}

const env: Env = parsed.data

// Garde-fou du serveur de démonstration : si le service se déclare démo, tout
// l'environnement doit le confirmer, sinon on refuse de démarrer plutôt que de
// laisser une vraie base derrière des routes factices (ou l'inverse).
const demoVerdict = evaluateSimDemoGuard(process.env)
if (demoVerdict.requested && !demoVerdict.allowed) {
  console.error(
    `[boot] SIM_DEMO_SERVER=1 refusé : ${demoVerdict.reasons.join(' ; ')}. ` +
    `Un serveur de démonstration n'a ni base, ni secret, ni origine de production (docs/SIMULATEUR.md).`,
  )
  process.exit(1)
}

// Garde-fou : si on est en prod et que DASHBOARD_INVITE_BASE_URL pointe sur
// localhost, refuser le boot. Sinon les invitations envoyées aux mairies
// auront un lien `http://localhost:3001/accept-invite?...` injouable depuis
// leur navigateur — ce qui est exactement ce qui s'est passé avant ce fix.
//
// En dev/test on accepte localhost (c'est le cas nominal).
if (env.NODE_ENV === 'production' && !demoVerdict.allowed) {
  const isLoopback = (url: string) =>
    url.includes('localhost') || url.includes('127.0.0.1') || url.includes('0.0.0.0')

  if (isLoopback(env.DASHBOARD_INVITE_BASE_URL)) {
    console.error(
      `[boot] DASHBOARD_INVITE_BASE_URL="${env.DASHBOARD_INVITE_BASE_URL}" est un loopback alors que NODE_ENV=production. ` +
      `Les invitations admin tenant généreront des liens injouables. ` +
      `Pose la vraie URL publique du dashboard (ex: https://app.sportlocker.fr) sur Railway → @sportlocker/api → Variables.`,
    )
    process.exit(1)
  }

  if (isLoopback(env.CITIZEN_APP_BASE_URL)) {
    console.error(
      `[boot] CITIZEN_APP_BASE_URL="${env.CITIZEN_APP_BASE_URL}" est un loopback alors que NODE_ENV=production. ` +
      `Les liens de connexion magic-link citoyens ramèneraient vers localhost (injouables). ` +
      `Pose la vraie URL publique de la PWA (ex: https://app.sportlocker.fr) sur Railway → @sportlocker/api → Variables.`,
    )
    process.exit(1)
  }

  // Même logique que ci-dessus mais pour la whitelist CORS : si elle est vide
  // ou ne contient que du loopback en prod, l'API serait soit ouverte aux quatre
  // vents, soit injoignable depuis le vrai dashboard. On crash bruyamment au boot.
  const allowed = parseCorsAllowedOrigins(env.CORS_ALLOWED_ORIGINS)
  const reasons = validateProductionAllowedOrigins(allowed)
  if (reasons.length > 0) {
    console.error(
      `[boot] CORS_ALLOWED_ORIGINS="${env.CORS_ALLOWED_ORIGINS}" invalide en production (${reasons.join(', ')}). ` +
      `Pose la liste des Origin publiques (ex: https://app.sportlocker.fr,https://espace.sportlocker.fr) ` +
      `sur Railway → @sportlocker/api → Variables.`,
    )
    process.exit(1)
  }
}

// Garde-fou : si PAYMENTS_PROVIDER=stripe, les clés Stripe (secret + webhook)
// sont obligatoires. Sinon l'API démarrerait avec un provider stripe incapable
// de créer un PaymentIntent ou de vérifier les webhooks — les citoyens
// resteraient bloqués en `pending_payment`. On échoue au boot plutôt que de
// laisser passer une config silencieusement cassée.
if (env.PAYMENTS_PROVIDER === 'stripe') {
  const missing: string[] = []
  if (!env.STRIPE_SECRET_KEY) missing.push('STRIPE_SECRET_KEY')
  if (!env.STRIPE_WEBHOOK_SECRET) missing.push('STRIPE_WEBHOOK_SECRET')
  if (missing.length > 0) {
    console.error(
      `[boot] PAYMENTS_PROVIDER=stripe mais ${missing.join(', ')} manquant(s). ` +
      `Pose ces variables sur Railway → @sportlocker/api → Variables, ` +
      `ou bascule PAYMENTS_PROVIDER=simulate pour le dev offline.`,
    )
    process.exit(1)
  }
}

export { env }
