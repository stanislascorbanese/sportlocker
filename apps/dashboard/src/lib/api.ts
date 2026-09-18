import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { z } from 'zod'

import {
  Distributor,
  DistributorDetail,
  DistributorLocker,
  DistributorStatus,
  LockerItemType,
} from '@sportlocker/types'

import { SESSION_COOKIE } from './session'

export { Distributor, DistributorDetail, DistributorLocker, LockerItemType }

export const LOCKER_STATES = ['idle', 'reserved', 'active', 'returning', 'fault'] as const
export type LockerState = typeof LOCKER_STATES[number]

export const ItemType = z.object({
  id: z.string().uuid(),
  slug: z.string(),
  name: z.string(),
  category: z.string(),
  description: z.string().nullable(),
  imageUrl: z.string().nullable(),
  cautionCents: z.number().int().nonnegative(),
  maxDurationMinutes: z.number().int().positive(),
})

export type ItemType = z.infer<typeof ItemType>

export const ItemTypeAdmin = ItemType.extend({
  activeItemCount: z.number().int().nonnegative(),
  totalReservations: z.number().int().nonnegative(),
  createdAt: z.string().datetime(),
})

export type ItemTypeAdmin = z.infer<typeof ItemTypeAdmin>

export const ItemTypeCreateInput = z.object({
  slug:               z.string().regex(/^[a-z0-9-]+$/, 'kebab-case requis').min(2).max(60),
  name:               z.string().min(1).max(120),
  category:           z.string().min(1).max(40),
  description:        z.string().max(2000).nullable().optional(),
  imageUrl:           z.string().url().max(500).nullable().optional(),
  cautionCents:       z.number().int().min(0).max(100_000_000),
  maxDurationMinutes: z.number().int().min(15).max(7 * 24 * 60),
})

export type ItemTypeCreateInput = z.infer<typeof ItemTypeCreateInput>

export const ItemTypeUpdateInput = z.object({
  name:               z.string().min(1).max(120).optional(),
  category:           z.string().min(1).max(40).optional(),
  description:        z.string().max(2000).nullable().optional(),
  imageUrl:           z.string().url().max(500).nullable().optional(),
  cautionCents:       z.number().int().min(0).max(100_000_000).optional(),
  maxDurationMinutes: z.number().int().min(15).max(7 * 24 * 60).optional(),
}).refine((d) => Object.keys(d).length > 0, { message: 'at_least_one_field_required' })

export type ItemTypeUpdateInput = z.infer<typeof ItemTypeUpdateInput>

// Import + ré-export depuis api-enums (module client-safe sans next/headers).
// Le module séparé est nécessaire pour que les client components puissent
// importer ITEM_CONDITIONS sans embarquer tout lib/api.ts (qui contient
// `cookies` de next/headers) — sinon le build Next.js casse.
// cf. apps/dashboard/src/lib/api-enums.ts
import { ITEM_CONDITIONS, type ItemCondition } from './api-enums'
export { ITEM_CONDITIONS, type ItemCondition }

export const Item = z.object({
  id: z.string().uuid(),
  rfidTag: z.string(),
  condition: z.enum(ITEM_CONDITIONS),
  totalLoans: z.number().int().nonnegative(),
  lastInspectedAt: z.string().datetime().nullable(),
  createdAt: z.string().datetime(),
  itemType: z.object({
    id: z.string().uuid(),
    slug: z.string(),
    name: z.string(),
    category: z.string(),
  }),
  currentLocker: z.object({
    id: z.string().uuid(),
    position: z.number().int().nonnegative(),
    distributor: z.object({
      id: z.string().uuid(),
      name: z.string(),
      serialNumber: z.string(),
      communeId: z.string().uuid(),
    }),
  }).nullable(),
})

export type Item = z.infer<typeof Item>

export const ItemCreateInput = z.object({
  itemTypeId:      z.string().uuid(),
  rfidTag:         z.string().min(4).max(64),
  condition:       z.enum(ITEM_CONDITIONS).default('new'),
  currentLockerId: z.string().uuid().nullable().optional(),
})

export type ItemCreateInput = z.infer<typeof ItemCreateInput>

export const ItemUpdateInput = z.object({
  rfidTag:         z.string().min(4).max(64).optional(),
  condition:       z.enum(ITEM_CONDITIONS).optional(),
  currentLockerId: z.string().uuid().nullable().optional(),
  lastInspectedAt: z.string().datetime().nullable().optional(),
}).refine((d) => Object.keys(d).length > 0, { message: 'at_least_one_field_required' })

export type ItemUpdateInput = z.infer<typeof ItemUpdateInput>

export const DistributorCreateInput = z.object({
  serialNumber: z.string().min(3).max(40),
  communeId:    z.string().uuid(),
  name:         z.string().min(1).max(120),
  latitude:     z.number().min(-90).max(90).nullable().optional(),
  longitude:    z.number().min(-180).max(180).nullable().optional(),
  addressLine:  z.string().max(200).nullable().optional(),
  lockerCount:  z.number().int().min(1).max(64),
})

export type DistributorCreateInput = z.infer<typeof DistributorCreateInput>

export const DistributorUpdateInput = z.object({
  name:        z.string().min(1).max(120).optional(),
  status:      DistributorStatus.optional(),
  latitude:    z.number().min(-90).max(90).nullable().optional(),
  longitude:   z.number().min(-180).max(180).nullable().optional(),
  addressLine: z.string().max(200).nullable().optional(),
}).refine((d) => Object.keys(d).length > 0, { message: 'at_least_one_field_required' })

export type DistributorUpdateInput = z.infer<typeof DistributorUpdateInput>

export const RESERVATION_STATUSES = ['scheduled', 'pending', 'active', 'returned', 'overdue', 'cancelled', 'expired'] as const
export type ReservationStatus = typeof RESERVATION_STATUSES[number]

export const Reservation = z.object({
  id: z.string().uuid(),
  status: z.enum(RESERVATION_STATUSES),
  createdAt: z.string().datetime(),
  expiresAt: z.string().datetime(),
  openedAt: z.string().datetime().nullable(),
  returnedAt: z.string().datetime().nullable(),
  dueAt: z.string().datetime().nullable(),
  extensionCount: z.number().int().nonnegative(),
  user: z.object({
    id: z.string().uuid(),
    email: z.string(),
    displayName: z.string().nullable(),
  }),
  distributor: z.object({
    id: z.string().uuid(),
    name: z.string(),
    serialNumber: z.string(),
  }),
  item: z.object({
    id: z.string().uuid(),
    typeName: z.string(),
  }),
})

export type Reservation = z.infer<typeof Reservation>

export const LOCKER_EVENT_TYPES = [
  'reserved', 'opened', 'closed', 'returned',
  'expired', 'cancelled', 'fault', 'maintenance', 'extended',
] as const
export type LockerEventType = typeof LOCKER_EVENT_TYPES[number]

export const ReservationEvent = z.object({
  id: z.string().uuid(),
  eventType: z.enum(LOCKER_EVENT_TYPES),
  source: z.string(),
  metadata: z.record(z.string(), z.unknown()),
  createdAt: z.string().datetime(),
})

export type ReservationEvent = z.infer<typeof ReservationEvent>

