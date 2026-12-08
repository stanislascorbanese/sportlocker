import type {
  BorneParc,
  Casier,
  EtatBorne,
  Evenement,
  Parc,
  Scenario,
  SiteParc,
  TypeAlerte,
} from './types'

/**
 * Simulateur local du parc de bornes.
 *
 * Il sert quand l'API simulée n'est pas joignable (démo sans réseau, stand,
 * aperçu) et produit les mêmes formes que `GET /v1/sim/fleet` et le flux
 * `GET /v1/sim/stream`. Tout est pur : un générateur pseudo-aléatoire à graine
 * et une horloge passée en paramètre, pour que les tests rejouent la même
 * journée à l'identique.
 *
 * Ce sont des données fictives — noms d'établissements compris. L'écran qui les
 * affiche doit le dire (« démonstration »).
 *
 * Remarque : `apps/citizen/src/lib/parc/` est la source ; ce dossier en est une copie, les deux
 * applications n’ayant pas de paquet commun pour ça. Une correction ici se
 * reporte là-bas (et inversement).
 */

export type Rng = () => number

/** Générateur à graine (mulberry32) : même graine, même suite. */
export function creerRng(graine: number): Rng {
  let a = graine >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const MATERIEL = ['ballon', 'basket', 'volley', 'pingpong', 'badminton', 'disque', 'boule', 'tennis']

/** Casiers par borne : une borne de huit, comme sur la fiche produit. */
const NB_CASIERS = 8

const SITES_DEMO: { id: string; name: string; lat: number; lng: number; bornes: string[] }[] = [
  { id: 'dunes', name: 'Camping des Dunes', lat: 46.79, lng: -2.0, bornes: ['SL-001', 'SL-002'] },
  { id: 'embruns', name: 'Camping Les Embruns', lat: 46.5, lng: -1.78, bornes: ['SL-003'] },
  { id: 'mouettes', name: 'Camping Les Mouettes', lat: 47.28, lng: -2.39, bornes: ['SL-004'] },
  { id: 'pins', name: 'Camping Les Pins', lat: 45.62, lng: -1.03, bornes: ['SL-005', 'SL-006'] },
]

function nouvelleBorne(serial: string, rang: number, now: Date): BorneParc {
  // Un casier vide par borne au départ, pour que « rendre » ait toujours une
  // porte à ouvrir ; les autres contiennent du matériel.
  const lockers: Casier[] = Array.from({ length: NB_CASIERS }, (_, i) => ({
    n: i + 1,
    state: 'idle' as const,
    kind: i === NB_CASIERS - 1 ? null : MATERIEL[(i + rang) % MATERIEL.length]!,
  }))
  return {
    serial,
    status: 'online',
    available: lockers.filter((c) => c.state === 'idle' && c.kind !== null).length,
    lastSeen: now.toISOString(),
    lockers,
  }
}

export function creerParc(now: Date = new Date()): Parc {
  let rang = 0
  const sites: SiteParc[] = SITES_DEMO.map((s) => ({
    id: s.id,
    name: s.name,
    lat: s.lat,
    lng: s.lng,
    kiosks: s.bornes.map((serial) => nouvelleBorne(serial, rang++, now)),
  }))
  return { updatedAt: now.toISOString(), sites }
}

const compterDispo = (lockers: Casier[]) =>
  lockers.filter((c) => c.state === 'idle' && c.kind !== null).length

/** L'état d'une borne qui n'est ni hors ligne ni porte ouverte : stock bas ou normal. */
function etatDeStock(available: number): EtatBorne {
  return available <= 1 ? 'low_stock' : 'online'
}

function etatApres(borne: BorneParc, lockers: Casier[]): EtatBorne {
  if (borne.status === 'offline' || borne.status === 'door_open') return borne.status
  return etatDeStock(compterDispo(lockers))
}

/**
 * Applique un évènement au parc, sans le modifier : renvoie un nouveau parc.
 * Un évènement pour une borne inconnue est ignoré (le flux de l'API peut
 * parler d'une borne que la photo du parc n'avait pas encore).
 */
export function appliquerEvenement(parc: Parc, ev: Evenement): Parc {
  let touche = false
  const sites = parc.sites.map((site) => {
    if (!site.kiosks.some((k) => k.serial === ev.serial)) return site
    touche = true
    return {
      ...site,
      kiosks: site.kiosks.map((k) => (k.serial === ev.serial ? appliquerABorne(k, ev) : k)),
    }
  })
  return touche ? { ...parc, sites, updatedAt: ev.at } : parc
}

function appliquerABorne(borne: BorneParc, ev: Evenement): BorneParc {
  const maj = (fn: (c: Casier) => Casier) => borne.lockers.map(fn)
  let lockers = borne.lockers
  let status: EtatBorne = borne.status
  let lastSeen = ev.at

  switch (ev.type) {
    case 'loan_started': {
      const cible =
        ev.locker ?? borne.lockers.find((c) => c.state === 'idle' && c.kind !== null)?.n
      lockers = maj((c) => (c.n === cible ? { ...c, state: 'active' } : c))
      break
    }
    case 'loan_returned': {
      const cible = ev.locker ?? borne.lockers.find((c) => c.state === 'active')?.n
      lockers = maj((c) =>
        c.n === cible ? { ...c, state: 'idle', kind: ev.kind ?? c.kind ?? 'ballon' } : c,
      )
      // La porte se referme avec le retour.
      if (status === 'door_open') status = 'online'
      break
    }
    case 'door_open': {
      if (ev.locker != null) {
        lockers = maj((c) => (c.n === ev.locker ? { ...c, state: 'returning' } : c))
      }
      status = 'door_open'
      break
    }
    case 'offline':
      status = 'offline'
      lastSeen = borne.lastSeen
      break
    case 'online':
      status = 'online'
      lockers = maj((c) => (c.state === 'returning' ? { ...c, state: 'idle' } : c))
      break
    case 'overdue':
      // Un non-rendu ne change pas l'état du casier : il reste « sorti ».
      // C'est le journal qui le retient (voir `calculerAlertes`).
      break
  }

  if (status === 'online' || status === 'low_stock') status = etatApres({ ...borne, status: 'online' }, lockers)
  return { ...borne, lockers, status, available: compterDispo(lockers), lastSeen }
}

// ─── Scénarios ───────────────────────────────────────────────────────────────

const toutes = (parc: Parc) => parc.sites.flatMap((s) => s.kiosks)

function choisir<T>(liste: T[], rng: Rng): T | undefined {
  return liste.length ? liste[Math.floor(rng() * liste.length)] : undefined
}

/**
 * Le prochain évènement d'un scénario, ou `null` si rien ne se passe à ce tic.
 *
 * `journal` sert aux non-rendus : on ne signale pas deux fois le même casier.
 */
export function prochainEvenement(
  parc: Parc,
  scenario: Scenario,
  rng: Rng,
  now: Date,
  journal: Evenement[] = [],
): Evenement | null {
  const at = now.toISOString()
  const bornes = toutes(parc)
  const enLigne = bornes.filter((b) => b.status !== 'offline')
  const sorties = enLigne.flatMap((b) =>
    b.lockers.filter((c) => c.state === 'active').map((c) => ({ b, c })),
  )
  const r = rng()

  const sortir = (): Evenement | null => {
    const b = choisir(enLigne.filter((x) => x.lockers.some((c) => c.state === 'idle' && c.kind)), rng)
    if (!b) return null
    const c = choisir(b.lockers.filter((x) => x.state === 'idle' && x.kind), rng)!
    return { type: 'loan_started', serial: b.serial, locker: c.n, at, kind: c.kind }
  }
  const rendre = (): Evenement | null => {
    const s = choisir(sorties, rng)
    return s ? { type: 'loan_returned', serial: s.b.serial, locker: s.c.n, at, kind: s.c.kind } : null
  }

  switch (scenario) {
    case 'journee-calme':
      if (r < 0.35) return sortir()
      if (r < 0.75) return rendre()
      if (r < 0.78) {
        const b = choisir(enLigne, rng)
        return b ? { type: 'door_open', serial: b.serial, locker: null, at } : null
      }
      return null

    case 'pic-apres-midi':
      if (r < 0.6) return sortir()
      if (r < 0.85) return rendre()
      return null

    case 'panne-reseau': {
      const hors = bornes.filter((b) => b.status === 'offline')
      if (hors.length === 0) {
        const b = choisir(bornes, rng)
        return b ? { type: 'offline', serial: b.serial, locker: null, at } : null
      }
      if (r < 0.25) return { type: 'online', serial: hors[0]!.serial, locker: null, at }
      if (r < 0.5 && hors.length < 2) {
        const b = choisir(enLigne, rng)
        return b ? { type: 'offline', serial: b.serial, locker: null, at } : null
      }
      return null
    }

    case 'non-rendu': {
      const dejaSignales = new Set(
        journal.filter((e) => e.type === 'overdue').map((e) => `${e.serial}:${e.locker}`),
      )
      const pas = sorties.filter(({ b, c }) => !dejaSignales.has(`${b.serial}:${c.n}`))
      if (pas.length && r < 0.6) {
        const s = choisir(pas, rng)!
        return { type: 'overdue', serial: s.b.serial, locker: s.c.n, at, kind: s.c.kind }
      }
      if (r < 0.9) return sortir()
      return null
    }
  }
}

// ─── Alertes ─────────────────────────────────────────────────────────────────

export type Alerte = {
  type: TypeAlerte
  serial: string
  siteId: string
  siteName: string
  locker: number | null
  /** Depuis quand, quand on le sait. */
  depuis: string | null
}

const PRIORITE: Record<TypeAlerte, number> = { offline: 0, door_open: 1, overdue: 2, low_stock: 3 }

/**
 * Les alertes du moment, déduites de l'état du parc et du journal.
 *
 * Hors ligne, porte ouverte et stock bas se lisent sur la borne. Un non-rendu,
 * non : c'est un fait sur un emprunt, que seul le flux d'évènements annonce.
 * On le garde tant qu'aucun `loan_returned` ne vient le lever.
 */
export function calculerAlertes(parc: Parc, journal: Evenement[]): Alerte[] {
  const alertes: Alerte[] = []
  const sites = new Map(parc.sites.flatMap((s) => s.kiosks.map((k) => [k.serial, s] as const)))

  for (const site of parc.sites) {
    for (const k of site.kiosks) {
      if (k.status === 'offline') {
        alertes.push({ type: 'offline', serial: k.serial, siteId: site.id, siteName: site.name, locker: null, depuis: k.lastSeen })
      } else if (k.status === 'door_open') {
        alertes.push({ type: 'door_open', serial: k.serial, siteId: site.id, siteName: site.name, locker: null, depuis: k.lastSeen })
      } else if (k.status === 'low_stock') {
        alertes.push({ type: 'low_stock', serial: k.serial, siteId: site.id, siteName: site.name, locker: null, depuis: null })
      }
    }
  }

  const ouverts = new Map<string, Evenement>()
  for (const ev of journal) {
    const cle = `${ev.serial}:${ev.locker ?? ''}`
    if (ev.type === 'overdue') ouverts.set(cle, ev)
    if (ev.type === 'loan_returned') ouverts.delete(cle)
  }
  for (const ev of ouverts.values()) {
    const site = sites.get(ev.serial)
    if (!site) continue
    alertes.push({ type: 'overdue', serial: ev.serial, siteId: site.id, siteName: site.name, locker: ev.locker ?? null, depuis: ev.at })
  }

  return alertes.sort((a, b) => PRIORITE[a.type] - PRIORITE[b.type] || a.serial.localeCompare(b.serial))
}

// ─── Simulateur à état ───────────────────────────────────────────────────────

export type SimulateurLocal = {
  parc(): Parc
  journal(): Evenement[]
  scenario(): Scenario
  changerScenario(s: Scenario): void
  /** Avance d'un tic ; renvoie l'évènement produit, s'il y en a un. */
  tic(now?: Date): Evenement | null
}

const TAILLE_JOURNAL = 400

export function creerSimulateurLocal(
  options: { graine?: number; now?: () => Date; scenario?: Scenario } = {},
): SimulateurLocal {
  const horloge = options.now ?? (() => new Date())
  const rng = creerRng(options.graine ?? 20261208)
  let parc = creerParc(horloge())
  let scenario: Scenario = options.scenario ?? 'journee-calme'
  let journal: Evenement[] = []

  return {
    parc: () => parc,
    journal: () => journal,
    scenario: () => scenario,
    changerScenario: (s) => {
      scenario = s
    },
    tic(now = horloge()) {
      const ev = prochainEvenement(parc, scenario, rng, now, journal)
      if (!ev) return null
      parc = appliquerEvenement(parc, ev)
      journal = [...journal, ev].slice(-TAILLE_JOURNAL)
      return ev
    },
  }
}
