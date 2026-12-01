/**
 * Emprunts côté exploitation — tests d'intégration.
 *
 * Deux choses valent d'être verrouillées ici : le cloisonnement entre campings
 * (un gérant ne doit jamais voir les clients d'un autre site), et le calcul du
 * temps écoulé, parce que trois écrans s'en servent pour décider ce qui remonte
 * comme « pas rentré ».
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

type Site = {
  communeId: string
  distributorId: string
  auth: string
}

async function seedSite(name = 'Camping Test'): Promise<Site> {
  const communeId = randomUUID()
  const insee = String(10000 + Math.floor(Math.random() * 70000))
  await pgSql`INSERT INTO communes (id, insee_code, name, postal_code, department, region)
    VALUES (${communeId}, ${insee}, ${name}, '85160', '85', 'PDL')`

  const distributorId = randomUUID()
  await pgSql`INSERT INTO distributors (id, serial_number, commune_id, name, status, locker_count)
    VALUES (${distributorId}, ${'SL-' + distributorId.slice(0, 8)}, ${communeId},
            'Terrain multisports', 'online', 8)`

  const userId = randomUUID()
  await pgSql`INSERT INTO users (id, firebase_uid, email, role, commune_id)
    VALUES (${userId}, ${'fb-' + userId.slice(0, 8)}, ${userId.slice(0, 8) + '@t.local'},
            'admin', ${communeId})`

  return {
    communeId,
    distributorId,
    auth: `Bearer ${app.jwt.sign({ sub: userId, role: 'admin', communeId })}`,
  }
}

/** Un emprunt complet : séjour, casier, article, ligne de prêt. */
async function seedLoan(
  site: Site,
  opts: {
    ref: string; lastName: string; hoursAgo?: number; returned?: boolean; position?: number
    /**
     * Horodate l'emprunt sur la journée COURANTE DE POSTGRES plutôt que sur
     * l'horloge de Node moins N heures.
     *
     * La route `/daily` construit ses cases avec `CURRENT_DATE`. Un emprunt
     * posé à « maintenant moins 2 h » tombe donc dans la case de la veille
     * dès que la suite tourne entre minuit et 2 h du matin — et ces deux
     * tests échouaient toutes les nuits dans cette fenêtre, sans qu'aucun
     * code applicatif ait bougé. La bascule est réelle : le 2026-09-13, une
     * exécution démarrée à 23 h 56 UTC a atteint ces tests après minuit.
     *
     * Ancrer la date côté base supprime la fenêtre : `date_trunc('day', now())`
     * et `CURRENT_DATE` se lisent dans le même fuseau de session, donc la
     * case visée est toujours la dernière, à n'importe quelle heure.
     */
    auJourDeLaBase?: boolean
  },
): Promise<string> {
  const stayId = randomUUID()
  const today = new Date().toISOString().slice(0, 10)
  const later = new Date(Date.now() + 5 * 86_400_000).toISOString().slice(0, 10)
  await pgSql`INSERT INTO stays (id, commune_id, stay_ref, last_name, arrives_on, departs_on)
    VALUES (${stayId}, ${site.communeId}, ${opts.ref}, ${opts.lastName}, ${today}, ${later})`

  const position = opts.position ?? Math.floor(Math.random() * 1000)
  const lockerId = randomUUID()
  await pgSql`INSERT INTO lockers (id, distributor_id, position, state)
    VALUES (${lockerId}, ${site.distributorId}, ${position}, 'idle')`

  const typeId = randomUUID()
  await pgSql`INSERT INTO item_types (id, slug, name, category, caution_cents, max_duration_minutes)
    VALUES (${typeId}, ${'ballon-basket-' + typeId.slice(0, 6)}, 'Ballon de basket', 'sport', 0, 240)`

  const itemId = randomUUID()
  await pgSql`INSERT INTO items (id, item_type_id, rfid_tag)
    VALUES (${itemId}, ${typeId}, ${'rfid-' + itemId.slice(0, 10)})`

  const loanId = randomUUID()
  const borrowedAt = opts.auJourDeLaBase
    ? pgSql`date_trunc('day', now()) + interval '1 second'`
    : new Date(Date.now() - (opts.hoursAgo ?? 1) * 3_600_000)
  await pgSql`INSERT INTO loans (id, stay_id, distributor_id, locker_id, item_id, borrowed_at, returned_at)
    VALUES (${loanId}, ${stayId}, ${site.distributorId}, ${lockerId}, ${itemId},
            ${borrowedAt}, ${opts.returned ? new Date() : null})`
  return loanId
}

/**
 * Un emprunt de libre-service : porté par un COMPTE, sans séjour. C'est la
 * seconde forme d'emprunt (migration 0022) — la liste doit y lire le compte et
 * l'état de la caution là où un emprunt par séjour lit le séjour.
 */