export const ReservationDetail = Reservation.extend({
  cancellationReason: z.string().nullable(),
  qrJti: z.string(),
  events: z.array(ReservationEvent),
})

export type ReservationDetail = z.infer<typeof ReservationDetail>

export const ReservationsPage = z.object({
  items: z.array(Reservation),
  nextCursor: z.string().nullable(),
})

export type ReservationsPage = z.infer<typeof ReservationsPage>

export const MAINTENANCE_STATUSES = ['open', 'in_progress', 'resolved', 'wontfix'] as const
export type MaintenanceStatus = typeof MAINTENANCE_STATUSES[number]

const MaintenanceUserRef = z.object({
  id: z.string().uuid(),
  email: z.string(),
  displayName: z.string().nullable(),
}).nullable()

export const MaintenanceTicket = z.object({
  id: z.string().uuid(),
  status: z.enum(MAINTENANCE_STATUSES),
  severity: z.number().int().min(1).max(5),
  title: z.string(),
  description: z.string().nullable(),
  resolutionNote: z.string().nullable(),
  resolvedAt: z.string().datetime().nullable(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
  // isAuto = ticket ouvert automatiquement (cron/watchdog, opened_by NULL).
  isAuto: z.boolean(),
  openedBy: MaintenanceUserRef,
  distributor: z.object({
    id: z.string().uuid(),
    name: z.string(),
    serialNumber: z.string(),
  }),
  assignee: MaintenanceUserRef,
})

export type MaintenanceTicket = z.infer<typeof MaintenanceTicket>

export const MaintenanceComment = z.object({
  id: z.string().uuid(),
  authorId: z.string().uuid(),
  authorEmail: z.string(),
  authorName: z.string().nullable(),
  body: z.string(),
  createdAt: z.string().datetime(),
})

export type MaintenanceComment = z.infer<typeof MaintenanceComment>

export const MaintenanceStatusChange = z.object({
  from: z.enum(MAINTENANCE_STATUSES).nullable(),
  to: z.enum(MAINTENANCE_STATUSES),
  at: z.string().datetime(),
  byId: z.string().uuid().nullable(),
  byEmail: z.string().nullable(),
})

export type MaintenanceStatusChange = z.infer<typeof MaintenanceStatusChange>

export const MaintenanceTicketDetail = MaintenanceTicket.extend({
  locker: z.object({
    id: z.string().uuid(),
    position: z.number().int(),
  }).nullable(),
  item: z.object({
    id: z.string().uuid(),
    rfidTag: z.string(),
    typeName: z.string(),
  }).nullable(),
  comments: z.array(MaintenanceComment),
  statusHistory: z.array(MaintenanceStatusChange),
})

export type MaintenanceTicketDetail = z.infer<typeof MaintenanceTicketDetail>

export const Commune = z.object({
  id: z.string().uuid(),
  inseeCode: z.string().length(5),
  name: z.string(),
  postalCode: z.string().length(5),
  department: z.string(),
  region: z.string(),
  population: z.number().int().nullable(),
  contractStart: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(),
  contractEnd: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(),
  monthlyFeeCents: z.number().int().nonnegative(),
  contactEmail: z.string().nullable(),
  contactPhone: z.string().nullable(),
  // Libre-service : qui peut emprunter, délai de débit de la caution, tarif.
  accessRegime: z.enum(['clients', 'ouvert']),
  chargeDelayHours: z.number().int().min(1).max(168),
  loanFeeCents: z.number().int().nonnegative(),
  distributorCount: z.number().int().nonnegative(),
})

export type Commune = z.infer<typeof Commune>
export type AccessRegime = Commune['accessRegime']

export const CommuneCreateInput = z.object({
  inseeCode:       z.string().regex(/^\d{5}$/),
  name:            z.string().min(1).max(120),
  postalCode:      z.string().regex(/^\d{5}$/),
  department:      z.string().min(2).max(3),
  region:          z.string().min(1).max(60),
  population:      z.number().int().positive().nullable().optional(),
  contractStart:   z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  contractEnd:     z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  monthlyFeeCents: z.number().int().nonnegative().max(1_000_000),
  contactEmail:    z.string().email().max(180).nullable().optional(),
  contactPhone:    z.string().min(6).max(20).nullable().optional(),
  accessRegime:    z.enum(['clients', 'ouvert']).optional(),
  chargeDelayHours: z.number().int().min(1).max(168).optional(),
  loanFeeCents:    z.number().int().nonnegative().max(10_000).optional(),
})

export type CommuneCreateInput = z.infer<typeof CommuneCreateInput>

export const CommuneUpdateInput = z.object({
  name:            z.string().min(1).max(120).optional(),
  postalCode:      z.string().regex(/^\d{5}$/).optional(),
  department:      z.string().min(2).max(3).optional(),
  region:          z.string().min(1).max(60).optional(),
  population:      z.number().int().positive().nullable().optional(),
  contractStart:   z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  contractEnd:     z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  monthlyFeeCents: z.number().int().nonnegative().max(1_000_000).optional(),
  contactEmail:    z.string().email().max(180).nullable().optional(),
  contactPhone:    z.string().min(6).max(20).nullable().optional(),
  accessRegime:    z.enum(['clients', 'ouvert']).optional(),
  chargeDelayHours: z.number().int().min(1).max(168).optional(),
  loanFeeCents:    z.number().int().nonnegative().max(10_000).optional(),
}).refine((d) => Object.keys(d).length > 0, { message: 'at_least_one_field_required' })

export type CommuneUpdateInput = z.infer<typeof CommuneUpdateInput>

const ListCommunes = z.object({ items: z.array(Commune) })

export const USER_ROLES = ['citizen', 'operator', 'admin', 'super_admin'] as const
export type UserRole = typeof USER_ROLES[number]

export const AdminUser = z.object({
  id: z.string().uuid(),
  email: z.string(),
  displayName: z.string().nullable(),
  phone: z.string().nullable(),
  role: z.enum(USER_ROLES),
  trustScore: z.number().int().min(0).max(100),
  totalReservations: z.number().int().nonnegative(),
  isBanned: z.boolean(),
  bannedReason: z.string().nullable(),
  commune: z.object({ id: z.string().uuid(), name: z.string() }).nullable(),
  lastActiveAt: z.string().datetime().nullable(),
  gdprDeleteRequestedAt: z.string().datetime().nullable(),
  gdprDeletedAt: z.string().datetime().nullable(),
  createdAt: z.string().datetime(),
})

export type AdminUser = z.infer<typeof AdminUser>

const ListUsers = z.object({ items: z.array(AdminUser) })

export const UserUpdateInput = z.object({
  role:                  z.enum(USER_ROLES).optional(),
  isBanned:              z.boolean().optional(),
  bannedReason:          z.string().max(500).nullable().optional(),
  trustScore:            z.number().int().min(0).max(100).optional(),
  gdprDeleteRequestedAt: z.string().datetime().nullable().optional(),
})

export type UserUpdateInput = z.infer<typeof UserUpdateInput>

const ListDistributors = z.object({ items: z.array(Distributor) })
const ListItemTypes    = z.object({ items: z.array(ItemType) })
const ListMaintenance  = z.object({ items: z.array(MaintenanceTicket) })

const API_URL = process.env.INTERNAL_API_URL ?? 'http://localhost:3000'

/**
 * Header `Authorization: Bearer <sessionToken>` lu depuis le cookie httpOnly
 * posé par /api/session après login Firebase. Toujours appelé côté server.
 */
async function authHeaders(): Promise<Record<string, string>> {
  const jar = await cookies()
  const token = jar.get(SESSION_COOKIE)?.value
  return token ? { authorization: `Bearer ${token}` } : {}
}

/**
 * Gestion centralisée des réponses non-OK :
 *   401 → cookie expiré/invalide → redirect /login (throw NEXT_REDIRECT).
 *   autres → ApiError(status, detail).
 */
async function throwApiError(res: Response, fromPath = ''): Promise<never> {
  if (res.status === 401) {
    const url = fromPath ? `/login?redirect=${encodeURIComponent(fromPath)}` : '/login'
    redirect(url)
  }
  const detail = await safeErrorBody(res)
  throw new ApiError(res.status, detail)
}

export async function fetchDistributors(): Promise<Distributor[]> {
  const res = await fetch(`${API_URL}/v1/distributors`, {
    headers: { ...(await authHeaders()) },
    cache: 'no-store',
    next: { tags: ['distributors'] },
  })
  if (!res.ok) await throwApiError(res)
  return ListDistributors.parse(await res.json()).items
}

export async function fetchDistributor(id: string): Promise<DistributorDetail> {
  const res = await fetch(`${API_URL}/v1/distributors/${id}`, {
    headers: { ...(await authHeaders()) },
    cache: 'no-store',
    next: { tags: ['distributors', `distributor:${id}`] },
  })
  if (res.status === 404) throw new ApiError(404, 'distributor_not_found')
  if (!res.ok) await throwApiError(res)
  return DistributorDetail.parse(await res.json())
}

/** L'adresse à imprimer dans le QR code de la borne, secret compris — admins seulement. */
export const DistributorQr = z.object({ serialNumber: z.string(), url: z.string().url() })
export type DistributorQr = z.infer<typeof DistributorQr>

export async function fetchDistributorQr(id: string): Promise<DistributorQr> {
  const res = await fetch(`${API_URL}/v1/admin/distributors/${id}/qr`, {
    headers: { ...(await authHeaders()) },
    cache: 'no-store',
  })
  if (!res.ok) await throwApiError(res)
  return DistributorQr.parse(await res.json())
}

export async function fetchItemTypes(): Promise<ItemType[]> {
  const res = await fetch(`${API_URL}/v1/item-types`, {
    headers: { ...(await authHeaders()) },
    cache: 'no-store',
    next: { tags: ['item-types'] },
  })
  if (!res.ok) await throwApiError(res)
  return ListItemTypes.parse(await res.json()).items
}

/** Server-side only — appelée depuis Server Actions. Lève en cas d'erreur API. */
export async function createDistributor(input: DistributorCreateInput): Promise<Distributor> {
  const body = DistributorCreateInput.parse(input)
  const res = await fetch(`${API_URL}/v1/distributors`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...(await authHeaders()) },
    body: JSON.stringify(body),
    cache: 'no-store',
  })
  if (!res.ok) await throwApiError(res)
  return Distributor.parse(await res.json())
}

