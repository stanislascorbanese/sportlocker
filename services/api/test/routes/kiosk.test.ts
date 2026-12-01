/**
 * Tests d'intégration du parcours vacancier (`/v1/kiosk/*`).
 *
 * Couvre le parcours complet — je scanne, je m'identifie, j'emprunte, je rends —
 * et chacun des sept codes d'erreur du contrat, parce que l'app n'a que le code
 * pour choisir quoi afficher : un code faux donne un écran faux.
 *
 * Base de données : par défaut un conteneur Postgres jetable, comme le reste de
 * la suite. `TEST_PG_URL` permet de viser une base déjà lancée — utile sur une
 * machine sans Docker, où le reste de la suite ne tourne pas.
 */
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql'
import { GenericContainer, type StartedTestContainer } from 'testcontainers'
import postgres from 'postgres'
import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import type { FastifyInstance } from 'fastify'

import { seedUser, signSession } from '../helpers/seed.js'

const HERE = dirname(fileURLToPath(import.meta.url))
const REPO_ROOT = join(HERE, '..', '..', '..', '..')
const SCHEMA_PATH = join(REPO_ROOT, 'database', 'schema.sql')
const MIGRATIONS = [
  join(REPO_ROOT, 'database', 'migrations', '0001_fn_locker_is_available.sql'),
  join(REPO_ROOT, 'database', 'migrations', '0021_stays_and_loans.sql'),
  join(REPO_ROOT, 'database', 'migrations', '0022_libre_service.sql'),
]

let pgContainer: StartedPostgreSqlContainer | undefined
let redisContainer: StartedTestContainer | undefined
let pgSql: ReturnType<typeof postgres>
let app: FastifyInstance

// ─── Fixtures ──────────────────────────────────────────────────────────────

async function seedCommune(): Promise<string> {
  const id = randomUUID()
  const insee = String(10000 + Math.floor(Math.random() * 70000))
  await pgSql`INSERT INTO communes (id, insee_code, name, postal_code, department, region)
    VALUES (${id}, ${insee}, 'Camping Test', '85160', '85', 'PDL')`
  return id
}

async function seedKiosk(communeId: string, lockerCount = 4): Promise<{ id: string; serial: string }> {
  const id = randomUUID()
  const serial = 'SL-' + id.slice(0, 8)
  await pgSql`INSERT INTO distributors
    (id, serial_number, commune_id, name, status, locker_count)
    VALUES (${id}, ${serial}, ${communeId}, 'Camping des Dunes', 'online', ${lockerCount})`
  return { id, serial }
}

async function seedLocker(distributorId: string, position: number): Promise<string> {
  const id = randomUUID()
  await pgSql`INSERT INTO lockers (id, distributor_id, position, state)
    VALUES (${id}, ${distributorId}, ${position}, 'idle')`
  return id
}

async function seedItemType(name: string, slug: string): Promise<string> {
  const id = randomUUID()
  await pgSql`INSERT INTO item_types (id, slug, name, category, caution_cents, max_duration_minutes)
    VALUES (${id}, ${slug + '-' + id.slice(0, 6)}, ${name}, 'sport', 0, 240)`
  return id
}

/** Pose un exemplaire dans un casier — c'est l'état « garni ». */
async function seedItemInLocker(itemTypeId: string, lockerId: string): Promise<string> {
  const id = randomUUID()
  await pgSql`INSERT INTO items (id, item_type_id, rfid_tag, current_locker_id)
    VALUES (${id}, ${itemTypeId}, ${'rfid-' + id.slice(0, 10)}, ${lockerId})`
  await pgSql`UPDATE lockers SET current_item_id = ${id} WHERE id = ${lockerId}`
  return id
}

async function seedStay(
  communeId: string,
  opts: { ref: string; lastName: string; firstName?: string; from?: string; to?: string } ,
): Promise<string> {
  const id = randomUUID()
  const from = opts.from ?? new Date(Date.now() - 86_400_000).toISOString().slice(0, 10)
  const to = opts.to ?? new Date(Date.now() + 5 * 86_400_000).toISOString().slice(0, 10)
  await pgSql`INSERT INTO stays (id, commune_id, stay_ref, last_name, first_name, arrives_on, departs_on)
    VALUES (${id}, ${communeId}, ${opts.ref}, ${opts.lastName}, ${opts.firstName ?? null}, ${from}, ${to})`
  return id
}

// ─── Boot ──────────────────────────────────────────────────────────────────

