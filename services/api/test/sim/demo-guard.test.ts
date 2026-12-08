/**
 * Garde-fou du serveur de démonstration : sans base, sans réseau.
 */
import { describe, expect, it } from 'vitest'

import { shouldEnableSim } from '../../src/sim/fleet.js'
import {
  FORBIDDEN_DEMO_VARIABLES,
  PRODUCTION_ORIGINS,
  evaluateSimDemoGuard,
  isFlagOn,
  isOfflineHost,
  isSimDemoServer,
} from '../../src/sim/guard.js'

/** Environnement d'une démo correctement configurée. */
const DEMO = {
  SIM_DEMO_SERVER: '1',
  SIM_FLEET: '1',
  DATABASE_URL: 'postgres://demo:demo@localhost:5432/demo',
  CORS_ALLOWED_ORIGINS: 'https://demo.sportlocker.fr',
} as const

function verdict(over: Record<string, string | undefined> = {}) {
  return evaluateSimDemoGuard({ ...DEMO, ...over })
}

describe('isFlagOn', () => {
  it('ne reconnaît que 1 et true', () => {
    expect(isFlagOn('1')).toBe(true)
    expect(isFlagOn('true')).toBe(true)
    for (const v of ['0', 'false', '', 'yes', 'TRUE', undefined]) expect(isFlagOn(v)).toBe(false)
  })
})

describe('isOfflineHost', () => {
  it('admet la boucle locale et les domaines .invalid', () => {
    for (const h of ['localhost', '127.0.0.1', '::1', '[::1]', 'LOCALHOST', 'db.invalid', 'x.localhost']) {
      expect(isOfflineHost(h)).toBe(true)
    }
  })
  it('refuse tout hôte réel', () => {
    for (const h of ['postgres.railway.internal', 'monorail.proxy.rlwy.net', 'db.example.com', '10.0.0.5', 'invalid.example.com']) {
      expect(isOfflineHost(h)).toBe(false)
    }
  })
})

describe('evaluateSimDemoGuard — service non déclaré démo', () => {
  it('ne demande rien, n’autorise rien, ne se plaint de rien', () => {
    const v = evaluateSimDemoGuard({ DATABASE_URL: 'postgres://u:p@db.prod.example.com/x', STRIPE_SECRET_KEY: 'sk_live_x' })
    expect(v).toEqual({ requested: false, allowed: false, reasons: [] })
  })
  it('ignore SIM_DEMO_SERVER=0', () => {
    expect(evaluateSimDemoGuard({ ...DEMO, SIM_DEMO_SERVER: '0' }).requested).toBe(false)
  })
})

describe('evaluateSimDemoGuard — démo valide', () => {
  it('autorise une démo propre', () => {
    expect(verdict()).toEqual({ requested: true, allowed: true, reasons: [] })
    expect(isSimDemoServer({ ...DEMO })).toBe(true)
  })
  it('accepte true, Redis et MQTT en boucle locale, plusieurs origines', () => {
    const v = verdict({
      SIM_DEMO_SERVER: 'true',
      SIM_FLEET: 'true',
      REDIS_URL: 'redis://127.0.0.1:6379',
      MQTT_URL: 'mqtt://localhost:1883',
      DATABASE_URL: 'postgres://u:p@db.invalid/x',
      PAYMENTS_PROVIDER: 'simulate',
      CORS_ALLOWED_ORIGINS: 'https://demo.sportlocker.fr/, https://demo-app.up.railway.app',
    })
    expect(v.allowed).toBe(true)
  })
})

describe('evaluateSimDemoGuard — refus', () => {
  it('refuse sans SIM_FLEET', () => {
    const v = verdict({ SIM_FLEET: undefined })
    expect(v.allowed).toBe(false)
    expect(v.reasons.join()).toContain('SIM_FLEET')
  })

  it('refuse une vraie base Railway ou externe', () => {
    for (const url of [
      'postgresql://postgres:x@postgres.railway.internal:5432/railway',
      'postgres://u:p@monorail.proxy.rlwy.net:12345/railway',
      'postgres://u:p@db.supabase.co:5432/postgres',
    ]) {
      const v = verdict({ DATABASE_URL: url })
      expect(v.allowed).toBe(false)
      expect(v.reasons.join()).toContain('DATABASE_URL')
    }
  })

  it('refuse une base absente ou illisible', () => {
    expect(verdict({ DATABASE_URL: undefined }).reasons).toContain('DATABASE_URL absent')
    expect(verdict({ DATABASE_URL: '' }).reasons).toContain('DATABASE_URL absent')
    expect(verdict({ DATABASE_URL: 'pas une url' }).reasons).toContain('DATABASE_URL illisible')
  })

  it('refuse un Redis ou un broker MQTT réels', () => {
    expect(verdict({ REDIS_URL: 'redis://default:x@redis.railway.internal:6379' }).reasons.join()).toContain('REDIS_URL')
    expect(verdict({ MQTT_URL: 'mqtts://abc.emqxsl.com:8883' }).reasons.join()).toContain('MQTT_URL')
  })

  it.each(FORBIDDEN_DEMO_VARIABLES)('refuse %s posé', (name) => {
    const v = verdict({ [name]: 'valeur-reelle' })
    expect(v.allowed).toBe(false)
    expect(v.reasons.join()).toContain(name)
  })

  it('tolère une variable interdite laissée vide', () => {
    expect(verdict({ STRIPE_SECRET_KEY: '' }).allowed).toBe(true)
  })

  it('refuse PAYMENTS_PROVIDER=stripe', () => {
    const v = verdict({ PAYMENTS_PROVIDER: 'stripe' })
    expect(v.allowed).toBe(false)
    expect(v.reasons.join()).toContain('PAYMENTS_PROVIDER')
  })

  it('refuse un CORS vide ou à joker', () => {
    expect(verdict({ CORS_ALLOWED_ORIGINS: undefined }).allowed).toBe(false)
    expect(verdict({ CORS_ALLOWED_ORIGINS: ' , ' }).allowed).toBe(false)
    expect(verdict({ CORS_ALLOWED_ORIGINS: '*' }).reasons.join()).toContain('joker')
  })

  it.each(PRODUCTION_ORIGINS)('refuse l’origine de production %s', (origin) => {
    for (const listed of [origin, `${origin}/`, origin.toUpperCase().replace('HTTPS', 'https')]) {
      const v = verdict({ CORS_ALLOWED_ORIGINS: `https://demo.sportlocker.fr,${listed}` })
      expect(v.allowed).toBe(false)
      expect(v.reasons.join()).toContain('production')
    }
  })

  it('cumule les raisons', () => {
    const v = verdict({ SIM_FLEET: undefined, DATABASE_URL: 'postgres://u:p@real.example.com/x', STRIPE_SECRET_KEY: 'sk' })
    expect(v.reasons.length).toBeGreaterThanOrEqual(3)
    expect(isSimDemoServer({ ...DEMO, SIM_FLEET: undefined })).toBe(false)
  })
})

describe('shouldEnableSim — exception démo', () => {
  it('reste refusé en production sans verdict de démo', () => {
    expect(shouldEnableSim(true, 'production')).toBe(false)
    expect(shouldEnableSim(true, 'production', false)).toBe(false)
  })
  it('monte en production seulement avec le verdict de démo', () => {
    expect(shouldEnableSim(true, 'production', true)).toBe(true)
  })
  it('exige toujours SIM_FLEET, même avec le verdict', () => {
    expect(shouldEnableSim(false, 'production', true)).toBe(false)
    expect(shouldEnableSim(undefined, 'production', true)).toBe(false)
  })
})
