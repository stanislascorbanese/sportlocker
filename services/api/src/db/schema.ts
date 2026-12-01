/**
 * Schéma Drizzle ORM — miroir TypeScript du schéma SQL.
 *
 * Source de vérité : ../../../database/schema.sql
 * Toute modification ici DOIT être suivie de `pnpm db:generate` puis
 * d'une mise à jour manuelle de schema.sql pour rester cohérent.
 */
import {
  pgTable, pgEnum, uuid, varchar, text, integer, smallint, bigserial,
  boolean, timestamp, date, jsonb, numeric, doublePrecision, uniqueIndex, index,
} from 'drizzle-orm/pg-core'
import { relations, sql } from 'drizzle-orm'

// ─── Enums ─────────────────────────────────────────────────────────────────

// citizen : utilisateur app mobile
// admin : responsable d'une commune (scoping commune_id obligatoire — cf. migration 0004)
// super_admin : équipe SportLocker (bypass scoping)
// operator : DEPRECATED (migration 0004) — conservé pour compat enum Postgres
export const userRole = pgEnum('user_role', ['citizen', 'operator', 'admin', 'super_admin'])
export const distributorStatus = pgEnum('distributor_status', [
  'online', 'offline', 'maintenance', 'decommissioned',
])
export const lockerState = pgEnum('locker_state', [
  'idle', 'reserved', 'active', 'returning', 'fault',
])
export const itemCondition = pgEnum('item_condition', [
  'new', 'good', 'worn', 'damaged', 'lost',
])
export const reservationStatus = pgEnum('reservation_status', [
  'pending_payment', 'scheduled', 'pending', 'active', 'returned', 'overdue', 'cancelled', 'expired',
])
export const paymentStatus = pgEnum('payment_status', [
  'pending', 'succeeded', 'failed', 'cancelled', 'refunded',
])
export const lockerEventType = pgEnum('locker_event_type', [
  'reserved', 'opened', 'closed', 'returned',
  'expired', 'cancelled', 'fault', 'maintenance', 'extended',
])
export const maintenanceStatus = pgEnum('maintenance_status', [
  'open', 'in_progress', 'resolved', 'wontfix',
])
export const notificationChannel = pgEnum('notification_channel', ['push', 'email', 'sms'])

// Libre-service (migration 0022).
// clients : seuls les clients de l'établissement empruntent, avec leur numéro
//           de séjour — le régime historique, et le défaut.
// ouvert  : n'importe qui, avec un compte et une carte enregistrée.
export const accessRegime = pgEnum('access_regime', ['clients', 'ouvert'])
export const loanChargeStatus = pgEnum('loan_charge_status', [
  'none', 'scheduled', 'reminded', 'charged', 'failed', 'waived',
])
export const presenceProof = pgEnum('presence_proof', ['stay', 'qr', 'position'])

// ─── Tables ────────────────────────────────────────────────────────────────

export const communes = pgTable('communes', {
  id: uuid('id').primaryKey().defaultRandom(),
  inseeCode: varchar('insee_code', { length: 5 }).notNull().unique(),
  name: varchar('name', { length: 120 }).notNull(),
  postalCode: varchar('postal_code', { length: 5 }).notNull(),
  department: varchar('department', { length: 3 }).notNull(),
  region: varchar('region', { length: 60 }).notNull(),
  population: integer('population'),
  contractStart: date('contract_start'),
  contractEnd: date('contract_end'),
  monthlyFeeCents: integer('monthly_fee_cents').notNull().default(0),
  contactEmail: varchar('contact_email', { length: 180 }),
  contactPhone: varchar('contact_phone', { length: 20 }),
  // Stripe Connect Express (migration 0013) — onboarding tenant + reversement 75/25.
  stripeConnectAccountId: varchar('stripe_connect_account_id', { length: 255 }),
  stripeConnectChargesEnabled: boolean('stripe_connect_charges_enabled').notNull().default(false),
  stripeConnectPayoutsEnabled: boolean('stripe_connect_payouts_enabled').notNull().default(false),
  stripeConnectOnboardedAt: timestamp('stripe_connect_onboarded_at', { withTimezone: true }),
  // Libre-service (migration 0022) : qui peut emprunter, au bout de combien
  // d'heures la caution est débitée, et ce que coûte un emprunt (0 = gratuit).
  accessRegime: accessRegime('access_regime').notNull().default('clients'),
  chargeDelayHours: smallint('charge_delay_hours').notNull().default(24),
  loanFeeCents: integer('loan_fee_cents').notNull().default(0),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})