beforeAll(async () => {
  let databaseUrl = process.env.TEST_PG_URL
  if (!databaseUrl) {
    pgContainer = await new PostgreSqlContainer('postgres:16-alpine')
      .withDatabase('sportlocker_test')
      .withUsername('test')
      .withPassword('test')
      .start()
    databaseUrl = pgContainer.getConnectionUri()
  }

  let redisUrl = process.env.TEST_REDIS_URL
  if (!redisUrl) {
    redisContainer = await new GenericContainer('redis:7-alpine').withExposedPorts(6379).start()
    redisUrl = `redis://${redisContainer.getHost()}:${redisContainer.getMappedPort(6379)}`
  }

  process.env.NODE_ENV = 'test'
  process.env.DATABASE_URL = databaseUrl
  process.env.REDIS_URL = redisUrl
  process.env.JWT_SESSION_SECRET = 'a'.repeat(64)
  process.env.JWT_DEVICE_SECRET = 'b'.repeat(64)
  process.env.LOG_LEVEL = 'fatal'

  pgSql = postgres(databaseUrl, { onnotice: () => {} })
  await pgSql.unsafe(readFileSync(SCHEMA_PATH, 'utf-8'))
  for (const m of MIGRATIONS) await pgSql.unsafe(readFileSync(m, 'utf-8'))

  const { buildApp } = await import('../../src/app.js')
  app = await buildApp()
}, 120_000)

afterAll(async () => {
  await app?.close()
  try {
    const { queues } = await import('../../src/queues/index.js')
    await Promise.all([
      queues.expireReservations.close(),
      queues.detectOverdue.close(),
      queues.heartbeatWatchdog.close(),
    ])
  } catch { /* ignore */ }
  try {
    const { redis } = await import('../../src/redis/client.js')
    await redis.quit()
  } catch { /* ignore */ }
  await pgSql?.end({ timeout: 5 })
  await pgContainer?.stop()
  await redisContainer?.stop()
})

beforeEach(async () => {
  await pgSql`TRUNCATE loans, stays, items, lockers, distributors, item_types, communes, users CASCADE`
})

// ─── GET /v1/kiosk/:serial ─────────────────────────────────────────────────

describe('GET /v1/kiosk/:serial', () => {
  it('renvoie le nom du camping et le contenu de la borne', async () => {
    const communeId = await seedCommune()
    const kiosk = await seedKiosk(communeId)
    const l0 = await seedLocker(kiosk.id, 0)
    const l1 = await seedLocker(kiosk.id, 1)
    const foot = await seedItemType('Ballon de football', 'ballon-foot')
    await seedItemInLocker(foot, l0)
    await seedItemInLocker(foot, l1)

    const res = await app.inject({ method: 'GET', url: `/v1/kiosk/${kiosk.serial}` })
    expect(res.statusCode).toBe(200)
    const body = res.json()
    expect(body.siteName).toBe('Camping des Dunes')
    const ballon = body.items.find((i: { itemTypeId: string }) => i.itemTypeId === foot)
    expect(ballon.available).toBe(2)
    expect(ballon.kind).toBe('ballon')
  })

  it('porte le régime, le tarif et le délai de l\'établissement, et la caution par article', async () => {
    const communeId = await seedCommune()
    const kiosk = await seedKiosk(communeId)
    const l0 = await seedLocker(kiosk.id, 0)
    const foot = await seedItemType('Ballon de football', 'ballon-foot')
    await seedItemInLocker(foot, l0)
    await pgSql`UPDATE item_types SET caution_cents = 2500 WHERE id = ${foot}`

    // Le défaut d'un établissement : réservé à ses clients, sans tarif, 24 h.
    let body = (await app.inject({ method: 'GET', url: `/v1/kiosk/${kiosk.serial}` })).json()
    expect(body.regime).toBe('clients')
    expect(body.feeCents).toBe(0)
    expect(body.chargeDelayHours).toBe(24)
    expect(body.items.find((i: { itemTypeId: string }) => i.itemTypeId === foot).cautionCents).toBe(2500)

    // Passé en libre-service dans le dashboard : la borne le dit à l'app.
    await pgSql`UPDATE communes SET access_regime = 'ouvert', loan_fee_cents = 300, charge_delay_hours = 48
      WHERE id = ${communeId}`
    body = (await app.inject({ method: 'GET', url: `/v1/kiosk/${kiosk.serial}` })).json()
    expect(body.regime).toBe('ouvert')
    expect(body.feeCents).toBe(300)
    expect(body.chargeDelayHours).toBe(48)
  })

  it('renvoie les types épuisés avec available: 0 plutôt que de les cacher', async () => {
    const communeId = await seedCommune()
    const kiosk = await seedKiosk(communeId)
    const raquette = await seedItemType('Raquette de badminton', 'raquette-badminton')

    const res = await app.inject({ method: 'GET', url: `/v1/kiosk/${kiosk.serial}` })
    const body = res.json()
    const row = body.items.find((i: { itemTypeId: string }) => i.itemTypeId === raquette)
    expect(row).toBeDefined()
    expect(row.available).toBe(0)
    // `badminton` et non `raquette` depuis que l'énumération distingue les
    // sports : hors du français, l'app affiche le mot générique du `kind`, et
    // trois articles ne peuvent pas s'appeler tous « Racket ». Ce test-ci ne
    // porte pas sur le pictogramme mais sur le fait qu'un type épuisé reste
    // renvoyé — d'où l'assertion conservée, juste corrigée.
    expect(row.kind).toBe('badminton')
  })

  it('404 kiosk_not_found sur un numéro de série inconnu', async () => {
    const res = await app.inject({ method: 'GET', url: '/v1/kiosk/SL-INCONNU' })
    expect(res.statusCode).toBe(404)
    expect(res.json()).toEqual({ error: 'kiosk_not_found' })
  })
})

