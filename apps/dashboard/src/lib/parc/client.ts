import { appliquerEvenement, creerSimulateurLocal, type SimulateurLocal } from './simulateur'
import { Evenement, Parc, type Scenario, type Source } from './types'

/**
 * Ouvre le suivi du parc : l'API simulée si elle répond, sinon le simulateur
 * local.
 *
 * Le choix se fait une fois, à l'ouverture, avec un délai court : une démo ne
 * doit pas rester figée parce qu'un serveur dort. Si `apiUrl` est vide, on ne
 * tente même pas le réseau.
 */

/** Ce qu'on utilise d'un `EventSource` : de quoi le simuler dans les tests. */
export type FluxSse = {
  onmessage: ((e: { data: string }) => void) | null
  onerror: (() => void) | null
  close(): void
}

export type OptionsParc = {
  apiUrl?: string | undefined
  fetchFn?: typeof fetch
  creerSse?: (url: string) => FluxSse
  /** Délai accordé à l'API avant de basculer en local. */
  delaiMs?: number
  /** Cadence du simulateur local. */
  ticMs?: number
  simulateur?: SimulateurLocal
  onParc: (parc: Parc) => void
  onEvenement?: (ev: Evenement) => void
}

export type FluxParc = {
  source: Source
  parc: Parc
  changerScenario(s: Scenario): Promise<void>
  fermer(): void
}

async function lireParc(fetchFn: typeof fetch, apiUrl: string, delaiMs: number): Promise<Parc | null> {
  const ctrl = new AbortController()
  const minuteur = setTimeout(() => ctrl.abort(), delaiMs)
  try {
    const res = await fetchFn(`${apiUrl}/v1/sim/fleet`, { cache: 'no-store', signal: ctrl.signal })
    if (!res.ok) return null
    const lu = Parc.safeParse(await res.json())
    return lu.success ? lu.data : null
  } catch {
    return null
  } finally {
    clearTimeout(minuteur)
  }
}

export async function ouvrirParc(opts: OptionsParc): Promise<FluxParc> {
  const fetchFn = opts.fetchFn ?? (typeof fetch === 'function' ? fetch.bind(globalThis) : undefined)
  const apiUrl = (opts.apiUrl ?? '').replace(/\/$/, '')
  const depuisApi =
    apiUrl && fetchFn ? await lireParc(fetchFn, apiUrl, opts.delaiMs ?? 2500) : null

  if (depuisApi && fetchFn) {
    let parc = depuisApi
    opts.onParc(parc)
    const creer =
      opts.creerSse ??
      (typeof EventSource === 'function' ? (u: string) => new EventSource(u) as unknown as FluxSse : undefined)
    const sse = creer?.(`${apiUrl}/v1/sim/stream`)
    if (sse) {
      sse.onmessage = (m) => {
        let brut: unknown
        try {
          brut = JSON.parse(m.data)
        } catch {
          return
        }
        const ev = Evenement.safeParse(brut)
        if (!ev.success) return
        parc = appliquerEvenement(parc, ev.data)
        opts.onParc(parc)
        opts.onEvenement?.(ev.data)
      }
      // EventSource se reconnecte seul ; on n'a rien à faire d'une coupure.
      sse.onerror = () => {}
    }
    return {
      source: 'api',
      get parc() {
        return parc
      },
      async changerScenario(name) {
        await fetchFn(`${apiUrl}/v1/sim/scenario`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ name }),
        })
      },
      fermer: () => sse?.close(),
    }
  }

  const sim = opts.simulateur ?? creerSimulateurLocal()
  opts.onParc(sim.parc())
  const minuteur = setInterval(() => {
    const ev = sim.tic()
    if (!ev) return
    opts.onParc(sim.parc())
    opts.onEvenement?.(ev)
  }, opts.ticMs ?? 2500)

  return {
    source: 'local',
    get parc() {
      return sim.parc()
    },
    async changerScenario(s) {
      sim.changerScenario(s)
    },
    fermer: () => clearInterval(minuteur),
  }
}