export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  firebaseUid: varchar('firebase_uid', { length: 128 }).notNull().unique(),
  email: varchar('email', { length: 180 }).notNull().unique(),
  displayName: varchar('display_name', { length: 120 }),
  phone: varchar('phone', { length: 20 }),
  role: userRole('role').notNull().default('citizen'),
  communeId: uuid('commune_id').references(() => communes.id, { onDelete: 'set null' }),
  trustScore: smallint('trust_score').notNull().default(100),
  totalReservations: integer('total_reservations').notNull().default(0),
  // Préférence push (migration 0011) : délai du rappel slot-reminder en min.
  reminderMinutesBefore: integer('reminder_minutes_before').notNull().default(15),
  isBanned: boolean('is_banned').notNull().default(false),
  bannedReason: text('banned_reason'),
  lastActiveAt: timestamp('last_active_at', { withTimezone: true }),
  gdprDeleteRequestedAt: timestamp('gdpr_delete_requested_at', { withTimezone: true }),
  gdprDeletedAt: timestamp('gdpr_deleted_at', { withTimezone: true }),
  // Carte enregistrée pour la caution du libre-service (migration 0022) :
  // jamais le numéro, seulement de quoi l'afficher et de quoi débiter.
  stripeCustomerId: varchar('stripe_customer_id', { length: 255 }),
  stripePaymentMethodId: varchar('stripe_payment_method_id', { length: 255 }),
  cardBrand: varchar('card_brand', { length: 20 }),
  cardLast4: varchar('card_last4', { length: 4 }),
  cardSavedAt: timestamp('card_saved_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => ({
  byRole: index('idx_users_role').on(t.role),
  byCommune: index('idx_users_commune_id').on(t.communeId),
}))

export const adminInvites = pgTable('admin_invites', {
  token: text('token').primaryKey(),
  email: varchar('email', { length: 180 }).notNull(),
  communeId: uuid('commune_id').notNull().references(() => communes.id, { onDelete: 'cascade' }),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  acceptedAt: timestamp('accepted_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => ({
  byEmail: index('idx_admin_invites_email').on(t.email),
  byCommune: index('idx_admin_invites_commune_id').on(t.communeId),
}))