// ─── POST /identify ────────────────────────────────────────────────────────

describe('POST /v1/kiosk/:serial/identify', () => {
  it('accepte le nom sans tenir compte de la casse ni des accents', async () => {
    const communeId = await seedCommune()
    const kiosk = await seedKiosk(communeId)
    await seedStay(communeId, { ref: '214', lastName: 'Lefèvre', firstName: 'Camille' })

    for (const typed of ['Lefèvre', 'lefevre', 'LEFEVRE', '  Lefevre  ']) {
      const res = await app.inject({
        method: 'POST',
        url: `/v1/kiosk/${kiosk.serial}/identify`,
        payload: { stayRef: '214', lastName: typed },
      })
      expect(res.statusCode, `saisie « ${typed} »`).toBe(200)
      expect(res.json().guestName).toBe('Camille Lefèvre')
      expect(res.json().activeLoan).toBeNull()
    }
  })

  it('accepte un nom composé saisi sans tiret ni apostrophe', async () => {
    const communeId = await seedCommune()
    const kiosk = await seedKiosk(communeId)
    await seedStay(communeId, { ref: '7', lastName: "D'Arc-Martin" })

    const res = await app.inject({
      method: 'POST',
      url: `/v1/kiosk/${kiosk.serial}/identify`,
      payload: { stayRef: '7', lastName: 'darcmartin' },
    })
    expect(res.statusCode).toBe(200)
  })

  it('404 stay_not_found si le nom ne correspond pas', async () => {
    const communeId = await seedCommune()
    const kiosk = await seedKiosk(communeId)
    await seedStay(communeId, { ref: '214', lastName: 'Martin' })

    const res = await app.inject({
      method: 'POST',
      url: `/v1/kiosk/${kiosk.serial}/identify`,
      payload: { stayRef: '214', lastName: 'Dupont' },
    })
    expect(res.statusCode).toBe(404)
    expect(res.json()).toEqual({ error: 'stay_not_found' })
  })

  it('404 stay_not_found pour un séjour déjà terminé', async () => {
    const communeId = await seedCommune()
    const kiosk = await seedKiosk(communeId)
    await seedStay(communeId, {
      ref: '99',
      lastName: 'Martin',
      from: '2020-07-01',
      to: '2020-07-14',
    })

    const res = await app.inject({
      method: 'POST',
      url: `/v1/kiosk/${kiosk.serial}/identify`,
      payload: { stayRef: '99', lastName: 'Martin' },
    })
    expect(res.statusCode).toBe(404)
  })

  it("ne trouve pas un séjour d'un autre camping", async () => {
    const communeA = await seedCommune()
    const communeB = await seedCommune()
    const kioskA = await seedKiosk(communeA)
    await seedStay(communeB, { ref: '214', lastName: 'Martin' })

    const res = await app.inject({
      method: 'POST',
      url: `/v1/kiosk/${kioskA.serial}/identify`,
      payload: { stayRef: '214', lastName: 'Martin' },
    })
    expect(res.statusCode).toBe(404)
  })
})

// ─── Parcours complet ──────────────────────────────────────────────────────

async function setupBorrowable() {
  const communeId = await seedCommune()
  const kiosk = await seedKiosk(communeId)
  const l0 = await seedLocker(kiosk.id, 0)
  const l1 = await seedLocker(kiosk.id, 1)
  const foot = await seedItemType('Ballon de football', 'ballon-foot')
  await seedItemInLocker(foot, l0)
  await seedStay(communeId, { ref: '214', lastName: 'Martin', firstName: 'Camille' })

  const ident = await app.inject({
    method: 'POST',
    url: `/v1/kiosk/${kiosk.serial}/identify`,
    payload: { stayRef: '214', lastName: 'Martin' },
  })
  return { communeId, kiosk, l0, l1, foot, stayId: ident.json().stayId as string }
}

