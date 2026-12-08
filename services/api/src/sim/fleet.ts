/**
 * Simulateur de parc de bornes — état en mémoire, aucun accès base ni MQTT.
 *
 * Il sert deux usages : montrer le produit sans matériel (rendez-vous camping,
 * vitrine, app vacancier) et alimenter la carte du dashboard avec un parc qui
 * vit. Il n'est jamais monté en production (cf. `shouldEnableSim`).
 *
 * Tout ce qui est « fictif » l'est ouvertement : les noms de campings portent
 * « (démo) », les séjours sont ceux de `docs/SIMULATEUR.md`. Le simulateur ne
 * connaît ni prix, ni caution, ni compte : un emprunt est gratuit et nominatif
 * au séjour, comme dans le régime « clients » du produit.
 *
 * Le temps est simulé. `advance(ms)` fait avancer l'horloge du parc ; le
 * serveur l'appelle chaque seconde avec `1000 × SIM_SPEED`, les tests avec la
 * durée qu'ils veulent. Le hasard vient d'un générateur à graine : même graine,
 * même parc, mêmes évènements.
 */
import { randomUUID } from 'node:crypto'

import type { ItemKind } from '@sportlocker/types'

import { normalizeName } from '../lib/item-kind.js'

// ─── Types publics ──────────────────────────────────────────────────────────

export type KioskStatus = 'online' | 'offline' | 'door_open' | 'low_stock'
export type LockerState = 'idle' | 'active' | 'returning' | 'maintenance'

export const SCENARIOS = ['journee-calme', 'pic-apres-midi', 'panne-reseau', 'non-rendu'] as const
export type ScenarioName = (typeof SCENARIOS)[number]

export type SimEventType =
  | 'loan_started'
  | 'loan_returned'
  | 'overdue'
  | 'offline'
  | 'online'
  | 'door_open'

export interface SimEvent {
  type: SimEventType
  serial: string
  /** Numéro peint sur la porte (1..8). 0 pour un évènement de la borne entière. */
  locker: number
  at: string
  kind?: ItemKind
}

export interface LockerView {
  n: number
  state: LockerState
  kind: ItemKind | null
}

export interface KioskView {
  serial: string
  status: KioskStatus
  available: number
  lastSeen: string
  lockers: LockerView[]
}

export interface SiteView {
  id: string
  name: string
  lat: number
  lng: number
  kiosks: KioskView[]
}

export interface FleetView {
  updatedAt: string
  sites: SiteView[]
}

export interface ScenarioView {
  name: ScenarioName
  since: string
  speed: number
  overdueAfterMin: number
}

export interface PublicItem {
  itemTypeId: string
  label: string
  kind: ItemKind
  available: number
  cautionCents: number
}

export interface PublicKiosk {
  serial: string
  siteName: string
  regime: 'clients'
  feeCents: number
  chargeDelayHours: number
  items: PublicItem[]
}

export interface LoanView {
  id: string
  itemLabel: string
  kind: ItemKind
  lockerNumber: number
  borrowedAt: string
  serial: string
  siteName: string
}

export interface OpenLoanView extends LoanView {
  /** Emprunt déclenché par le simulateur (sans séjour) plutôt que par une personne. */
  auto: boolean
  overdue: boolean
}

export interface IdentityView {
  stayId: string
  guestName: string
  activeLoan: LoanView | null
}

export type IdentifyResult =
  | { ok: true; identity: IdentityView }
  | { ok: false; error: 'kiosk_not_found' | 'stay_not_found' }

export type BorrowResult =
  | { ok: true; loan: LoanView }
  | {
      ok: false
      error:
        | 'kiosk_not_found'
        | 'stay_not_found'
        | 'item_unavailable'
        | 'loan_already_active'
        | 'locker_stuck'
    }

export type ReturnResultView =
  | { ok: true; lockerNumber: number }
  | { ok: false; error: 'loan_not_found' | 'no_free_locker' | 'locker_stuck' }