export const distributors = pgTable('distributors', {
  id: uuid('id').primaryKey().defaultRandom(),
  serialNumber: varchar('serial_number', { length: 40 }).notNull().unique(),
  communeId: uuid('commune_id').notNull().references(() => communes.id, { onDelete: 'restrict' }),
  name: varchar('name', { length: 120 }).notNull(),
  // Postgres vanilla (sans PostGIS) → deux colonnes scalaires.
  // Voir migration 0003_distributors_latlng.sql.
  latitude: doublePrecision('latitude'),
  longitude: doublePrecision('longitude'),
  addressLine: varchar('address_line', { length: 200 }),
  status: distributorStatus('status').notNull().default('offline'),
  firmwareVersion: varchar('firmware_version', { length: 20 }),
  balenaUuid: varchar('balena_uuid', { length: 64 }),
  installedAt: date('installed_at'),
  lastSeenAt: timestamp('last_seen_at', { withTimezone: true }),
  lockerCount: smallint('locker_count').notNull(),
  // Imprimé dans le QR code de la borne (migration 0022) : prouve qu'on est
  // devant la machine sans demander la position.
  qrSecret: varchar('qr_secret', { length: 32 }).notNull()
    .default(sql`replace(gen_random_uuid()::text, '-', '')`),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => ({
  byCommune: index('idx_distributors_commune').on(t.communeId),
  byStatus: index('idx_distributors_status').on(t.status),
}))

export const itemTypes = pgTable('item_types', {
  id: uuid('id').primaryKey().defaultRandom(),
  slug: varchar('slug', { length: 60 }).notNull().unique(),
  name: varchar('name', { length: 120 }).notNull(),
  category: varchar('category', { length: 40 }).notNull(),
  description: text('description'),
  imageUrl: text('image_url'),
  cautionCents: integer('caution_cents').notNull().default(0),
  maxDurationMinutes: integer('max_duration_minutes').notNull().default(240),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

export const lockers = pgTable('lockers', {
  id: uuid('id').primaryKey().defaultRandom(),
  distributorId: uuid('distributor_id').notNull().references(() => distributors.id, { onDelete: 'cascade' }),
  position: smallint('position').notNull(),
  state: lockerState('state').notNull().default('idle'),
  currentItemId: uuid('current_item_id'),
  rfidTag: varchar('rfid_tag', { length: 64 }),
  lastStateAt: timestamp('last_state_at', { withTimezone: true }).notNull().defaultNow(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => ({
  uxPosition: uniqueIndex('lockers_distributor_position_uq').on(t.distributorId, t.position),
  byState: index('idx_lockers_state').on(t.state),
}))

export const items = pgTable('items', {
  id: uuid('id').primaryKey().defaultRandom(),
  itemTypeId: uuid('item_type_id').notNull().references(() => itemTypes.id, { onDelete: 'restrict' }),
  rfidTag: varchar('rfid_tag', { length: 64 }).notNull().unique(),
  currentLockerId: uuid('current_locker_id').references(() => lockers.id, { onDelete: 'set null' }),
  condition: itemCondition('condition').notNull().default('new'),
  totalLoans: integer('total_loans').notNull().default(0),
  lastInspectedAt: timestamp('last_inspected_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})

export const tokenNonces = pgTable('token_nonces', {
  nonce: varchar('nonce', { length: 64 }).primaryKey(),
  reservationId: uuid('reservation_id').notNull(),
  usedAt: timestamp('used_at', { withTimezone: true }).notNull().defaultNow(),
  distributorId: uuid('distributor_id').notNull().references(() => distributors.id, { onDelete: 'cascade' }),
})

export const reservations = pgTable('reservations', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'restrict' }),
  lockerId: uuid('locker_id').notNull().references(() => lockers.id, { onDelete: 'restrict' }),
  itemId: uuid('item_id').notNull().references(() => items.id, { onDelete: 'restrict' }),
  distributorId: uuid('distributor_id').notNull().references(() => distributors.id, { onDelete: 'restrict' }),
  status: reservationStatus('status').notNull().default('scheduled'),
  qrJti: varchar('qr_jti', { length: 64 }).notNull().unique(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  openedAt: timestamp('opened_at', { withTimezone: true }),
  returnedAt: timestamp('returned_at', { withTimezone: true }),
  returnLockerId: uuid('return_locker_id').references(() => lockers.id, { onDelete: 'set null' }),
  returnDistributorId: uuid('return_distributor_id').references(() => distributors.id, { onDelete: 'set null' }),
  cancellationReason: text('cancellation_reason'),
  dueAt: timestamp('due_at', { withTimezone: true }),
  extensionCount: smallint('extension_count').notNull().default(0),
  // Modèle slots (migration 0008) — nullable pour les résas legacy.
  slotStartAt: timestamp('slot_start_at', { withTimezone: true }),
  slotEndAt: timestamp('slot_end_at', { withTimezone: true }),
  durationMinutes: integer('duration_minutes'),
  priceCents: integer('price_cents'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => ({
  byUser: index('idx_reservations_user').on(t.userId),
  byStatus: index('idx_reservations_status').on(t.status),
  byExpires: index('idx_reservations_expires').on(t.expiresAt),
  byDueAt: index('idx_reservations_due_at').on(t.dueAt),
  // ─── Index de perf ajoutés en 0006_performance_indexes.sql ───
  // L'ordre DESC réel est appliqué dans la migration SQL (CREATE INDEX ... DESC).
  // Drizzle 0.30 ne supporte pas l'ordre per-colonne, on déclare ici juste pour
  // que `drizzle-kit generate` ne propose pas de re-créer l'index manquant.
  // Pagination cursor admin (created_at DESC, id DESC tiebreaker).
  byCreatedId: index('idx_reservations_created_id').on(t.createdAt, t.id),
  // Listing admin filtré par status, tri created_at DESC.
  byStatusCreated: index('idx_reservations_status_created').on(t.status, t.createdAt),
  // Stats dashboard agrégats par distributeur sur fenêtre temporelle.
  byDistributorCreated: index('idx_reservations_distributor_created').on(t.distributorId, t.createdAt),
  // Check overlap de slot par item pour dispo (migration 0008, index PARTIAL
  // côté SQL — WHERE status IN ('scheduled','pending','active')). Drizzle 0.30
  // n'exprime pas le partial, on déclare ici pour le tracking.
  byItemSlot: index('idx_reservations_item_slot').on(t.itemId, t.slotStartAt, t.slotEndAt),
  // NB : index UNIQUE PARTIAL idx_reservations_one_live_per_user (migration 0008,
  // remplace 0005) non déclaré ici — même convention que l'ancien
  // idx_reservations_one_active_per_user, partial unique non supporté par Drizzle 0.30.
}))

export const reviews = pgTable('reviews', {
  id: uuid('id').primaryKey().defaultRandom(),
  reservationId: uuid('reservation_id').notNull().unique().references(() => reservations.id, { onDelete: 'cascade' }),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  rating: smallint('rating').notNull(),
  comment: text('comment'),
  reportedIssue: boolean('reported_issue').notNull().default(false),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

export const lockerEvents = pgTable('locker_events', {
  id: uuid('id').primaryKey().defaultRandom(),
  lockerId: uuid('locker_id').notNull().references(() => lockers.id, { onDelete: 'cascade' }),
  reservationId: uuid('reservation_id').references(() => reservations.id, { onDelete: 'set null' }),
  eventType: lockerEventType('event_type').notNull(),
  source: varchar('source', { length: 20 }).notNull(),
  metadata: jsonb('metadata').notNull().default(sql`'{}'::jsonb`),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

export const distributorHeartbeats = pgTable('distributor_heartbeats', {
  id: bigserial('id', { mode: 'number' }).primaryKey(),
  distributorId: uuid('distributor_id').notNull().references(() => distributors.id, { onDelete: 'cascade' }),
  receivedAt: timestamp('received_at', { withTimezone: true }).notNull().defaultNow(),
  rssiDbm: smallint('rssi_dbm'),
  uptimeSeconds: integer('uptime_seconds'),
  cpuTempC: numeric('cpu_temp_c', { precision: 4, scale: 1 }),
  freeMemMb: integer('free_mem_mb'),
  metadata: jsonb('metadata').notNull().default(sql`'{}'::jsonb`),
})

/** Commentaire interne d'un ticket de maintenance (JSONB append-only, migration 0020). */
export type MaintenanceComment = {
  id: string
  authorId: string
  authorEmail: string
  authorName: string | null
  body: string
  createdAt: string
}

/** Transition de statut journalisée d'un ticket (JSONB append-only, migration 0020). */
export type MaintenanceStatusChange = {
  from: 'open' | 'in_progress' | 'resolved' | 'wontfix' | null
  to: 'open' | 'in_progress' | 'resolved' | 'wontfix'
  at: string
  byId: string | null
  byEmail: string | null
}

export const maintenanceTickets = pgTable('maintenance_tickets', {
  id: uuid('id').primaryKey().defaultRandom(),
  distributorId: uuid('distributor_id').notNull().references(() => distributors.id, { onDelete: 'cascade' }),
  lockerId: uuid('locker_id').references(() => lockers.id, { onDelete: 'set null' }),
  itemId: uuid('item_id').references(() => items.id, { onDelete: 'set null' }),
  openedBy: uuid('opened_by').references(() => users.id, { onDelete: 'set null' }),
  assignedTo: uuid('assigned_to').references(() => users.id, { onDelete: 'set null' }),
  status: maintenanceStatus('status').notNull().default('open'),
  severity: smallint('severity').notNull().default(3),
  title: varchar('title', { length: 200 }).notNull(),
  description: text('description'),
  resolutionNote: text('resolution_note'),
  resolvedAt: timestamp('resolved_at', { withTimezone: true }),
  // Fil de commentaires internes (migration 0020) — JSONB append-only.
  comments: jsonb('comments').notNull().default(sql`'[]'::jsonb`).$type<MaintenanceComment[]>(),
  // Journal des transitions de statut (migration 0020) — JSONB append-only.
  statusHistory: jsonb('status_history').notNull().default(sql`'[]'::jsonb`).$type<MaintenanceStatusChange[]>(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => ({
  // ─── Index de perf ajoutés en 0006_performance_indexes.sql ───
  // L'ordre DESC est appliqué dans la migration SQL côté DDL.
  // Listing admin (ORDER BY severity DESC, created_at DESC).
  bySeverityCreated: index('idx_maintenance_severity_created').on(t.severity, t.createdAt),
  // Listing filtré par status + tri (severity, created_at).
  byStatusSeverityCreated: index('idx_maintenance_status_severity_created')
    .on(t.status, t.severity, t.createdAt),
}))

export const pushTokens = pgTable('push_tokens', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  // Web Push (migration 0010) — endpoint = URL du push service (FCM, Mozilla, Apple).
  endpoint: varchar('endpoint', { length: 500 }),
  p256dhKey: varchar('p256dh_key', { length: 200 }),
  authKey: varchar('auth_key', { length: 50 }),
  // Vestige Expo Push, nullable depuis 0010. À droper plus tard.
  expoToken: varchar('expo_token', { length: 200 }),
  deviceInfo: jsonb('device_info').notNull().default(sql`'{}'::jsonb`),
  lastUsedAt: timestamp('last_used_at', { withTimezone: true }).notNull().defaultNow(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => ({
  // Unicité partielle gérée côté SQL (WHERE endpoint IS NOT NULL).
  // Drizzle ne supporte pas la clause WHERE → on déclare juste l'index pour
  // que drizzle-kit ne propose pas un drop intempestif.
  byEndpoint: uniqueIndex('idx_push_tokens_endpoint').on(t.endpoint),
  byUser: index('idx_push_tokens_user').on(t.userId),
}))

export const pricingRules = pgTable('pricing_rules', {
  id: uuid('id').primaryKey().defaultRandom(),
  communeId: uuid('commune_id').notNull().references(() => communes.id, { onDelete: 'cascade' }),
  itemTypeId: uuid('item_type_id').notNull().references(() => itemTypes.id, { onDelete: 'cascade' }),
  durationMinutes: integer('duration_minutes').notNull(),
  priceCents: integer('price_cents').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => ({
  byCommune: index('idx_pricing_rules_commune').on(t.communeId),
  byItemType: index('idx_pricing_rules_item_type').on(t.itemTypeId),
  unqTriplet: uniqueIndex('pricing_rules_commune_item_type_duration_uq')
    .on(t.communeId, t.itemTypeId, t.durationMinutes),
}))

export const payments = pgTable('payments', {
  id: uuid('id').primaryKey().defaultRandom(),
  reservationId: uuid('reservation_id').notNull().unique().references(() => reservations.id, { onDelete: 'cascade' }),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'restrict' }),
  amountCents: integer('amount_cents').notNull(),
  currency: varchar('currency', { length: 3 }).notNull().default('EUR'),
  status: paymentStatus('status').notNull().default('pending'),
  // 'stripe' (réel) | 'simulate' (dev offline). Figé à la création selon
  // PAYMENTS_PROVIDER : un paiement simulé reste confirmable en simulate même
  // si l'env passe à stripe entre-temps.
  provider: varchar('provider', { length: 20 }).notNull().default('stripe'),
  stripePaymentIntentId: varchar('stripe_payment_intent_id', { length: 255 }).unique(),
  errorMessage: text('error_message'),
  paidAt: timestamp('paid_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => ({
  byStatusCreated: index('idx_payments_status_created').on(t.status, t.createdAt),
  byUser: index('idx_payments_user').on(t.userId),
}))

// Recharges du porte-monnaie prépayé (carnet/pass, migration 0017).
// Solde user = Σ(wallet_topups succeeded) − Σ(payments provider='wallet' succeeded).
export const walletTopups = pgTable('wallet_topups', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  amountCents: integer('amount_cents').notNull(),
  currency: varchar('currency', { length: 3 }).notNull().default('EUR'),
  status: paymentStatus('status').notNull().default('pending'),
  provider: varchar('provider', { length: 20 }).notNull().default('stripe'),
  stripePaymentIntentId: varchar('stripe_payment_intent_id', { length: 255 }).unique(),
  errorMessage: text('error_message'),
  paidAt: timestamp('paid_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => ({
  byUser: index('idx_wallet_topups_user').on(t.userId),
  byStatusCreated: index('idx_wallet_topups_status').on(t.status, t.createdAt),
}))

export const notificationLogs = pgTable('notification_logs', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').references(() => users.id, { onDelete: 'set null' }),
  channel: notificationChannel('channel').notNull(),
  template: varchar('template', { length: 60 }).notNull(),
  payload: jsonb('payload').notNull().default(sql`'{}'::jsonb`),
  deliveredAt: timestamp('delivered_at', { withTimezone: true }),
  error: text('error'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

// ─── Relations ─────────────────────────────────────────────────────────────

export const usersRelations = relations(users, ({ one, many }) => ({
  commune: one(communes, { fields: [users.communeId], references: [communes.id] }),
  reservations: many(reservations),
}))

export const adminInvitesRelations = relations(adminInvites, ({ one }) => ({
  commune: one(communes, { fields: [adminInvites.communeId], references: [communes.id] }),
}))

export const distributorsRelations = relations(distributors, ({ one, many }) => ({
  commune: one(communes, { fields: [distributors.communeId], references: [communes.id] }),
  lockers: many(lockers),
}))

export const lockersRelations = relations(lockers, ({ one, many }) => ({
  distributor: one(distributors, { fields: [lockers.distributorId], references: [distributors.id] }),
  currentItem: one(items, { fields: [lockers.currentItemId], references: [items.id] }),
  events: many(lockerEvents),
}))

export const reservationsRelations = relations(reservations, ({ one }) => ({
  user: one(users, { fields: [reservations.userId], references: [users.id] }),
  locker: one(lockers, { fields: [reservations.lockerId], references: [lockers.id] }),
  item: one(items, { fields: [reservations.itemId], references: [items.id] }),
  distributor: one(distributors, { fields: [reservations.distributorId], references: [distributors.id] }),
}))

// ─── stays / loans — modèle camping (septembre 2026) ───────────────────────
//
// Le vacancier n'a pas de compte : il existe le temps de son séjour et
// s'identifie par (numéro d'emplacement, nom de famille), que le camping a
// déjà vérifié au check-in. D'où deux tables séparées de `reservations`, qui
// reste au modèle historique avec compte, créneau et prix.
// Cf. database/migrations/0021_stays_and_loans.sql pour le raisonnement.

export const stays = pgTable('stays', {
  id: uuid('id').primaryKey().defaultRandom(),
  communeId: uuid('commune_id').notNull().references(() => communes.id, { onDelete: 'cascade' }),
  stayRef: varchar('stay_ref', { length: 32 }).notNull(),
  lastName: varchar('last_name', { length: 120 }).notNull(),
  firstName: varchar('first_name', { length: 120 }),
  arrivesOn: date('arrives_on').notNull(),
  departsOn: date('departs_on').notNull(),
  importBatch: uuid('import_batch'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => ({
  uxCommuneRefArrival: uniqueIndex('idx_stays_commune_ref_arrival')
    .on(t.communeId, t.stayRef, t.arrivesOn),
  byCommuneRef: index('idx_stays_commune_ref').on(t.communeId, t.stayRef),
  byWindow: index('idx_stays_window').on(t.communeId, t.departsOn),
}))

export const loans = pgTable('loans', {
  id: uuid('id').primaryKey().defaultRandom(),
  // Un prêt appartient à un séjour (régime « clients ») OU à un utilisateur
  // (régime « ouvert ») — contrainte loans_holder_check, migration 0022.
  stayId: uuid('stay_id').references(() => stays.id, { onDelete: 'restrict' }),
  userId: uuid('user_id').references(() => users.id, { onDelete: 'restrict' }),
  distributorId: uuid('distributor_id').notNull().references(() => distributors.id, { onDelete: 'restrict' }),
  lockerId: uuid('locker_id').notNull().references(() => lockers.id, { onDelete: 'restrict' }),
  itemId: uuid('item_id').notNull().references(() => items.id, { onDelete: 'restrict' }),
  borrowedAt: timestamp('borrowed_at', { withTimezone: true }).notNull().defaultNow(),
  returnedAt: timestamp('returned_at', { withTimezone: true }),
  returnLockerId: uuid('return_locker_id').references(() => lockers.id, { onDelete: 'set null' }),
  chargedAt: timestamp('charged_at', { withTimezone: true }),
  chargedByUserId: uuid('charged_by_user_id').references(() => users.id, { onDelete: 'set null' }),
  // Libre-service (migration 0022). Caution et tarif sont figés à l'emprunt ;
  // l'échéance et le statut pilotent le débit automatique.
  presenceProof: presenceProof('presence_proof').notNull().default('stay'),
  cautionCents: integer('caution_cents').notNull().default(0),
  feeCents: integer('fee_cents').notNull().default(0),
  feePaymentIntentId: varchar('fee_payment_intent_id', { length: 255 }),
  chargeDueAt: timestamp('charge_due_at', { withTimezone: true }),
  chargeStatus: loanChargeStatus('charge_status').notNull().default('none'),
  chargePaymentIntentId: varchar('charge_payment_intent_id', { length: 255 }),
  chargeError: text('charge_error'),
  remindedAt: timestamp('reminded_at', { withTimezone: true }),
  finalReminderAt: timestamp('final_reminder_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => ({
  byStay: index('idx_loans_stay').on(t.stayId),
  byUser: index('idx_loans_user').on(t.userId),
  byBorrowed: index('idx_loans_borrowed').on(t.borrowedAt),
}))

export const staysRelations = relations(stays, ({ one, many }) => ({
  commune: one(communes, { fields: [stays.communeId], references: [communes.id] }),
  loans: many(loans),
}))

export const loansRelations = relations(loans, ({ one }) => ({
  stay: one(stays, { fields: [loans.stayId], references: [stays.id] }),
  user: one(users, { fields: [loans.userId], references: [users.id] }),
  distributor: one(distributors, { fields: [loans.distributorId], references: [distributors.id] }),
  locker: one(lockers, { fields: [loans.lockerId], references: [lockers.id] }),
  item: one(items, { fields: [loans.itemId], references: [items.id] }),
}))