describe('parcours complet', () => {
  it('emprunte, relit, puis rend', async () => {
    const { kiosk, foot, stayId } = await setupBorrowable()

    const loanRes = await app.inject({
      method: 'POST',
      url: `/v1/kiosk/${kiosk.serial}/loans`,
      payload: { stayId, itemTypeId: foot },
    })
    expect(loanRes.statusCode).toBe(200)
    const loan = loanRes.json()
    // Numéro peint sur la porte : position 0 en base = casier 1 sur la machine.
    expect(loan.lockerNumber).toBe(1)
    expect(loan.itemLabel).toBe('Ballon de football')
    expect(loan.kind).toBe('ballon')

    const get = await app.inject({ method: 'GET', url: `/v1/kiosk/loans/${loan.id}` })
    expect(get.statusCode).toBe(200)
    expect(get.json().id).toBe(loan.id)

    const ret = await app.inject({ method: 'POST', url: `/v1/kiosk/loans/${loan.id}/return` })
    expect(ret.statusCode).toBe(200)
    expect(typeof ret.json().lockerNumber).toBe('number')

    // Emprunt clôturé : l'app doit pouvoir effacer sa trace locale.
    const after = await app.inject({ method: 'GET', url: `/v1/kiosk/loans/${loan.id}` })
    expect(after.statusCode).toBe(404)
    expect(after.json()).toEqual({ error: 'loan_not_found' })
  })

  it('409 loan_already_active : un seul article dehors par séjour', async () => {
    const { kiosk, foot, stayId } = await setupBorrowable()
    const first = await app.inject({
      method: 'POST',
      url: `/v1/kiosk/${kiosk.serial}/loans`,
      payload: { stayId, itemTypeId: foot },
    })
    expect(first.statusCode).toBe(200)

    const second = await app.inject({
      method: 'POST',
      url: `/v1/kiosk/${kiosk.serial}/loans`,
      payload: { stayId, itemTypeId: foot },
    })
    expect(second.statusCode).toBe(409)
    expect(second.json()).toEqual({ error: 'loan_already_active' })
  })

  it("expose l'emprunt en cours au ré-identifiant", async () => {
    const { kiosk, foot, stayId } = await setupBorrowable()
    const loan = await app.inject({
      method: 'POST',
      url: `/v1/kiosk/${kiosk.serial}/loans`,
      payload: { stayId, itemTypeId: foot },
    })
    expect(loan.statusCode).toBe(200)

    const again = await app.inject({
      method: 'POST',
      url: `/v1/kiosk/${kiosk.serial}/identify`,
      payload: { stayRef: '214', lastName: 'Martin' },
    })
    expect(again.json().activeLoan.id).toBe(loan.json().id)
  })

  it('409 item_unavailable quand plus aucun exemplaire n\'est posé', async () => {
    const { kiosk, stayId } = await setupBorrowable()
    const absent = await seedItemType('Raquette de badminton', 'raquette-badminton')

    const res = await app.inject({
      method: 'POST',
      url: `/v1/kiosk/${kiosk.serial}/loans`,
      payload: { stayId, itemTypeId: absent },
    })
    expect(res.statusCode).toBe(409)
    expect(res.json()).toEqual({ error: 'item_unavailable' })
  })

  it('401 stay_not_found avec un stayId forgé', async () => {
    const { kiosk, foot } = await setupBorrowable()
    const res = await app.inject({
      method: 'POST',
      url: `/v1/kiosk/${kiosk.serial}/loans`,
      payload: { stayId: 'pas-un-jeton', itemTypeId: foot },
    })
    expect(res.statusCode).toBe(401)
    expect(res.json()).toEqual({ error: 'stay_not_found' })
  })

  it("401 stay_not_found si le jeton vient d'une autre borne", async () => {
    const { communeId, stayId } = await setupBorrowable()
    const other = await seedKiosk(communeId)
    const l = await seedLocker(other.id, 0)
    const type = await seedItemType('Ballon de volley', 'ballon-volley')
    await seedItemInLocker(type, l)

    const res = await app.inject({
      method: 'POST',
      url: `/v1/kiosk/${other.serial}/loans`,
      payload: { stayId, itemTypeId: type },
    })
    expect(res.statusCode).toBe(401)
  })

  it('404 loan_not_found sur un emprunt inexistant', async () => {
    const res = await app.inject({ method: 'GET', url: `/v1/kiosk/loans/${randomUUID()}` })
    expect(res.statusCode).toBe(404)
  })

  it('409 no_free_locker quand la borne est pleine au moment du retour', async () => {
    const communeId = await seedCommune()
    const kiosk = await seedKiosk(communeId, 1)
    const only = await seedLocker(kiosk.id, 0)
    const foot = await seedItemType('Ballon de football', 'ballon-foot')
    await seedItemInLocker(foot, only)
    await seedStay(communeId, { ref: '1', lastName: 'Martin' })

    const ident = await app.inject({
      method: 'POST',
      url: `/v1/kiosk/${kiosk.serial}/identify`,
      payload: { stayRef: '1', lastName: 'Martin' },
    })
    const loan = await app.inject({
      method: 'POST',
      url: `/v1/kiosk/${kiosk.serial}/loans`,
      payload: { stayId: ident.json().stayId, itemTypeId: foot },
    })
    expect(loan.statusCode).toBe(200)

    // On rebouche l'unique casier avec un autre article : plus de place.
    const autre = await seedItemType('Frisbee', 'frisbee')
    await seedItemInLocker(autre, only)
    await pgSql`UPDATE lockers SET state = 'idle' WHERE id = ${only}`

    const ret = await app.inject({ method: 'POST', url: `/v1/kiosk/loans/${loan.json().id}/return` })
    expect(ret.statusCode).toBe(409)
    expect(ret.json()).toEqual({ error: 'no_free_locker' })
  })
})