export async function updateDistributor(
  id: string,
  input: DistributorUpdateInput,
): Promise<Distributor> {
  const body = DistributorUpdateInput.parse(input)
  const res = await fetch(`${API_URL}/v1/distributors/${id}`, {
    method: 'PUT',
    headers: { 'content-type': 'application/json', ...(await authHeaders()) },
    body: JSON.stringify(body),
    cache: 'no-store',
  })
  if (!res.ok) await throwApiError(res)
  return Distributor.parse(await res.json())
}

export type ReservationFilters = {
  status?: ReservationStatus
  distributorId?: string
  /** Date YYYY-MM-DD — borne basse inclusive */
  from?: string
  /** Date YYYY-MM-DD — borne haute inclusive (côté serveur : created_at < to+1j) */
  to?: string
  cursor?: string
  limit?: number
}

export async function fetchReservationDetail(id: string): Promise<ReservationDetail> {
  const res = await fetch(`${API_URL}/v1/admin/reservations/${id}`, {
    headers: { ...(await authHeaders()) },
    cache: 'no-store',
    next: { tags: ['reservations', `reservation:${id}`] },
  })
  if (res.status === 404) throw new ApiError(404, 'reservation_not_found')
  if (!res.ok) await throwApiError(res)
  return ReservationDetail.parse(await res.json())
}

export async function forceCancelReservation(id: string, reason?: string): Promise<ReservationDetail> {
  const res = await fetch(`${API_URL}/v1/admin/reservations/${id}/force-cancel`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...(await authHeaders()) },
    body: JSON.stringify(reason ? { reason } : {}),
    cache: 'no-store',
  })
  if (!res.ok) await throwApiError(res)
  return ReservationDetail.parse(await res.json())
}

export type ReservationExportFilters = {
  status?: ReservationStatus
  distributorId?: string
  from?: string
  to?: string
}

export async function fetchReservationsCsv(filters: ReservationExportFilters = {}): Promise<string> {
  const params = new URLSearchParams()
  if (filters.status) params.set('status', filters.status)
  if (filters.distributorId) params.set('distributorId', filters.distributorId)
  if (filters.from) params.set('from', filters.from)
  if (filters.to)   params.set('to', filters.to)
  const qs = params.toString()
  const res = await fetch(`${API_URL}/v1/admin/reservations/export.csv${qs ? `?${qs}` : ''}`, {
    headers: { ...(await authHeaders()) },
    cache: 'no-store',
  })
  if (!res.ok) await throwApiError(res)
  return await res.text()
}

export async function fetchReservations(filters: ReservationFilters = {}): Promise<ReservationsPage> {
  const params = new URLSearchParams()
  if (filters.status) params.set('status', filters.status)
  if (filters.distributorId) params.set('distributorId', filters.distributorId)
  if (filters.from) params.set('from', filters.from)
  if (filters.to)   params.set('to', filters.to)
  if (filters.cursor) params.set('cursor', filters.cursor)
  if (filters.limit) params.set('limit', String(filters.limit))

  const qs = params.toString()
  const res = await fetch(`${API_URL}/v1/admin/reservations${qs ? `?${qs}` : ''}`, {
    headers: { ...(await authHeaders()) },
    cache: 'no-store',
    next: { tags: ['reservations'] },
  })
  if (!res.ok) await throwApiError(res)
  return ReservationsPage.parse(await res.json())
}

export async function fetchCommunes(): Promise<Commune[]> {
  const res = await fetch(`${API_URL}/v1/admin/communes`, {
    headers: { ...(await authHeaders()) },
    cache: 'no-store',
    next: { tags: ['communes'] },
  })
  if (!res.ok) await throwApiError(res)
  return ListCommunes.parse(await res.json()).items
}