async function seedAccountLoan(
  site: Site,
  opts: {
    displayName?: string | null
    chargeStatus?: 'scheduled' | 'failed' | 'charged'
    dueInHours?: number | null
    error?: string | null
    cautionCents?: number
    feeCents?: number
  } = {},
): Promise<{ loanId: string; email: string }> {
  const accountId = randomUUID()
  const email = accountId.slice(0, 8) + '@vacancier.local'
  await pgSql`INSERT INTO users (id, firebase_uid, email, display_name, role)
    VALUES (${accountId}, ${'fb-' + accountId.slice(0, 8)}, ${email},
            ${opts.displayName ?? null}, 'citizen')`

  const lockerId = randomUUID()
  await pgSql`INSERT INTO lockers (id, distributor_id, position, state)
    VALUES (${lockerId}, ${site.distributorId}, ${Math.floor(Math.random() * 1000)}, 'idle')`

  const typeId = randomUUID()
  await pgSql`INSERT INTO item_types (id, slug, name, category, caution_cents, max_duration_minutes)
    VALUES (${typeId}, ${'raquette-' + typeId.slice(0, 6)}, 'Raquette', 'sport', 0, 240)`

  const itemId = randomUUID()
  await pgSql`INSERT INTO items (id, item_type_id, rfid_tag)
    VALUES (${itemId}, ${typeId}, ${'rfid-' + itemId.slice(0, 10)})`

  const dueAt = opts.dueInHours == null
    ? null
    : new Date(Date.now() + opts.dueInHours * 3_600_000)
  const loanId = randomUUID()
  await pgSql`INSERT INTO loans (id, user_id, distributor_id, locker_id, item_id, borrowed_at,
                                 presence_proof, caution_cents, fee_cents,
                                 charge_status, charge_due_at, charge_error)
    VALUES (${loanId}, ${accountId}, ${site.distributorId}, ${lockerId}, ${itemId},
            ${new Date(Date.now() - 2 * 3_600_000)}, 'qr',
            ${opts.cautionCents ?? 3000}, ${opts.feeCents ?? 0},
            ${opts.chargeStatus ?? 'scheduled'}, ${dueAt}, ${opts.error ?? null})`
  return { loanId, email }
}