/**
 * Les deux chemins d'erreur du retour.
 *
 * Le parcours nominal est testé plus haut. Ces deux-là sont ceux qu'on rencontre
 * un dimanche de juillet : quelqu'un qui appuie deux fois, et une porte qui ne
 * répond pas. Ni l'un ni l'autre ne doit rendre un 500 — le vacancier est debout
 * devant la borne et il a besoin d'une phrase, pas d'une trace de pile.
 */
describe('retour — chemins d\'erreur', () => {
  it('404 quand l\'emprunt a déjà été rendu', async () => {
    const { kiosk, foot, stayId } = await setupBorrowable()

    const loan = await app.inject({
      method: 'POST',
      url: `/v1/kiosk/${kiosk.serial}/loans`,
      payload: { stayId, itemTypeId: foot },
    })
    const loanId = loan.json().id as string

    const premier = await app.inject({
      method: 'POST', url: `/v1/kiosk/loans/${loanId}/return`,
    })
    expect(premier.statusCode).toBe(200)

    // Double appui, ou le même lien rouvert depuis l'historique du téléphone.
    const second = await app.inject({
      method: 'POST', url: `/v1/kiosk/loans/${loanId}/return`,
    })
    expect(second.statusCode).toBe(404)
    expect(second.json()).toEqual({ error: 'loan_not_found' })
  })

  it('502 locker_stuck quand la borne ne confirme pas l\'ouverture', async () => {
    const { kiosk, foot, stayId } = await setupBorrowable()

    const loan = await app.inject({
      method: 'POST',
      url: `/v1/kiosk/${kiosk.serial}/loans`,
      payload: { stayId, itemTypeId: foot },
    })
    const loanId = loan.json().id as string

    // Sans broker, `openLocker` considère l'ouverture faite : c'est ce qui rend
    // tout le reste du fichier testable sans matériel. On lui en pose donc un
    // faux, dont la publication échoue tout de suite — le cas du broker
    // injoignable, sans attendre les huit secondes du délai de confirmation.
    const vrai = (app as { mqttSubscriber?: unknown }).mqttSubscriber
    ;(app as { mqttSubscriber?: unknown }).mqttSubscriber = {
      publish(_t: string, _p: string, _o: unknown, cb: (e?: Error | null) => void) {
        cb(new Error('broker down'))
      },
    }

    try {
      const res = await app.inject({
        method: 'POST', url: `/v1/kiosk/loans/${loanId}/return`,
      })
      expect(res.statusCode).toBe(502)
      expect(res.json()).toEqual({ error: 'locker_stuck' })

      // L'emprunt reste ouvert : on n'a pas rendu ce qu'on n'a pas pu déposer.
      const [row] = await pgSql`SELECT returned_at FROM loans WHERE id = ${loanId}`
      expect(row!.returned_at).toBeNull()
    } finally {
      ;(app as { mqttSubscriber?: unknown }).mqttSubscriber = vrai
    }
  })
})

// ─── Libre-service (décisions du 15 et du 18/09) ───────────────────────────

/** Un établissement « ouvert », une borne géolocalisée, un ballon à 25 € de caution. */
async function setupLibreService(opts: { feeCents?: number; connect?: boolean; delayHours?: number } = {}) {
  const communeId = await seedCommune()
  await pgSql`UPDATE communes SET access_regime = 'ouvert',
    loan_fee_cents = ${opts.feeCents ?? 0},
    charge_delay_hours = ${opts.delayHours ?? 24},
    stripe_connect_account_id = ${opts.connect ? 'acct_test' : null},
    stripe_connect_charges_enabled = ${opts.connect ? true : false}
    WHERE id = ${communeId}`
  const kiosk = await seedKiosk(communeId)
  await pgSql`UPDATE distributors SET latitude = 46.7900, longitude = -1.9550, qr_secret = 'secret-de-test-0001'
    WHERE id = ${kiosk.id}`
  const l0 = await seedLocker(kiosk.id, 0)
  await seedLocker(kiosk.id, 1)
  const foot = await seedItemType('Ballon de football', 'ballon-foot')
  await pgSql`UPDATE item_types SET caution_cents = 2500 WHERE id = ${foot}`
  await seedItemInLocker(foot, l0)
  const user = await seedUser(pgSql, { displayName: 'Camille' })
  const auth = { authorization: signSession(app, user.id) }
  return { communeId, kiosk, foot, user, auth }
}