export async function fetchCommune(id: string): Promise<Commune> {
  const res = await fetch(`${API_URL}/v1/admin/communes/${id}`, {
    headers: { ...(await authHeaders()) },
    cache: 'no-store',
    next: { tags: ['communes', `commune:${id}`] },
  })
  if (res.status === 404) throw new ApiError(404, 'commune_not_found')
  if (!res.ok) await throwApiError(res)
  return Commune.parse(await res.json())
}

export async function createCommune(input: CommuneCreateInput): Promise<Commune> {
  const body = CommuneCreateInput.parse(input)
  const res = await fetch(`${API_URL}/v1/admin/communes`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...(await authHeaders()) },
    body: JSON.stringify(body),
    cache: 'no-store',
  })
  if (!res.ok) await throwApiError(res)
  return Commune.parse(await res.json())
}

export async function updateCommune(id: string, input: CommuneUpdateInput): Promise<Commune> {
  const body = CommuneUpdateInput.parse(input)
  const res = await fetch(`${API_URL}/v1/admin/communes/${id}`, {
    method: 'PUT',
    headers: { 'content-type': 'application/json', ...(await authHeaders()) },
    body: JSON.stringify(body),
    cache: 'no-store',
  })
  if (!res.ok) await throwApiError(res)
  return Commune.parse(await res.json())
}

export type UserFilters = {
  role?: UserRole
  banned?: 'true' | 'false'
  q?: string
}

export async function fetchUsers(filters: UserFilters = {}): Promise<AdminUser[]> {
  const params = new URLSearchParams()
  if (filters.role) params.set('role', filters.role)
  if (filters.banned) params.set('banned', filters.banned)
  if (filters.q) params.set('q', filters.q)
  const qs = params.toString()
  const res = await fetch(`${API_URL}/v1/admin/users${qs ? `?${qs}` : ''}`, {
    headers: { ...(await authHeaders()) },
    cache: 'no-store',
    next: { tags: ['users'] },
  })
  if (!res.ok) await throwApiError(res)
  return ListUsers.parse(await res.json()).items
}

export async function updateUser(id: string, input: UserUpdateInput): Promise<AdminUser> {
  const body = UserUpdateInput.parse(input)
  const res = await fetch(`${API_URL}/v1/admin/users/${id}`, {
    method: 'PATCH',
    headers: { 'content-type': 'application/json', ...(await authHeaders()) },
    body: JSON.stringify(body),
    cache: 'no-store',
  })
  if (!res.ok) await throwApiError(res)
  return AdminUser.parse(await res.json())
}

export const DailyPoint = z.object({
  date:  z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  count: z.number().int().nonnegative(),
})

export type DailyPoint = z.infer<typeof DailyPoint>

const DailySeries = z.object({ points: z.array(DailyPoint) })

export const StatsDashboard = z.object({
  days: z.number().int(),
  daily: z.array(DailyPoint),
  byStatus: z.array(z.object({
    status: z.enum(RESERVATION_STATUSES),
    count: z.number().int().nonnegative(),
  })),
  topDistributors: z.array(z.object({
    id: z.string().uuid(),
    name: z.string(),
    serialNumber: z.string(),
    count: z.number().int().nonnegative(),
  })),
  topItemTypes: z.array(z.object({
    id: z.string().uuid(),
    name: z.string(),
    count: z.number().int().nonnegative(),
  })),
  hourly: z.array(z.object({
    dow: z.number().int().min(0).max(6),
    hour: z.number().int().min(0).max(23),
    count: z.number().int().nonnegative(),
  })),
})

export type StatsDashboard = z.infer<typeof StatsDashboard>

export async function fetchStatsDashboard(days = 30): Promise<StatsDashboard> {
  const res = await fetch(`${API_URL}/v1/admin/stats/dashboard?days=${days}`, {
    headers: { ...(await authHeaders()) },
    cache: 'no-store',
    next: { tags: ['stats'] },
  })
  if (!res.ok) await throwApiError(res)
  return StatsDashboard.parse(await res.json())
}

export async function fetchReservationsDaily(days = 7): Promise<DailyPoint[]> {
  const res = await fetch(`${API_URL}/v1/admin/stats/reservations-daily?days=${days}`, {
    headers: { ...(await authHeaders()) },
    cache: 'no-store',
    next: { tags: ['stats'] },
  })
  if (!res.ok) await throwApiError(res)
  return DailySeries.parse(await res.json()).points
}

export type MaintenanceFilters = {
  status?: MaintenanceStatus
  distributorId?: string
}

export async function fetchMaintenanceTickets(filters: MaintenanceFilters = {}): Promise<MaintenanceTicket[]> {
  const params = new URLSearchParams()
  if (filters.status) params.set('status', filters.status)
  if (filters.distributorId) params.set('distributorId', filters.distributorId)

  const qs = params.toString()
  const res = await fetch(`${API_URL}/v1/admin/maintenance-tickets${qs ? `?${qs}` : ''}`, {
    headers: { ...(await authHeaders()) },
    cache: 'no-store',
    next: { tags: ['maintenance'] },
  })
  if (!res.ok) await throwApiError(res)
  return ListMaintenance.parse(await res.json()).items
}

export const MaintenanceUpdateInput = z.object({
  status:         z.enum(MAINTENANCE_STATUSES).optional(),
  assignedTo:     z.string().uuid().nullable().optional(),
  resolutionNote: z.string().max(2000).nullable().optional(),
  severity:       z.number().int().min(1).max(5).optional(),
})

export type MaintenanceUpdateInput = z.infer<typeof MaintenanceUpdateInput>

export async function updateMaintenanceTicket(
  id: string,
  input: MaintenanceUpdateInput,
): Promise<MaintenanceTicket> {
  const body = MaintenanceUpdateInput.parse(input)
  const res = await fetch(`${API_URL}/v1/admin/maintenance-tickets/${id}`, {
    method: 'PATCH',
    headers: { 'content-type': 'application/json', ...(await authHeaders()) },
    body: JSON.stringify(body),
    cache: 'no-store',
  })
  if (!res.ok) await throwApiError(res)
  return MaintenanceTicket.parse(await res.json())
}

export async function fetchMaintenanceTicket(id: string): Promise<MaintenanceTicketDetail> {
  const res = await fetch(`${API_URL}/v1/admin/maintenance-tickets/${id}`, {
    headers: { ...(await authHeaders()) },
    cache: 'no-store',
    next: { tags: ['maintenance', `maintenance:${id}`] },
  })
  if (res.status === 404) throw new ApiError(404, 'ticket_not_found')
  if (!res.ok) await throwApiError(res)
  return MaintenanceTicketDetail.parse(await res.json())
}

export async function addMaintenanceComment(id: string, body: string): Promise<MaintenanceComment> {
  const res = await fetch(`${API_URL}/v1/admin/maintenance-tickets/${id}/comments`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...(await authHeaders()) },
    body: JSON.stringify({ body }),
    cache: 'no-store',
  })
  if (res.status === 404) throw new ApiError(404, 'ticket_not_found')
  if (!res.ok) await throwApiError(res)
  return MaintenanceComment.parse(await res.json())
}

// ─── Audit / Activité (locker_events stream) ────────────────────────────────

