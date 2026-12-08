import type { FastifyInstance } from 'fastify'

import { Fleet } from './fleet.js'

export interface SimEnv {
  SIM_SPEED: number
  SIM_SEED: number
  SIM_OVERDUE_MIN: number
}

/** Cadence de l'horloge du parc : une fois par seconde réelle. */
export const TICK_MS = 1000

/**
 * Crée le parc et cadence son horloge. Le minuteur ne retient pas le process
 * (`unref`) et s'arrête à la fermeture de l'application.
 */
export function startSimFleet(app: FastifyInstance, env: SimEnv): Fleet {
  const fleet = new Fleet({ seed: env.SIM_SEED, speed: env.SIM_SPEED, overdueAfterMin: env.SIM_OVERDUE_MIN })
  const timer = setInterval(() => fleet.advance(TICK_MS * env.SIM_SPEED), TICK_MS)
  timer.unref()
  app.addHook('onClose', async () => {
    clearInterval(timer)
  })
  app.log.warn({ speed: env.SIM_SPEED }, 'sim_fleet_enabled — bornes fictives sur /v1/kiosk et /v1/sim')
  return fleet
}