export interface FleetOptions {
  seed?: number
  /** Facteur d'accélération annoncé par `GET /v1/sim/scenario` (le serveur s'en sert pour cadencer `advance`). */
  speed?: number
  /** Âge d'un emprunt, en minutes simulées, au-delà duquel il est « non rendu ». */
  overdueAfterMin?: number
  /** Instant de départ de l'horloge simulée. */
  startAt?: Date
  /** Horloge réelle, pour la durée de vie des `stayId`. Injectable pour les tests. */
  wallNow?: () => number
}

// ─── Données fictives ───────────────────────────────────────────────────────

interface CatalogItem {
  id: string
  label: string
  kind: ItemKind
}

/** Le catalogue de toutes les bornes simulées. Les UUID sont fixes : l'app les met en cache. */
export const CATALOGUE: readonly CatalogItem[] = [
  { id: '6f1c0a10-0000-4000-8000-000000000001', label: 'Ballon de football', kind: 'ballon' },
  { id: '6f1c0a10-0000-4000-8000-000000000002', label: 'Ballon de basket', kind: 'basket' },
  { id: '6f1c0a10-0000-4000-8000-000000000003', label: 'Ballon de volley', kind: 'volley' },
  { id: '6f1c0a10-0000-4000-8000-000000000004', label: 'Raquettes de ping-pong', kind: 'pingpong' },
  { id: '6f1c0a10-0000-4000-8000-000000000005', label: 'Raquettes de badminton', kind: 'badminton' },
  { id: '6f1c0a10-0000-4000-8000-000000000006', label: 'Boules de pétanque', kind: 'boule' },
  { id: '6f1c0a10-0000-4000-8000-000000000007', label: 'Frisbee', kind: 'disque' },
]

interface SiteDef {
  id: string
  name: string
  lat: number
  lng: number
  serials: string[]
}

/** Six campings inventés, sur la côte atlantique. Aucun ne correspond à un établissement réel. */
const SITES: readonly SiteDef[] = [
  { id: 'site-dunes', name: 'Camping Les Dunes (démo)', lat: 46.7915, lng: -2.0587, serials: ['SL-001', 'SL-002'] },
  { id: 'site-mouettes', name: 'Camping Les Mouettes (démo)', lat: 46.3443, lng: -1.4391, serials: ['SL-003'] },
  { id: 'site-pavois', name: 'Camping Le Grand Pavois (démo)', lat: 47.0968, lng: -2.0412, serials: ['SL-004', 'SL-005'] },
  { id: 'site-pins', name: 'Camping Les Pins de La Baule (démo)', lat: 47.2867, lng: -2.3921, serials: ['SL-006'] },
  { id: 'site-embruns', name: 'Camping Les Embruns (démo)', lat: 45.8352, lng: -1.2098, serials: ['SL-007'] },
  { id: 'site-mimosas', name: 'Camping Les Mimosas (démo)', lat: 45.6395, lng: -1.0301, serials: ['SL-008'] },
]

interface StayDef {
  ref: string
  firstName: string
  lastName: string
}

/** Séjours fictifs, valables sur toutes les bornes simulées. */
export const STAYS: readonly StayDef[] = [
  { ref: '214', firstName: 'Camille', lastName: 'Martin' },
  { ref: '118', firstName: 'Léa', lastName: 'Dupont' },
  { ref: '305', firstName: 'Hugo', lastName: 'Lefèvre' },
  { ref: '42', firstName: 'Inès', lastName: 'Garcia' },
  { ref: '77', firstName: 'Minh', lastName: 'Nguyen' },
]

// ─── Réglages ───────────────────────────────────────────────────────────────

const LOCKERS_PER_KIOSK = 8
const STEP_MS = 30_000
const DOOR_OPEN_MS = 20_000
const LOW_STOCK_AT = 2
const STAY_TOKEN_TTL_MS = 30 * 60_000
const OUTAGE_MS = 30 * 60_000
const RETRY_RETURN_MS = 5 * 60_000
const MIN = 60_000