export const AuditEvent = z.object({
  id:        z.string().uuid(),
  eventType: z.enum(LOCKER_EVENT_TYPES),
  source:    z.string(),
  metadata:  z.record(z.string(), z.unknown()),
  createdAt: z.string().datetime(),
  locker: z.object({
    id:       z.string().uuid(),
    position: z.number().int(),
  }),
  distributor: z.object({
    id:           z.string().uuid(),
    name:         z.string(),
    serialNumber: z.string(),
    communeId:    z.string().uuid(),
  }),
  reservation: z.object({
    id:        z.string().uuid(),
    userEmail: z.string(),
  }).nullable(),
})

export type AuditEvent = z.infer<typeof AuditEvent>

export const AuditEventsPage = z.object({
  items: z.array(AuditEvent),
  nextCursor: z.string().nullable(),
})

export type AuditEventsPage = z.infer<typeof AuditEventsPage>

export type AuditFilters = {
  from?: string
  to?: string
  eventType?: LockerEventType
  source?: string
  distributorId?: string
  cursor?: string
  limit?: number
}

export async function fetchAuditEvents(filters: AuditFilters = {}): Promise<AuditEventsPage> {
  const params = new URLSearchParams()
  if (filters.from)          params.set('from', filters.from)
  if (filters.to)            params.set('to', filters.to)
  if (filters.eventType)     params.set('eventType', filters.eventType)
  if (filters.source)        params.set('source', filters.source)
  if (filters.distributorId) params.set('distributorId', filters.distributorId)
  if (filters.cursor)        params.set('cursor', filters.cursor)
  if (filters.limit)         params.set('limit', String(filters.limit))

  const qs = params.toString()
  const res = await fetch(`${API_URL}/v1/admin/audit/recent${qs ? `?${qs}` : ''}`, {
    headers: { ...(await authHeaders()) },
    cache: 'no-store',
    next: { tags: ['audit'] },
  })
  if (!res.ok) await throwApiError(res)
  return AuditEventsPage.parse(await res.json())
}

export const DistributorHealth = z.object({
  distributor: z.object({
    id: z.string().uuid(),
    name: z.string(),
    serialNumber: z.string(),
    status: DistributorStatus,
    firmwareVersion: z.string().nullable(),
    lastSeenAt: z.string().datetime().nullable(),
  }),
  summary: z.object({
    windowHours: z.number().int(),
    heartbeatCount: z.number().int(),
    availabilityPct: z.number().min(0).max(100).nullable(),
    avgCpuTempC: z.number().nullable(),
    maxCpuTempC: z.number().nullable(),
    avgRssiDbm: z.number().nullable(),
    minFreeMemMb: z.number().int().nullable(),
  }),
  latest: z.object({
    receivedAt: z.string().datetime(),
    rssiDbm: z.number().int().nullable(),
    cpuTempC: z.number().nullable(),
    uptimeSeconds: z.number().int().nullable(),
    freeMemMb: z.number().int().nullable(),
  }).nullable(),
  series: z.array(z.object({
    bucket: z.string().datetime(),
    avgCpuTempC: z.number().nullable(),
    avgRssiDbm: z.number().nullable(),
    avgFreeMemMb: z.number().nullable(),
    count: z.number().int(),
  })),
})

export type DistributorHealth = z.infer<typeof DistributorHealth>

export async function fetchDistributorHealth(id: string, hours = 24): Promise<DistributorHealth> {
  const res = await fetch(`${API_URL}/v1/admin/distributors/${id}/health?hours=${hours}`, {
    headers: { ...(await authHeaders()) },
    cache: 'no-store',
    next: { tags: ['distributors', `distributor:${id}`, `distributor-health:${id}`] },
  })
  if (res.status === 404) throw new ApiError(404, 'distributor_not_found')
  if (!res.ok) await throwApiError(res)
  return DistributorHealth.parse(await res.json())
}

// ──────────────────────────────────────────────────────────────────────────
// Fleet health — vue agrégée multi-distributeurs (/health page)
// ──────────────────────────────────────────────────────────────────────────

export const FLEET_ALERTS = [
  'offline',
  'no_heartbeat_24h',
  'high_cpu_temp',
  'weak_signal',
  'low_memory',
  'open_critical',
] as const
export type FleetAlert = typeof FLEET_ALERTS[number]

export const FleetHealthRow = z.object({
  distributor: z.object({
    id: z.string().uuid(),
    name: z.string(),
    serialNumber: z.string(),
    status: DistributorStatus,
    communeName: z.string().nullable(),
    firmwareVersion: z.string().nullable(),
    lastSeenAt: z.string().datetime().nullable(),
  }),
  latest: z.object({
    receivedAt: z.string().datetime().nullable(),
    cpuTempC: z.number().nullable(),
    rssiDbm: z.number().int().nullable(),
    freeMemMb: z.number().int().nullable(),
    uptimeSeconds: z.number().int().nullable(),
  }),
  openTickets: z.number().int(),
  criticalTickets: z.number().int(),
  alerts: z.array(z.enum(FLEET_ALERTS)),
})

export type FleetHealthRow = z.infer<typeof FleetHealthRow>

export const FleetHealthDashboard = z.object({
  generatedAt: z.string().datetime(),
  total: z.number().int(),
  withAlerts: z.number().int(),
  rows: z.array(FleetHealthRow),
})

export type FleetHealthDashboard = z.infer<typeof FleetHealthDashboard>

export async function fetchFleetHealth(): Promise<FleetHealthDashboard> {
  const res = await fetch(`${API_URL}/v1/admin/distributors/fleet-health`, {
    headers: { ...(await authHeaders()) },
    cache: 'no-store',
    next: { tags: ['distributors', 'fleet-health'] },
  })
  if (!res.ok) await throwApiError(res)
  return FleetHealthDashboard.parse(await res.json())
}

export const Invite = z.object({
  token: z.string().min(20),
  inviteUrl: z.string().url(),
  email: z.string().email(),
  communeId: z.string().uuid(),
  expiresAt: z.string().datetime(),
})

export type Invite = z.infer<typeof Invite>

export const InviteCreateInput = z.object({
  email:     z.string().email().max(180),
  // Optionnel : un super_admin choisit la commune, un admin est forcé à la sienne.
  communeId: z.string().uuid().optional(),
})

export type InviteCreateInput = z.infer<typeof InviteCreateInput>

export async function createInvite(input: InviteCreateInput): Promise<Invite> {
  const body = InviteCreateInput.parse(input)
  const res = await fetch(`${API_URL}/v1/admin/invites`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...(await authHeaders()) },
    body: JSON.stringify(body),
    cache: 'no-store',
  })
  if (!res.ok) await throwApiError(res)
  return Invite.parse(await res.json())
}

export const INVITE_STATUSES = ['pending', 'accepted', 'expired'] as const
export type InviteStatus = typeof INVITE_STATUSES[number]

export const InviteSummary = z.object({
  token: z.string(),
  email: z.string().email(),
  communeId: z.string().uuid(),
  communeName: z.string(),
  status: z.enum(INVITE_STATUSES),
  expiresAt: z.string().datetime(),
  acceptedAt: z.string().datetime().nullable(),
  createdAt: z.string().datetime(),
})

export type InviteSummary = z.infer<typeof InviteSummary>

const ListInvites = z.object({ items: z.array(InviteSummary) })