/** Enregistre une carte simulée sur le compte ; `last4` 0341 = carte refusée. */
async function enregistrerCarte(auth: Record<string, string>, last4 = '4242') {
  const demande = await app.inject({ method: 'POST', url: '/v1/kiosk/me/carte', headers: auth })
  expect(demande.statusCode).toBe(200)
  expect(demande.json().provider).toBe('simulate')
  const conf = await app.inject({
    method: 'POST',
    url: '/v1/kiosk/me/carte/confirmer',
    headers: auth,
    payload: { setupIntentId: `seti_sim_${last4}_${Date.now()}` },
  })
  expect(conf.statusCode).toBe(200)
  return conf.json() as { brand: string; last4: string }
}

const DEVANT = { latitude: 46.7901, longitude: -1.9551 }   // ~15 m
const A_LA_PLAGE = { latitude: 46.7950, longitude: -1.9650 } // ~950 m

describe('libre-service — le compte', () => {
  it('401 account_required sans jeton, et le compte nu sans carte', async () => {
    const { auth } = await setupLibreService()
    expect((await app.inject({ method: 'GET', url: '/v1/kiosk/me' })).statusCode).toBe(401)

    const me = await app.inject({ method: 'GET', url: '/v1/kiosk/me', headers: auth })
    expect(me.statusCode).toBe(200)
    expect(me.json()).toMatchObject({ displayName: 'Camille', carte: null, activeLoan: null })
  })

  it('enregistre une carte et la relit, marque et quatre derniers chiffres seulement', async () => {
    const { auth, user } = await setupLibreService()
    expect(await enregistrerCarte(auth)).toEqual({ brand: 'visa', last4: '4242' })

    const me = await app.inject({ method: 'GET', url: '/v1/kiosk/me', headers: auth })
    expect(me.json().carte).toEqual({ brand: 'visa', last4: '4242' })

    const rows = await pgSql`SELECT stripe_payment_method_id, card_saved_at FROM users WHERE id = ${user.id}`
    expect(rows[0]!.stripe_payment_method_id).toBe('pm_sim_4242')
    expect(rows[0]!.card_saved_at).not.toBeNull()
  })

  it('402 card_not_saved si la confirmation ne correspond à rien', async () => {
    const { auth } = await setupLibreService()
    const conf = await app.inject({
      method: 'POST', url: '/v1/kiosk/me/carte/confirmer', headers: auth,
      payload: { setupIntentId: 'seti_inconnu' },
    })
    expect(conf.statusCode).toBe(402)
    expect(conf.json()).toEqual({ error: 'card_not_saved' })
  })
})