const SCENARIO_RATE_PER_HOUR: Record<ScenarioName, number> = {
  'journee-calme': 2.5,
  'pic-apres-midi': 18,
  'panne-reseau': 2.5,
  'non-rendu': 2.5,
}
const SCENARIO_DURATION_MIN: Record<ScenarioName, [number, number]> = {
  'journee-calme': [20, 90],
  'pic-apres-midi': [40, 100],
  'panne-reseau': [20, 90],
  'non-rendu': [20, 90],
}
/** Indices des bornes coupées par le scénario « panne-reseau » (SL-002 et SL-005). */
const OUTAGE_KIOSK_INDEXES = [1, 4]
/** Nombre d'emprunts jamais rendus que « non-rendu » dépose d'un coup. */
const UNRETURNED_AT_START = 6
/** Part des nouveaux emprunts du simulateur qui ne reviennent jamais, sous « non-rendu ». */
const UNRETURNED_SHARE = 0.6

/** Générateur à graine (mulberry32). */
function makeRng(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// ─── État interne ───────────────────────────────────────────────────────────

interface Locker {
  n: number
  state: LockerState
  /** Article rangé (idle), pris (active) ou déposé (returning). Null = casier vide. */
  item: CatalogItem | null
  /** Instant simulé où la porte se referme. */
  until: number | null
}

interface Kiosk {
  serial: string
  site: SiteDef
  offline: boolean
  recoverAt: number | null
  lastSeen: number
  lockers: Locker[]
}

interface Loan {
  id: string
  serial: string
  item: CatalogItem
  lockerN: number
  borrowedAt: number
  stayRef: string | null
  auto: boolean
  returnAt: number | null
  overdueAt: number
  overdueEmitted: boolean
  returnedAt: number | null
}

interface StayToken {
  stayRef: string
  serial: string
  expiresAt: number
}

export type Listener = (event: SimEvent) => void

const EVENT_BUFFER = 100

export class Fleet {
  private readonly seed: number
  private readonly speed: number
  private readonly overdueAfterMs: number
  private readonly wallNow: () => number

  private rng: () => number
  private t: number
  private kiosks: Kiosk[] = []
  private loans: Loan[] = []
  private tokens = new Map<string, StayToken>()
  private events: SimEvent[] = []
  private listeners = new Set<Listener>()
  private scenarioName: ScenarioName = 'journee-calme'
  private scenarioSince: number

  constructor(opts: FleetOptions = {}) {
    this.seed = opts.seed ?? 20261208
    this.speed = opts.speed ?? 1
    this.overdueAfterMs = (opts.overdueAfterMin ?? 120) * MIN
    this.wallNow = opts.wallNow ?? Date.now
    this.t = (opts.startAt ?? new Date()).getTime()
    this.rng = makeRng(this.seed)
    this.scenarioSince = this.t
    this.build()
  }

  // ── Lecture ──────────────────────────────────────────────────────────────

  now(): Date {
    return new Date(this.t)
  }

  fleet(): FleetView {
    return {
      updatedAt: new Date(this.t).toISOString(),
      sites: SITES.map((site) => ({
        id: site.id,
        name: site.name,
        lat: site.lat,
        lng: site.lng,
        kiosks: this.kiosks.filter((k) => k.site.id === site.id).map((k) => this.kioskView(k)),
      })),
    }
  }

  scenario(): ScenarioView {
    return {
      name: this.scenarioName,
      since: new Date(this.scenarioSince).toISOString(),
      speed: this.speed,
      overdueAfterMin: this.overdueAfterMs / MIN,
    }
  }

  recentEvents(): SimEvent[] {
    return [...this.events]
  }

  openLoans(): OpenLoanView[] {
    return this.loans
      .filter((l) => l.returnedAt === null)
      .map((l) => ({ ...this.loanView(l), auto: l.auto, overdue: this.t >= l.overdueAt }))
  }

  subscribe(fn: Listener): () => void {
    this.listeners.add(fn)
    return () => {
      this.listeners.delete(fn)
    }
  }

  // ── Pilotage ─────────────────────────────────────────────────────────────

  reset(): void {
    this.rng = makeRng(this.seed)
    this.loans = []
    this.tokens.clear()
    this.events = []
    this.scenarioName = 'journee-calme'
    this.scenarioSince = this.t
    this.build()
  }

  setScenario(name: ScenarioName): void {
    this.scenarioName = name
    this.scenarioSince = this.t

    if (name === 'panne-reseau') {
      for (const i of OUTAGE_KIOSK_INDEXES) {
        const kiosk = this.kiosks[i]
        if (kiosk && !kiosk.offline) {
          kiosk.offline = true
          kiosk.recoverAt = this.t + OUTAGE_MS
          this.emit('offline', kiosk.serial, 0)
        }
      }
    }

    if (name === 'non-rendu') {
      // Six emprunts partis depuis presque assez longtemps pour être en retard :
      // le premier « overdue » arrive cinq minutes simulées plus tard.
      const backdate = this.overdueAfterMs - 5 * MIN
      for (const kiosk of this.kiosks.slice(0, UNRETURNED_AT_START)) {
        if (kiosk.offline) continue
        const locker = this.pickStocked(kiosk)
        if (locker) this.openLoan(kiosk, locker, { stayRef: null, auto: true, returnAt: null, borrowedAt: this.t - backdate })
      }
    }
  }

  /** Fait avancer l'horloge du parc, par pas de 30 s simulées. */
  advance(simMs: number): void {
    let left = Math.max(0, simMs)
    while (left > 0) {
      const dt = Math.min(STEP_MS, left)
      this.step(dt)
      left -= dt
    }
  }

  // ── Parcours vacancier ───────────────────────────────────────────────────

  kioskPublic(serial: string): PublicKiosk | null {
    const kiosk = this.find(serial)
    if (!kiosk) return null
    return {
      serial: kiosk.serial,
      siteName: kiosk.site.name,
      regime: 'clients',
      feeCents: 0,
      chargeDelayHours: 24,
      items: CATALOGUE.map((c) => ({
        itemTypeId: c.id,
        label: c.label,
        kind: c.kind,
        available: kiosk.lockers.filter((l) => l.state === 'idle' && l.item?.id === c.id).length,
        cautionCents: 0,
      })),
    }
  }

  identify(serial: string, stayRef: string, lastName: string): IdentifyResult {
    const kiosk = this.find(serial)
    if (!kiosk) return { ok: false, error: 'kiosk_not_found' }

    const wanted = normalizeName(lastName)
    const ref = stayRef.trim()
    const stay = STAYS.find((s) => s.ref === ref && normalizeName(s.lastName) === wanted)
    if (!stay) return { ok: false, error: 'stay_not_found' }

    const token = randomUUID()
    this.tokens.set(token, { stayRef: stay.ref, serial: kiosk.serial, expiresAt: this.wallNow() + STAY_TOKEN_TTL_MS })

    const live = this.loans.find((l) => l.stayRef === stay.ref && l.returnedAt === null)
    return {
      ok: true,
      identity: {
        stayId: token,
        guestName: `${stay.firstName} ${stay.lastName}`,
        activeLoan: live ? this.loanView(live) : null,
      },
    }
  }

  borrow(serial: string, stayToken: string | undefined, itemTypeId: string): BorrowResult {
    const kiosk = this.find(serial)
    if (!kiosk) return { ok: false, error: 'kiosk_not_found' }

    const stayRef = this.readToken(stayToken, kiosk.serial)
    if (stayRef === null) return { ok: false, error: 'stay_not_found' }

    if (kiosk.offline) return { ok: false, error: 'locker_stuck' }
    if (this.loans.some((l) => l.stayRef === stayRef && l.returnedAt === null)) {
      return { ok: false, error: 'loan_already_active' }
    }

    const locker = kiosk.lockers.find((l) => l.state === 'idle' && l.item?.id === itemTypeId)
    if (!locker) return { ok: false, error: 'item_unavailable' }

    const loan = this.openLoan(kiosk, locker, { stayRef, auto: false, returnAt: null, borrowedAt: this.t })
    return { ok: true, loan: this.loanView(loan) }
  }

  loan(loanId: string): LoanView | null {
    const loan = this.loans.find((l) => l.id === loanId && l.returnedAt === null)
    return loan ? this.loanView(loan) : null
  }

  giveBack(loanId: string): ReturnResultView {
    const loan = this.loans.find((l) => l.id === loanId && l.returnedAt === null)
    if (!loan) return { ok: false, error: 'loan_not_found' }
    const kiosk = this.find(loan.serial)
    if (!kiosk || kiosk.offline) return { ok: false, error: 'locker_stuck' }

    const free = kiosk.lockers.find((l) => l.state === 'idle' && l.item === null)
    if (!free) return { ok: false, error: 'no_free_locker' }

    free.state = 'returning'
    free.item = loan.item
    free.until = this.t + DOOR_OPEN_MS
    loan.returnedAt = this.t
    this.emit('door_open', kiosk.serial, free.n, loan.item.kind)
    this.emit('loan_returned', kiosk.serial, free.n, loan.item.kind)
    return { ok: true, lockerNumber: free.n }
  }

  // ── Mécanique interne ────────────────────────────────────────────────────

  private build(): void {
    this.kiosks = SITES.flatMap((site) => site.serials.map((serial) => ({ site, serial })))
      .map(({ site, serial }, index) => ({
        serial,
        site,
        offline: false,
        recoverAt: null,
        lastSeen: this.t,
        lockers: Array.from({ length: LOCKERS_PER_KIOSK }, (_, i): Locker => {
          const n = i + 1
          // Sept articles et un casier vide pour les retours. SL-004 en garde un en panne.
          if (n === LOCKERS_PER_KIOSK) {
            const broken = serial === 'SL-004'
            return { n, state: broken ? 'maintenance' : 'idle', item: null, until: null }
          }
          return { n, state: 'idle', item: CATALOGUE[(i + index) % CATALOGUE.length] ?? null, until: null }
        }),
      }))

    // Un séjour a déjà un article dehors : l'app propose de rendre dès l'identification.
    const first = this.kiosks[0]
    const basket = first?.lockers.find((l) => l.item?.kind === 'basket')
    if (first && basket) {
      this.openLoan(first, basket, {
        stayRef: '305',
        auto: false,
        returnAt: null,
        borrowedAt: this.t - 40 * MIN,
        silent: true,
      })
      // La porte est déjà refermée depuis longtemps : le casier est vide.
      basket.state = 'idle'
      basket.item = null
      basket.until = null
    }
  }

  private find(serial: string): Kiosk | undefined {
    return this.kiosks.find((k) => k.serial === serial)
  }

  private readToken(token: string | undefined, serial: string): string | null {
    if (!token) return null
    const claims = this.tokens.get(token)
    if (!claims) return null
    if (claims.expiresAt <= this.wallNow()) {
      this.tokens.delete(token)
      return null
    }
    return claims.serial === serial ? claims.stayRef : null
  }

  private pickStocked(kiosk: Kiosk): Locker | undefined {
    const stocked = kiosk.lockers.filter((l) => l.state === 'idle' && l.item !== null)
    if (stocked.length === 0) return undefined
    return stocked[Math.floor(this.rng() * stocked.length)]
  }

  private openLoan(
    kiosk: Kiosk,
    locker: Locker,
    opts: { stayRef: string | null; auto: boolean; returnAt: number | null; borrowedAt: number; silent?: boolean },
  ): Loan {
    const item = locker.item as CatalogItem
    const loan: Loan = {
      id: randomUUID(),
      serial: kiosk.serial,
      item,
      lockerN: locker.n,
      borrowedAt: opts.borrowedAt,
      stayRef: opts.stayRef,
      auto: opts.auto,
      returnAt: opts.returnAt,
      overdueAt: opts.borrowedAt + this.overdueAfterMs,
      overdueEmitted: false,
      returnedAt: null,
    }
    this.loans.push(loan)
    // Porte ouverte le temps de prendre l'article, puis casier vide.
    locker.state = 'active'
    locker.until = this.t + DOOR_OPEN_MS
    if (!opts.silent) {
      this.emit('door_open', kiosk.serial, locker.n, item.kind)
      this.emit('loan_started', kiosk.serial, locker.n, item.kind)
    }
    return loan
  }

  private step(dt: number): void {
    this.t += dt

    for (const kiosk of this.kiosks) {
      if (kiosk.offline && kiosk.recoverAt !== null && kiosk.recoverAt <= this.t) {
        kiosk.offline = false
        kiosk.recoverAt = null
        this.emit('online', kiosk.serial, 0)
      }
      if (!kiosk.offline) kiosk.lastSeen = this.t

      for (const locker of kiosk.lockers) {
        if (locker.until === null || locker.until > this.t) continue
        locker.until = null
        if (locker.state === 'active') {
          locker.state = 'idle'
          locker.item = null
        } else if (locker.state === 'returning') {
          locker.state = 'idle'
        }
      }
    }

    for (const loan of this.loans) {
      if (loan.returnedAt !== null) continue
      if (loan.returnAt !== null && loan.returnAt <= this.t) {
        const res = this.giveBack(loan.id)
        if (!res.ok) loan.returnAt = this.t + RETRY_RETURN_MS
      }
    }

    for (const loan of this.loans) {
      if (loan.returnedAt === null && !loan.overdueEmitted && this.t >= loan.overdueAt) {
        loan.overdueEmitted = true
        this.emit('overdue', loan.serial, loan.lockerN, loan.item.kind)
      }
    }

    const perStep = (SCENARIO_RATE_PER_HOUR[this.scenarioName] * dt) / (60 * MIN)
    for (const kiosk of this.kiosks) {
      if (kiosk.offline || this.rng() >= perStep) continue
      const locker = this.pickStocked(kiosk)
      if (!locker) continue
      const [lo, hi] = SCENARIO_DURATION_MIN[this.scenarioName]
      const stays = this.scenarioName === 'non-rendu' && this.rng() < UNRETURNED_SHARE
      const returnAt = stays ? null : this.t + (lo + this.rng() * (hi - lo)) * MIN
      this.openLoan(kiosk, locker, { stayRef: null, auto: true, returnAt, borrowedAt: this.t })
    }
  }

  private emit(type: SimEventType, serial: string, locker: number, kind?: ItemKind): void {
    const event: SimEvent = { type, serial, locker, at: new Date(this.t).toISOString(), ...(kind ? { kind } : {}) }
    this.events.push(event)
    if (this.events.length > EVENT_BUFFER) this.events.shift()
    for (const fn of this.listeners) fn(event)
  }

  private loanView(loan: Loan): LoanView {
    const kiosk = this.find(loan.serial)
    return {
      id: loan.id,
      itemLabel: loan.item.label,
      kind: loan.item.kind,
      lockerNumber: loan.lockerN,
      borrowedAt: new Date(loan.borrowedAt).toISOString(),
      serial: loan.serial,
      siteName: kiosk?.site.name ?? '',
    }
  }

  private kioskView(kiosk: Kiosk): KioskView {
    const available = kiosk.lockers.filter((l) => l.state === 'idle' && l.item !== null).length
    const doorOpen = kiosk.lockers.some((l) => l.state === 'active' || l.state === 'returning')
    let status: KioskStatus = 'online'
    if (kiosk.offline) status = 'offline'
    else if (doorOpen) status = 'door_open'
    else if (available <= LOW_STOCK_AT) status = 'low_stock'

    return {
      serial: kiosk.serial,
      status,
      available,
      lastSeen: new Date(kiosk.lastSeen).toISOString(),
      lockers: kiosk.lockers.map((l) => ({
        n: l.n,
        state: l.state,
        // Un casier qui s'ouvre ou se referme montre l'article en mouvement ;
        // un casier idle sans article est libre ; en maintenance, rien à dire.
        kind: l.state === 'maintenance' ? null : (l.item?.kind ?? null),
      })),
    }
  }
}

/**
 * Le simulateur ne se monte jamais en production, quelle que soit la variable.
 * Même esprit que `/v1/dev` : une variable d'environnement oubliée ne doit pas
 * exposer des routes de démonstration sur la vraie API.
 *
 * Une seule exception : un service de démonstration séparé, que le garde-fou
 * (`sim/guard.ts`) a validé (`demoServer` vrai). Sans ce verdict, la règle
 * ci-dessus reste absolue.
 */
export function shouldEnableSim(simFleet: boolean | undefined, nodeEnv: string, demoServer = false): boolean {
  return simFleet === true && (nodeEnv !== 'production' || demoServer === true)
}