export async function fetchInvites(communeId?: string): Promise<InviteSummary[]> {
  const qs = communeId ? `?communeId=${encodeURIComponent(communeId)}` : ''
  const res = await fetch(`${API_URL}/v1/admin/invites${qs}`, {
    headers: { ...(await authHeaders()) },
    cache: 'no-store',
    next: { tags: ['invites'] },
  })
  if (!res.ok) await throwApiError(res)
  return ListInvites.parse(await res.json()).items
}

export async function resendInvite(token: string): Promise<Invite> {
  const res = await fetch(`${API_URL}/v1/admin/invites/${encodeURIComponent(token)}/resend`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...(await authHeaders()) },
    body: JSON.stringify({}),
    cache: 'no-store',
  })
  if (!res.ok) await throwApiError(res)
  return Invite.parse(await res.json())
}

export async function revokeInvite(token: string): Promise<void> {
  const res = await fetch(`${API_URL}/v1/admin/invites/${encodeURIComponent(token)}`, {
    method: 'DELETE',
    headers: { ...(await authHeaders()) },
    cache: 'no-store',
  })
  if (!res.ok) await throwApiError(res)
}

const ListAdminItemTypes = z.object({ items: z.array(ItemTypeAdmin) })
const ListItems          = z.object({ items: z.array(Item) })

export async function fetchAdminItemTypes(): Promise<ItemTypeAdmin[]> {
  const res = await fetch(`${API_URL}/v1/admin/item-types`, {
    headers: { ...(await authHeaders()) },
    cache: 'no-store',
    next: { tags: ['item-types'] },
  })
  if (!res.ok) await throwApiError(res)
  return ListAdminItemTypes.parse(await res.json()).items
}

export async function fetchAdminItemType(id: string): Promise<ItemTypeAdmin> {
  const res = await fetch(`${API_URL}/v1/admin/item-types/${id}`, {
    headers: { ...(await authHeaders()) },
    cache: 'no-store',
    next: { tags: ['item-types', `item-type:${id}`] },
  })
  if (res.status === 404) throw new ApiError(404, 'item_type_not_found')
  if (!res.ok) await throwApiError(res)
  return ItemTypeAdmin.parse(await res.json())
}

export async function createItemType(input: ItemTypeCreateInput): Promise<ItemTypeAdmin> {
  const body = ItemTypeCreateInput.parse(input)
  const res = await fetch(`${API_URL}/v1/admin/item-types`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...(await authHeaders()) },
    body: JSON.stringify(body),
    cache: 'no-store',
  })
  if (!res.ok) await throwApiError(res)
  return ItemTypeAdmin.parse(await res.json())
}

export async function updateItemType(id: string, input: ItemTypeUpdateInput): Promise<ItemTypeAdmin> {
  const body = ItemTypeUpdateInput.parse(input)
  const res = await fetch(`${API_URL}/v1/admin/item-types/${id}`, {
    method: 'PUT',
    headers: { 'content-type': 'application/json', ...(await authHeaders()) },
    body: JSON.stringify(body),
    cache: 'no-store',
  })
  if (!res.ok) await throwApiError(res)
  return ItemTypeAdmin.parse(await res.json())
}

export async function deleteItemType(id: string): Promise<void> {
  const res = await fetch(`${API_URL}/v1/admin/item-types/${id}`, {
    method: 'DELETE',
    headers: { ...(await authHeaders()) },
    cache: 'no-store',
  })
  if (!res.ok) await throwApiError(res)
}

export type ItemFilters = {
  itemTypeId?: string
  condition?: ItemCondition
  distributorId?: string
  currentLockerId?: string
  q?: string
}

export async function fetchItems(filters: ItemFilters = {}): Promise<Item[]> {
  const params = new URLSearchParams()
  if (filters.itemTypeId) params.set('itemTypeId', filters.itemTypeId)
  if (filters.condition)  params.set('condition', filters.condition)
  if (filters.distributorId) params.set('distributorId', filters.distributorId)
  if (filters.currentLockerId) params.set('currentLockerId', filters.currentLockerId)
  if (filters.q) params.set('q', filters.q)
  const qs = params.toString()
  const res = await fetch(`${API_URL}/v1/admin/items${qs ? `?${qs}` : ''}`, {
    headers: { ...(await authHeaders()) },
    cache: 'no-store',
    next: { tags: ['items'] },
  })
  if (!res.ok) await throwApiError(res)
  return ListItems.parse(await res.json()).items
}

export async function fetchItem(id: string): Promise<Item> {
  const res = await fetch(`${API_URL}/v1/admin/items/${id}`, {
    headers: { ...(await authHeaders()) },
    cache: 'no-store',
    next: { tags: ['items', `item:${id}`] },
  })
  if (res.status === 404) throw new ApiError(404, 'item_not_found')
  if (!res.ok) await throwApiError(res)
  return Item.parse(await res.json())
}

export async function createItem(input: ItemCreateInput): Promise<Item> {
  const body = ItemCreateInput.parse(input)
  const res = await fetch(`${API_URL}/v1/admin/items`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...(await authHeaders()) },
    body: JSON.stringify(body),
    cache: 'no-store',
  })
  if (!res.ok) await throwApiError(res)
  return Item.parse(await res.json())
}

export async function updateItem(id: string, input: ItemUpdateInput): Promise<Item> {
  const body = ItemUpdateInput.parse(input)
  const res = await fetch(`${API_URL}/v1/admin/items/${id}`, {
    method: 'PUT',
    headers: { 'content-type': 'application/json', ...(await authHeaders()) },
    body: JSON.stringify(body),
    cache: 'no-store',
  })
  if (!res.ok) await throwApiError(res)
  return Item.parse(await res.json())
}

// ─── Tarification : pricing_rules (modèle slots PR 0008, day pass PR 0009) ─

export const DAY_PASS_MINUTES = 1440 as const

export const SLOT_DURATIONS = [30, 60, 90, 120, 1440] as const
export type SlotDurationMinutes = typeof SLOT_DURATIONS[number]

export function isDayPassDuration(d: number): boolean {
  return d === DAY_PASS_MINUTES
}

/** Libellé court d'une durée pour l'affichage UI. */
export function formatDurationLabel(min: number): string {
  if (min === DAY_PASS_MINUTES) return 'Journée'
  if (min < 60) return `${min} min`
  const h = Math.floor(min / 60)
  const r = min % 60
  return r === 0 ? `${h} h` : `${h} h ${r}`
}