describe('libre-service — emprunter par compte', () => {
  it("refuse sans compte, puis sans carte, puis sans preuve de présence, dans cet ordre", async () => {
    const { kiosk, foot, auth } = await setupLibreService()
    const url = `/v1/kiosk/${kiosk.serial}/loans`

    const anonyme = await app.inject({ method: 'POST', url, payload: { itemTypeId: foot } })
    expect(anonyme.statusCode).toBe(401)
    expect(anonyme.json()).toEqual({ error: 'account_required' })

    const sansCarte = await app.inject({ method: 'POST', url, headers: auth, payload: { itemTypeId: foot } })
    expect(sansCarte.statusCode).toBe(402)
    expect(sansCarte.json()).toEqual({ error: 'card_required' })

    await enregistrerCarte(auth)
    const sansPreuve = await app.inject({ method: 'POST', url, headers: auth, payload: { itemTypeId: foot } })
    expect(sansPreuve.statusCode).toBe(403)
    expect(sansPreuve.json()).toEqual({ error: 'presence_required' })

    const loin = await app.inject({
      method: 'POST', url, headers: auth,
      payload: { itemTypeId: foot, preuve: { position: A_LA_PLAGE } },
    })
    expect(loin.statusCode).toBe(403)

    const mauvaisQr = await app.inject({
      method: 'POST', url, headers: auth,
      payload: { itemTypeId: foot, preuve: { qrSecret: 'pas-le-bon-secret' } },
    })
    expect(mauvaisQr.statusCode).toBe(403)
  })

  it("403 regime_clients quand l'établissement réserve ses bornes à ses clients", async () => {
    const { kiosk, foot, auth, communeId } = await setupLibreService()
    await pgSql`UPDATE communes SET access_regime = 'clients' WHERE id = ${communeId}`
    await enregistrerCarte(auth)
    const res = await app.inject({
      method: 'POST', url: `/v1/kiosk/${kiosk.serial}/loans`, headers: auth,
      payload: { itemTypeId: foot, preuve: { qrSecret: 'secret-de-test-0001' } },
    })
    expect(res.statusCode).toBe(403)
    expect(res.json()).toEqual({ error: 'regime_clients' })
  })

  it('emprunte avec le secret du QR : caution figée, échéance posée, rendu = caution levée', async () => {
    const { kiosk, foot, auth, user } = await setupLibreService({ delayHours: 48 })
    await enregistrerCarte(auth)

    const avant = Date.now()
    const res = await app.inject({
      method: 'POST', url: `/v1/kiosk/${kiosk.serial}/loans`, headers: auth,
      payload: { itemTypeId: foot, preuve: { qrSecret: 'secret-de-test-0001' } },
    })
    expect(res.statusCode).toBe(200)
    const loan = res.json()
    expect(loan.itemLabel).toBe('Ballon de football')

    const rows = await pgSql`SELECT user_id, stay_id, presence_proof, caution_cents, fee_cents, charge_status, charge_due_at
      FROM loans WHERE id = ${loan.id}`
    expect(rows[0]).toMatchObject({
      user_id: user.id, stay_id: null, presence_proof: 'qr', caution_cents: 2500, fee_cents: 0, charge_status: 'scheduled',
    })
    const due = new Date(rows[0]!.charge_due_at as string).getTime()
    expect(due).toBeGreaterThanOrEqual(avant + 48 * 3_600_000 - 5_000)
    expect(due).toBeLessThanOrEqual(Date.now() + 48 * 3_600_000 + 5_000)

    // Le compte voit son emprunt en cours.
    const me = await app.inject({ method: 'GET', url: '/v1/kiosk/me', headers: auth })
    expect(me.json().activeLoan.id).toBe(loan.id)

    // Un seul article dehors par compte.
    const second = await app.inject({
      method: 'POST', url: `/v1/kiosk/${kiosk.serial}/loans`, headers: auth,
      payload: { itemTypeId: foot, preuve: { qrSecret: 'secret-de-test-0001' } },
    })
    expect(second.statusCode).toBe(409)
    expect(second.json()).toEqual({ error: 'loan_already_active' })

    const ret = await app.inject({ method: 'POST', url: `/v1/kiosk/loans/${loan.id}/return` })
    expect(ret.statusCode).toBe(200)
    const apres = await pgSql`SELECT charge_status, returned_at FROM loans WHERE id = ${loan.id}`
    expect(apres[0]!.charge_status).toBe('waived')
    expect(apres[0]!.returned_at).not.toBeNull()
  })

  it('emprunte avec une position à moins de 150 m', async () => {
    const { kiosk, foot, auth } = await setupLibreService()
    await enregistrerCarte(auth)
    const res = await app.inject({
      method: 'POST', url: `/v1/kiosk/${kiosk.serial}/loans`, headers: auth,
      payload: { itemTypeId: foot, preuve: { position: { ...DEVANT, precision: 20 } } },
    })
    expect(res.statusCode).toBe(200)
    const rows = await pgSql`SELECT presence_proof FROM loans WHERE id = ${res.json().id}`
    expect(rows[0]!.presence_proof).toBe('position')
  })

  it("encaisse le tarif avant d'ouvrir, et n'ouvre rien si la carte refuse", async () => {
    const { kiosk, foot, auth } = await setupLibreService({ feeCents: 300, connect: true })
    await enregistrerCarte(auth, '0341') // la carte refusée
    const refus = await app.inject({
      method: 'POST', url: `/v1/kiosk/${kiosk.serial}/loans`, headers: auth,
      payload: { itemTypeId: foot, preuve: { qrSecret: 'secret-de-test-0001' } },
    })
    expect(refus.statusCode).toBe(402)
    expect(refus.json()).toEqual({ error: 'payment_failed' })
    expect((await pgSql`SELECT count(*)::int AS n FROM loans`)[0]!.n).toBe(0)

    await enregistrerCarte(auth, '4242')
    const ok = await app.inject({
      method: 'POST', url: `/v1/kiosk/${kiosk.serial}/loans`, headers: auth,
      payload: { itemTypeId: foot, preuve: { qrSecret: 'secret-de-test-0001' } },
    })
    expect(ok.statusCode).toBe(200)
    const rows = await pgSql`SELECT fee_cents, fee_payment_intent_id FROM loans WHERE id = ${ok.json().id}`
    expect(rows[0]!.fee_cents).toBe(300)
    expect(String(rows[0]!.fee_payment_intent_id)).toMatch(/^pi_sim_/)
  })

  it("503 payment_unavailable : un tarif fixé mais aucun compte Stripe Connect pour l'encaisser", async () => {
    const { kiosk, foot, auth } = await setupLibreService({ feeCents: 300, connect: false })
    await enregistrerCarte(auth)
    const res = await app.inject({
      method: 'POST', url: `/v1/kiosk/${kiosk.serial}/loans`, headers: auth,
      payload: { itemTypeId: foot, preuve: { qrSecret: 'secret-de-test-0001' } },
    })
    expect(res.statusCode).toBe(503)
    expect(res.json()).toEqual({ error: 'payment_unavailable' })
  })
})