beforeAll(async () => {
  let databaseUrl = process.env.TEST_PG_URL
  if (!databaseUrl) {
    pgContainer = await new PostgreSqlContainer('postgres:16-alpine')
      .withDatabase('sportlocker_test').withUsername('test').withPassword('test').start()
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
  await pgSql`TRUNCATE loans, stays, items, lockers, distributors, item_types, users, communes CASCADE`
})

describe('GET /v1/admin/loans', () => {
  it('liste ce qui est dehors, avec le nom et l\'emplacement du client', async () => {
    const site = await seedSite()
    await seedLoan(site, { ref: '214', lastName: 'Martin', hoursAgo: 3, position: 3 })

    const res = await app.inject({
      method: 'GET', url: '/v1/admin/loans', headers: { authorization: site.auth },
    })
    expect(res.statusCode).toBe(200)
    const [loan] = res.json()
    expect(loan.stay.stayRef).toBe('214')
    expect(loan.stay.lastName).toBe('Martin')
    expect(loan.item.label).toBe('Ballon de basket')
    expect(loan.item.kind).toBe('basket')
    // Position 3 en base = casier 4 peint sur la porte.
    expect(loan.lockerNumber).toBe(4)
    expect(loan.hoursOut).toBeGreaterThanOrEqual(2.9)
    expect(loan.returnedAt).toBeNull()
  })

  it('exclut par défaut ce qui est déjà rentré', async () => {
    const site = await seedSite()
    await seedLoan(site, { ref: '1', lastName: 'Dehors' })
    await seedLoan(site, { ref: '2', lastName: 'Rentre', returned: true })

    const open = await app.inject({
      method: 'GET', url: '/v1/admin/loans', headers: { authorization: site.auth },
    })
    expect(open.json()).toHaveLength(1)
    expect(open.json()[0].stay.lastName).toBe('Dehors')

    const all = await app.inject({
      method: 'GET', url: '/v1/admin/loans?status=all', headers: { authorization: site.auth },
    })
    expect(all.json()).toHaveLength(2)
  })

  it('filtre sur le temps passé dehors', async () => {
    const site = await seedSite()
    await seedLoan(site, { ref: '1', lastName: 'Recent', hoursAgo: 1 })
    await seedLoan(site, { ref: '2', lastName: 'Ancien', hoursAgo: 9 })

    const res = await app.inject({
      method: 'GET', url: '/v1/admin/loans?minHoursOut=4', headers: { authorization: site.auth },
    })
    expect(res.json()).toHaveLength(1)
    expect(res.json()[0].stay.lastName).toBe('Ancien')
  })

  it('ne montre jamais les clients d\'un autre camping', async () => {
    const a = await seedSite('Camping A')
    const b = await seedSite('Camping B')
    await seedLoan(a, { ref: 'A1', lastName: 'ChezA' })
    await seedLoan(b, { ref: 'B1', lastName: 'ChezB' })

    const res = await app.inject({
      method: 'GET', url: '/v1/admin/loans', headers: { authorization: a.auth },
    })
    const noms = res.json().map((l: { stay: { lastName: string } }) => l.stay.lastName)
    expect(noms).toEqual(['ChezA'])
  })
})

describe('GET /v1/admin/loans — emprunts par compte (libre-service)', () => {
  it('lit le compte et la caution là où un emprunt par séjour lit le séjour', async () => {
    const site = await seedSite()
    const { email } = await seedAccountLoan(site, {
      displayName: 'Camille Durand', chargeStatus: 'scheduled', dueInHours: 24,
      cautionCents: 3000, feeCents: 200,
    })

    const res = await app.inject({
      method: 'GET', url: '/v1/admin/loans', headers: { authorization: site.auth },
    })
    expect(res.statusCode).toBe(200)
    const [loan] = res.json()
    expect(loan.stay).toBeNull()
    expect(loan.user).toMatchObject({ displayName: 'Camille Durand', email })
    expect(loan.caution).toMatchObject({
      cents: 3000, feeCents: 200, status: 'scheduled', error: null,
    })
    expect(loan.caution.dueAt).not.toBeNull()
    expect(loan.item.label).toBe('Raquette')
  })

  it('rend un compte sans nom, une caution sans échéance et l\'erreur de débit', async () => {
    const site = await seedSite()
    await seedAccountLoan(site, {
      displayName: null, chargeStatus: 'failed', dueInHours: null, error: 'card_declined',
    })

    const res = await app.inject({
      method: 'GET', url: '/v1/admin/loans', headers: { authorization: site.auth },
    })
    const [loan] = res.json()
    expect(loan.user.displayName).toBeNull()
    expect(loan.caution.status).toBe('failed')
    expect(loan.caution.dueAt).toBeNull()
    expect(loan.caution.error).toBe('card_declined')
  })

  it('un emprunt par séjour n\'a ni compte ni caution', async () => {
    const site = await seedSite()
    await seedLoan(site, { ref: '7', lastName: 'Sejour' })

    const [loan] = (await app.inject({
      method: 'GET', url: '/v1/admin/loans', headers: { authorization: site.auth },
    })).json()
    expect(loan.stay.lastName).toBe('Sejour')
    expect(loan.user).toBeNull()
    expect(loan.caution).toBeNull()
  })

  it('le lien avec le camping passe par la borne : jamais d\'emprunt par compte chez un autre', async () => {
    const a = await seedSite('Camping A')
    const b = await seedSite('Camping B')
    await seedAccountLoan(a, { displayName: 'ChezA' })
    await seedAccountLoan(b, { displayName: 'ChezB' })

    const res = await app.inject({
      method: 'GET', url: '/v1/admin/loans', headers: { authorization: a.auth },
    })
    const noms = res.json().map((l: { user: { displayName: string } }) => l.user.displayName)
    expect(noms).toEqual(['ChezA'])
  })
})

describe('POST /v1/admin/loans/:id/charge', () => {
  it('marque puis démarque un emprunt passé en compte séjour', async () => {
    const site = await seedSite()
    const loanId = await seedLoan(site, { ref: '214', lastName: 'Martin' })

    const marked = await app.inject({
      method: 'POST', url: `/v1/admin/loans/${loanId}/charge`,
      headers: { authorization: site.auth }, payload: { charged: true },
    })
    expect(marked.statusCode).toBe(200)
    expect(marked.json().chargedAt).not.toBeNull()

    const undone = await app.inject({
      method: 'POST', url: `/v1/admin/loans/${loanId}/charge`,
      headers: { authorization: site.auth }, payload: { charged: false },
    })
    expect(undone.json().chargedAt).toBeNull()
  })

  it('404 sur un emprunt d\'un autre camping — même message que s\'il n\'existait pas', async () => {
    const a = await seedSite('Camping A')
    const b = await seedSite('Camping B')
    const chezB = await seedLoan(b, { ref: 'B1', lastName: 'ChezB' })

    const res = await app.inject({
      method: 'POST', url: `/v1/admin/loans/${chezB}/charge`,
      headers: { authorization: a.auth }, payload: { charged: true },
    })
    expect(res.statusCode).toBe(404)
  })

  it('marque aussi un emprunt par compte, et ferme la porte à un autre camping', async () => {
    const a = await seedSite('Camping A')
    const b = await seedSite('Camping B')
    const { loanId } = await seedAccountLoan(a)

    const chezLeVoisin = await app.inject({
      method: 'POST', url: `/v1/admin/loans/${loanId}/charge`,
      headers: { authorization: b.auth }, payload: { charged: true },
    })
    expect(chezLeVoisin.statusCode).toBe(404)

    const chezSoi = await app.inject({
      method: 'POST', url: `/v1/admin/loans/${loanId}/charge`,
      headers: { authorization: a.auth }, payload: { charged: true },
    })
    expect(chezSoi.statusCode).toBe(200)
    expect(chezSoi.json().chargedAt).not.toBeNull()
  })
})

describe('GET /v1/admin/loans/daily', () => {
  it('rend une valeur par jour, y compris les jours sans emprunt', async () => {
    const site = await seedSite()
    await seedLoan(site, { ref: '1', lastName: 'Aujourdhui', auJourDeLaBase: true })

    const res = await app.inject({
      method: 'GET', url: '/v1/admin/loans/daily?days=7', headers: { authorization: site.auth },
    })
    expect(res.statusCode).toBe(200)
    const series = res.json()
    expect(series).toHaveLength(7)
    // Un jour creux vaut zéro, il ne disparaît pas de la série.
    expect(series.every((p: { count: number }) => typeof p.count === 'number')).toBe(true)
    expect(series.at(-1).count).toBe(1)
  })
})

/**
 * Le super-admin.
 *
 * Tous les tests ci-dessus passent par un admin de camping, donc par la moitié
 * du code où `auth.scope` filtre le SQL. Le super-admin exécute l'autre moitié :
 * aucun filtre par commune, ni sur la liste, ni sur le marquage, ni sur la
 * courbe. C'est le rôle qui voit tout — donc celui dont une erreur montrerait
 * les clients d'un camping à quelqu'un d'autre, et il n'était pas testé.
 */
describe('super-admin', () => {
  async function seedSuperAdmin(): Promise<string> {
    const id = randomUUID()
    await pgSql`INSERT INTO users (id, firebase_uid, email, role)
      VALUES (${id}, ${'fb-' + id.slice(0, 8)}, ${id.slice(0, 8) + '@t.local'}, 'super_admin')`
    return `Bearer ${app.jwt.sign({ sub: id, role: 'super_admin' })}`
  }

  it('voit les emprunts de tous les campings', async () => {
    const a = await seedSite('Camping A')
    const b = await seedSite('Camping B')
    await seedLoan(a, { ref: 'A1', lastName: 'ChezA' })
    await seedLoan(b, { ref: 'B1', lastName: 'ChezB' })

    const res = await app.inject({
      method: 'GET', url: '/v1/admin/loans', headers: { authorization: await seedSuperAdmin() },
    })
    expect(res.statusCode).toBe(200)
    const noms = res.json()
      .map((l: { stay: { lastName: string } }) => l.stay.lastName)
      .sort()
    expect(noms).toEqual(['ChezA', 'ChezB'])
  })

  it('marque un emprunt quel que soit le camping', async () => {
    const b = await seedSite('Camping B')
    const loanId = await seedLoan(b, { ref: 'B1', lastName: 'ChezB' })

    const res = await app.inject({
      method: 'POST', url: `/v1/admin/loans/${loanId}/charge`,
      headers: { authorization: await seedSuperAdmin() }, payload: { charged: true },
    })
    expect(res.statusCode).toBe(200)
    expect(res.json().chargedAt).not.toBeNull()
  })

  it('compte les emprunts de tous les campings dans la courbe', async () => {
    const a = await seedSite('Camping A')
    const b = await seedSite('Camping B')
    await seedLoan(a, { ref: 'A1', lastName: 'ChezA', auJourDeLaBase: true })
    await seedLoan(b, { ref: 'B1', lastName: 'ChezB', auJourDeLaBase: true })

    const res = await app.inject({
      method: 'GET', url: '/v1/admin/loans/daily?days=7',
      headers: { authorization: await seedSuperAdmin() },
    })
    expect(res.statusCode).toBe(200)
    expect(res.json().at(-1).count).toBe(2)
  })
})

describe('POST /v1/admin/loans/:id/charge — emprunt inexistant', () => {
  /**
   * Distinct du test « emprunt d'un autre camping » : celui-là vérifie qu'on
   * ment par prudence, celui-ci qu'on dit vrai. Les deux rendent 404, mais par
   * deux chemins différents, et seul le second était couvert.
   */
  it('404 sur un identifiant qui n\'existe pas', async () => {
    const site = await seedSite()
    const res = await app.inject({
      method: 'POST', url: `/v1/admin/loans/${randomUUID()}/charge`,
      headers: { authorization: site.auth }, payload: { charged: true },
    })
    expect(res.statusCode).toBe(404)
    expect(res.json()).toEqual({ error: 'loan_not_found' })
  })
})