export const PricingRule = z.object({
  id: z.string().uuid(),
  communeId: z.string().uuid(),
  itemTypeId: z.string().uuid(),
  itemTypeSlug: z.string(),
  itemTypeName: z.string(),
  durationMinutes: z.number().int(),
  priceCents: z.number().int().nonnegative(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
})
export type PricingRule = z.infer<typeof PricingRule>

const ListPricingRules = z.object({ items: z.array(PricingRule) })

export async function fetchPricingRules(communeId?: string): Promise<PricingRule[]> {
  const qs = communeId ? `?communeId=${encodeURIComponent(communeId)}` : ''
  const res = await fetch(`${API_URL}/v1/admin/pricing-rules${qs}`, {
    headers: { ...(await authHeaders()) },
    cache: 'no-store',
    next: { tags: ['pricing-rules'] },
  })
  if (!res.ok) await throwApiError(res)
  return ListPricingRules.parse(await res.json()).items
}

export async function upsertPricingRule(input: {
  itemTypeId: string
  durationMinutes: SlotDurationMinutes
  priceCents: number
  communeId?: string
}): Promise<PricingRule> {
  const res = await fetch(`${API_URL}/v1/admin/pricing-rules`, {
    method: 'PUT',
    headers: { 'content-type': 'application/json', ...(await authHeaders()) },
    body: JSON.stringify(input),
    cache: 'no-store',
  })
  if (!res.ok) await throwApiError(res)
  return PricingRule.parse(await res.json())
}

export async function bulkUpsertPricingRules(input: {
  rules: Array<{ itemTypeId: string; durationMinutes: SlotDurationMinutes; priceCents: number }>
  communeId?: string
}): Promise<{ applied: number }> {
  const res = await fetch(`${API_URL}/v1/admin/pricing-rules/bulk`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...(await authHeaders()) },
    body: JSON.stringify(input),
    cache: 'no-store',
  })
  if (!res.ok) await throwApiError(res)
  return z.object({ applied: z.number().int().nonnegative() }).parse(await res.json())
}

export async function deletePricingRule(id: string): Promise<void> {
  const res = await fetch(`${API_URL}/v1/admin/pricing-rules/${id}`, {
    method: 'DELETE',
    headers: { ...(await authHeaders()) },
    cache: 'no-store',
  })
  if (!res.ok) await throwApiError(res)
}

// ─── Stripe Connect (PR G1) ──────────────────────────────────────────────

export const StripeConnectStatus = z.object({
  connected: z.boolean(),
  accountId: z.string().nullable(),
  chargesEnabled: z.boolean(),
  payoutsEnabled: z.boolean(),
  onboardedAt: z.string().datetime().nullable(),
})

export type StripeConnectStatus = z.infer<typeof StripeConnectStatus>

export const StripeConnectOnboardResponse = z.object({
  url: z.string().url(),
  accountId: z.string(),
  expiresAt: z.number().int(),
})

export type StripeConnectOnboardResponse = z.infer<typeof StripeConnectOnboardResponse>

/**
 * Récupère l'état Stripe Connect de la commune scopée (admin) ou explicite
 * (super_admin → `communeId` requis).
 *
 * Renvoie 503 silencieux si l'API n'a pas STRIPE_SECRET_KEY configuré côté
 * serveur — le caller doit gérer (UI "Stripe non configuré côté serveur").
 */
export async function fetchStripeConnectStatus(
  communeId?: string,
): Promise<StripeConnectStatus | { notConfigured: true }> {
  const qs = communeId ? `?communeId=${encodeURIComponent(communeId)}` : ''
  const res = await fetch(`${API_URL}/v1/admin/stripe-connect/status${qs}`, {
    headers: { ...(await authHeaders()) },
    cache: 'no-store',
  })
  if (res.status === 503) return { notConfigured: true }
  if (!res.ok) await throwApiError(res)
  return StripeConnectStatus.parse(await res.json())
}

/**
 * Démarre l'onboarding Stripe Connect : crée l'Account Express si manquant
 * et retourne un AccountLink hosted (URL Stripe vers laquelle le caller
 * redirige immédiatement le user).
 */
export async function startStripeConnectOnboarding(
  communeId?: string,
): Promise<StripeConnectOnboardResponse> {
  const res = await fetch(`${API_URL}/v1/admin/stripe-connect/onboard`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...(await authHeaders()) },
    body: JSON.stringify(communeId ? { communeId } : {}),
    cache: 'no-store',
  })
  if (!res.ok) await throwApiError(res)
  return StripeConnectOnboardResponse.parse(await res.json())
}

/**
 * Pull le status Stripe depuis l'API Stripe et met à jour les flags en DB.
 * À appeler quand le user revient du flow Stripe-hosted (return URL) ou via
 * un bouton "Rafraîchir le statut" dans l'UI.
 */
export async function refreshStripeConnectStatus(
  communeId?: string,
): Promise<StripeConnectStatus> {
  const res = await fetch(`${API_URL}/v1/admin/stripe-connect/refresh`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...(await authHeaders()) },
    body: JSON.stringify(communeId ? { communeId } : {}),
    cache: 'no-store',
  })
  if (!res.ok) await throwApiError(res)
  return StripeConnectStatus.parse(await res.json())
}

// ─── Paiements de location (transactions) ────────────────────────────────

export const PAYMENT_STATUS = ['pending', 'succeeded', 'failed', 'cancelled', 'refunded'] as const
export type PaymentStatus = typeof PAYMENT_STATUS[number]

export const AdminPayment = z.object({
  id: z.string().uuid(),
  status: z.enum(PAYMENT_STATUS),
  amountCents: z.number().int().nonnegative(),
  currency: z.string(),
  provider: z.string(),
  createdAt: z.string().datetime(),
  paidAt: z.string().datetime().nullable(),
  reservation: z.object({
    id: z.string().uuid(),
    status: z.string(),
  }),
  user: z.object({
    id: z.string().uuid(),
    email: z.string(),
    displayName: z.string().nullable(),
  }),
  distributor: z.object({
    id: z.string().uuid(),
    name: z.string(),
  }),
  item: z.object({
    typeName: z.string(),
  }),
})

export type AdminPayment = z.infer<typeof AdminPayment>

export const AdminPaymentsPage = z.object({
  items: z.array(AdminPayment),
  nextCursor: z.string().nullable(),
})

export type AdminPaymentsPage = z.infer<typeof AdminPaymentsPage>

export type PaymentFilters = {
  status?: PaymentStatus
  cursor?: string
  limit?: number
}

/**
 * Liste paginée des paiements de location (transactions citoyennes).
 * Scope multi-tenant côté API : admin = sa commune, super_admin = tout.
 */
export async function fetchAdminPayments(filters: PaymentFilters = {}): Promise<AdminPaymentsPage> {
  const params = new URLSearchParams()
  if (filters.status) params.set('status', filters.status)
  if (filters.cursor) params.set('cursor', filters.cursor)
  if (filters.limit) params.set('limit', String(filters.limit))

  const qs = params.toString()
  const res = await fetch(`${API_URL}/v1/admin/payments${qs ? `?${qs}` : ''}`, {
    headers: { ...(await authHeaders()) },
    cache: 'no-store',
    next: { tags: ['payments'] },
  })
  if (!res.ok) await throwApiError(res)
  return AdminPaymentsPage.parse(await res.json())
}

// ─── Temps réel (WebSocket) — mint de ticket ─────────────────────────────

export const LiveTicket = z.object({
  ticket: z.string(),
  ttlSeconds: z.number().int().positive(),
})

export type LiveTicket = z.infer<typeof LiveTicket>

/**
 * Échange le cookie de session (httpOnly, illisible côté browser) contre un
 * ticket court permettant d'ouvrir le flux WebSocket `/v1/admin/live`.
 * Appelée server-side uniquement (via la route Next `/api/live-ticket`), car
 * elle a besoin du Bearer. Le client la déclenche à chaque (re)connexion —
 * un ticket est mono-usage et expire vite.
 */