describe('libre-service — la caution dans le temps', () => {
  async function pretParCompte(last4 = '4242') {
    const ctx = await setupLibreService({ delayHours: 24 })
    await enregistrerCarte(ctx.auth, last4)
    const res = await app.inject({
      method: 'POST', url: `/v1/kiosk/${ctx.kiosk.serial}/loans`, headers: ctx.auth,
      payload: { itemTypeId: ctx.foot, preuve: { qrSecret: 'secret-de-test-0001' } },
    })
    expect(res.statusCode).toBe(200)
    return { ...ctx, loanId: res.json().id as string }
  }

  const H = 3_600_000
  async function dater(loanId: string, borrowedAgoH: number, delayH = 24) {
    const borrowed = new Date(Date.now() - borrowedAgoH * H)
    const due = new Date(borrowed.getTime() + delayH * H)
    await pgSql`UPDATE loans SET borrowed_at = ${borrowed}, charge_due_at = ${due} WHERE id = ${loanId}`
  }

  it("rappelle à mi-chemin, une dernière fois une heure avant, puis débite à l'échéance", async () => {
    const { loanId } = await pretParCompte()
    const { runCautionDebits } = await import('../../src/queues/caution-debits.js')
    const log = app.log

    // 2 h après l'emprunt sur 24 : rien.
    await dater(loanId, 2)
    expect(await runCautionDebits(log)).toMatchObject({ rappels: 0, derniersRappels: 0, debites: 0 })

    // 13 h : mi-chemin passé → premier rappel, une seule fois.
    await dater(loanId, 13)
    expect(await runCautionDebits(log)).toMatchObject({ rappels: 1 })
    expect(await runCautionDebits(log)).toMatchObject({ rappels: 0, derniersRappels: 0 })
    let row = (await pgSql`SELECT charge_status, reminded_at, final_reminder_at FROM loans WHERE id = ${loanId}`)[0]!
    expect(row.charge_status).toBe('reminded')
    expect(row.reminded_at).not.toBeNull()
    expect(row.final_reminder_at).toBeNull()

    // 23 h 30 : dernier rappel, une seule fois.
    await dater(loanId, 23.5)
    expect(await runCautionDebits(log)).toMatchObject({ derniersRappels: 1, debites: 0 })
    expect(await runCautionDebits(log)).toMatchObject({ derniersRappels: 0, debites: 0 })

    // 25 h : échéance passée → débit, une seule fois.
    await dater(loanId, 25)
    expect(await runCautionDebits(log)).toMatchObject({ debites: 1, refuses: 0 })
    expect(await runCautionDebits(log)).toMatchObject({ debites: 0, refuses: 0 })
    row = (await pgSql`SELECT charge_status, charge_payment_intent_id, charged_at FROM loans WHERE id = ${loanId}`)[0]!
    expect(row.charge_status).toBe('charged')
    expect(String(row.charge_payment_intent_id)).toMatch(/^pi_sim_/)
    expect(row.charged_at).not.toBeNull()
  })

  it('marque le débit refusé sans le retenter en boucle', async () => {
    const { loanId } = await pretParCompte('0341')
    const { runCautionDebits } = await import('../../src/queues/caution-debits.js')
    await dater(loanId, 25)
    expect(await runCautionDebits(app.log)).toMatchObject({ debites: 0, refuses: 1 })
    expect(await runCautionDebits(app.log)).toMatchObject({ debites: 0, refuses: 0 })
    const row = (await pgSql`SELECT charge_status, charge_error FROM loans WHERE id = ${loanId}`)[0]!
    expect(row.charge_status).toBe('failed')
    expect(String(row.charge_error)).toContain('card_declined')
  })

  it("ne touche pas à un article rendu, même l'échéance passée", async () => {
    const { loanId } = await pretParCompte()
    const { runCautionDebits } = await import('../../src/queues/caution-debits.js')
    await dater(loanId, 25)
    await app.inject({ method: 'POST', url: `/v1/kiosk/loans/${loanId}/return` })
    expect(await runCautionDebits(app.log)).toMatchObject({ rappels: 0, derniersRappels: 0, debites: 0, refuses: 0 })
    expect((await pgSql`SELECT charge_status FROM loans WHERE id = ${loanId}`)[0]!.charge_status).toBe('waived')
  })
})