export async function fetchLiveTicket(): Promise<LiveTicket> {
  const res = await fetch(`${API_URL}/v1/admin/live/ticket`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...(await authHeaders()) },
    cache: 'no-store',
  })
  if (!res.ok) await throwApiError(res)
  return LiveTicket.parse(await res.json())
}

export class ApiError extends Error {
  constructor(public status: number, public detail: string) {
    super(`API ${status}: ${detail}`)
    this.name = 'ApiError'
  }
}

async function safeErrorBody(res: Response): Promise<string> {
  try {
    const json = await res.json() as { error?: string; message?: string }
    return json.error ?? json.message ?? res.statusText
  } catch {
    return res.statusText
  }
}

// ─── Emprunts vacanciers ────────────────────────────────────────────────────
//
// Le modèle hébergement (septembre 2026). À ne pas confondre avec `reservations`,
// qui reste le modèle historique avec compte, créneau et prix : un emprunt n'a
// ni l'un, ni l'autre, ni le troisième. Ce qu'il porte, c'est un nom et un
// numéro d'emplacement — ce que le saisonnier de l'accueil cherche vraiment.

export const LoanRow = z.object({
  id: z.string().uuid(),
  borrowedAt: z.string(),
  returnedAt: z.string().nullable(),
  chargedAt: z.string().nullable(),
  /** Heures écoulées depuis la sortie, calculées côté serveur. */
  hoursOut: z.number(),
  /** Le séjour, pour un emprunt par numéro de séjour ; null en libre-service. */
  stay: z.object({
    id: z.string().uuid(),
    stayRef: z.string(),
    lastName: z.string(),
    firstName: z.string().nullable(),
    departsOn: z.string(),
  }).nullable(),
  /** Le compte, pour un emprunt en libre-service ; null sinon. */
  user: z.object({
    id: z.string().uuid(),
    displayName: z.string().nullable(),
    email: z.string(),
  }).nullable(),
  /** La caution du libre-service ; null pour un emprunt par séjour. */
  caution: z.object({
    cents: z.number().int(),
    feeCents: z.number().int(),
    status: z.enum(['none', 'scheduled', 'reminded', 'charged', 'failed', 'waived']),
    dueAt: z.string().nullable(),
    error: z.string().nullable(),
  }).nullable(),
  item: z.object({ label: z.string(), kind: z.string() }),
  distributor: z.object({
    id: z.string().uuid(),
    name: z.string(),
    serialNumber: z.string(),
  }),
  lockerNumber: z.number().int(),
})

export type LoanRow = z.infer<typeof LoanRow>

export type LoanFilters = {
  status?: 'open' | 'returned' | 'all'
  minHoursOut?: number
  limit?: number
}

export async function fetchLoans(filters: LoanFilters = {}): Promise<LoanRow[]> {
  const qs = new URLSearchParams()
  if (filters.status) qs.set('status', filters.status)
  if (filters.minHoursOut !== undefined) qs.set('minHoursOut', String(filters.minHoursOut))
  if (filters.limit !== undefined) qs.set('limit', String(filters.limit))

  const res = await fetch(`${API_URL}/v1/admin/loans?${qs.toString()}`, {
    headers: { ...(await authHeaders()) },
    cache: 'no-store',
    next: { tags: ['loans'] },
  })
  if (!res.ok) await throwApiError(res)
  return z.array(LoanRow).parse(await res.json())
}

/**
 * Marque un emprunt « passé en compte séjour ». SportLocker ne facture rien :
 * cette case dit seulement que l'établissement s'en est occupé, pour que la ligne
 * cesse de remonter tous les matins.
 */
export async function markLoanCharged(id: string, charged: boolean): Promise<void> {
  const res = await fetch(`${API_URL}/v1/admin/loans/${id}/charge`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...(await authHeaders()) },
    body: JSON.stringify({ charged }),
  })
  if (!res.ok) await throwApiError(res)
}

export async function fetchLoansDaily(days = 7): Promise<DailyPoint[]> {
  const res = await fetch(`${API_URL}/v1/admin/loans/daily?days=${days}`, {
    headers: { ...(await authHeaders()) },
    cache: 'no-store',
    next: { tags: ['loans'] },
  })
  if (!res.ok) await throwApiError(res)
  return z.array(DailyPoint).parse(await res.json())
}

// ─── Séjours ────────────────────────────────────────────────────────────────

export const StayRow = z.object({
  id: z.string().uuid(),
  stayRef: z.string(),
  lastName: z.string(),
  firstName: z.string().nullable(),
  arrivesOn: z.string(),
  departsOn: z.string(),
  hasOpenLoan: z.boolean(),
  communeName: z.string().nullable(),
})

export type StayRow = z.infer<typeof StayRow>

export const StayRejectedRow = z.object({
  line: z.number().int(),
  reason: z.string(),
  raw: z.string(),
})

export const StayImportPreview = z.object({
  rows: z.array(z.object({
    stayRef: z.string(),
    lastName: z.string(),
    firstName: z.string().nullable(),
    arrivesOn: z.string(),
    departsOn: z.string(),
  })),
  rejected: z.array(StayRejectedRow),
  mapping: z.record(z.string(), z.string()),
  ignoredColumns: z.array(z.string()),
  separator: z.string(),
  totalRows: z.number().int(),
})

export type StayImportPreview = z.infer<typeof StayImportPreview>

export const StayImportResult = z.object({
  batchId: z.string().uuid(),
  inserted: z.number().int(),
  updated: z.number().int(),
  rejected: z.array(StayRejectedRow),
})

export type StayImportResult = z.infer<typeof StayImportResult>

/**
 * `communeId` n'a de sens que pour un super-admin, et reste facultatif : sans
 * lui, il voit les séjours de tous les établissements. Un admin d'établissement
 * est cadré par son jeton, et l'API ignore ce paramètre pour lui — le passer
 * ne lui ouvrirait rien.
 */
export async function fetchStays(limit = 200, communeId?: string): Promise<StayRow[]> {
  const qs = new URLSearchParams({ limit: String(limit) })
  if (communeId) qs.set('communeId', communeId)
  const res = await fetch(`${API_URL}/v1/admin/stays?${qs.toString()}`, {
    headers: { ...(await authHeaders()) },
    cache: 'no-store',
    next: { tags: ['stays'] },
  })
  if (!res.ok) await throwApiError(res)
  return z.array(StayRow).parse(await res.json())
}

export async function previewStaysCsv(csv: string, communeId?: string): Promise<StayImportPreview> {
  const res = await fetch(`${API_URL}/v1/admin/stays/preview`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...(await authHeaders()) },
    body: JSON.stringify(communeId ? { csv, communeId } : { csv }),
  })
  if (!res.ok) await throwApiError(res)
  return StayImportPreview.parse(await res.json())
}

export async function importStaysCsv(csv: string, communeId?: string): Promise<StayImportResult> {
  const res = await fetch(`${API_URL}/v1/admin/stays/import`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...(await authHeaders()) },
    body: JSON.stringify(communeId ? { csv, communeId } : { csv }),
  })
  if (!res.ok) await throwApiError(res)
  return StayImportResult.parse(await res.json())
}
