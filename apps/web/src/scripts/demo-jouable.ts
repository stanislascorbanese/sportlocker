/**
 * Logique de la démo jouable (src/components/DemoJouable.astro).
 *
 * Une petite machine à états : scan → identification → choix → ouvert → emprunt
 * → retour → fini. Tout reste dans la page : rien n'est envoyé, rien n'est
 * stocké. Les valeurs saisies par le visiteur ne passent jamais par innerHTML.
 * Avec `prefers-reduced-motion`, les portes et les objets changent d'état d'un
 * coup, sans délai.
 */
import { communs } from '@/i18n/communs'

type Kind = 'foot' | 'basket' | 'ping'
type Etape = 'scan' | 'identif' | 'choix' | 'ouvert' | 'emprunt' | 'retour' | 'fini'

const gabarit = (modele: string, valeurs: Record<string, string | number>): string =>
  modele.replace(/\{(\w+)\}/g, (_, cle: string) => String(valeurs[cle] ?? ''))

export function demarrerDemo(racine: HTMLElement): void {
  // Les textes viennent du dictionnaire de la langue de la page (<html lang>).
  const T = communs[document.documentElement.lang === 'en' ? 'en' : 'fr'].demo.script
  const NOMS: Record<Kind, string> = T.noms
  const LEGENDES: Record<Etape, { atout: string; titre: string; texte: string }> = T.legendes
  const reduit = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const attendre = (ms: number) => new Promise<void>((ok) => setTimeout(ok, reduit ? 0 : ms))

  const q = <T extends HTMLElement>(sel: string) => racine.querySelector<T>(sel)
  const tous = <T extends HTMLElement>(sel: string) => Array.from(racine.querySelectorAll<T>(sel))

  const ecrans = tous('[data-ecran]')
  const casiers = tous('[data-casier]')
  const live = q('[data-live]')
  const etatBorne = q('[data-borne-etat]')
  const qr = racine.querySelector<SVGElement>('[data-qr]')
  const viseur = q('[data-viseur]')

  const casier = (n: number) => casiers.find((c) => c.dataset.casier === String(n))!
  const initial = casiers.map((c) => c.dataset.k ?? '')

  let etape: Etape = 'scan'
  let occupe = false
  let choix: Kind | null = null
  let numeroPris = 0
  let sejour = '214'
  let nom = 'Martin'

  const annoncer = (texte: string) => {
    if (live) live.textContent = texte
  }

  const compter = (k: Kind) => casiers.filter((c) => c.dataset.k === k).length
  const occupes = () => casiers.filter((c) => c.dataset.k).length

  function majStocks() {
    for (const k of ['foot', 'basket', 'ping'] as Kind[]) {
      const n = compter(k)
      const span = q(`[data-stock="${k}"]`)
      const bouton = q<HTMLButtonElement>(`[data-kind="${k}"]`)
      if (span) span.textContent = n === 0 ? T.toutSorti : n === 1 ? T.unDispo : gabarit(T.nDispos, { n })
      if (bouton) bouton.disabled = n === 0
    }
    const o = q('[data-occupes]')
    if (o) o.textContent = String(occupes())
  }

  function legende(e: Etape) {
    const l = LEGENDES[e]
    const a = q('[data-legende-atout]')
    const t = q('[data-legende-titre]')
    const x = q('[data-legende-texte]')
    if (a) a.textContent = l.atout
    if (t) t.textContent = l.titre
    if (x) x.textContent = l.texte
  }

  function aller(e: Etape, focus = true) {
    etape = e
    for (const s of ecrans) s.hidden = s.dataset.ecran !== e
    legende(e)
    if (focus) {
      const cible = q(`[data-ecran="${e}"]`)?.querySelector<HTMLElement>('input, button:not(:disabled)')
      cible?.focus({ preventScroll: true })
    }
  }

  function majGerant() {
    const ligne = q('[data-ligne]')
    const rien = q('[data-rien]')
    const dehors = etape === 'emprunt' || etape === 'retour'
    if (ligne) ligne.hidden = !dehors
    if (rien) rien.hidden = dehors
    if (dehors && choix) {
      const set = (sel: string, v: string) => {
        const el = q(sel)
        if (el) el.textContent = v
      }
      set('[data-l-objet]', NOMS[choix])
      set('[data-l-sejour]', sejour)
      set('[data-l-nom]', nom)
      set('[data-l-casier]', String(numeroPris))
    }
  }

  const setNum = (ecran: Etape, n: number) => {
    const el = q(`[data-ecran="${ecran}"] [data-num]`)
    if (el) el.textContent = String(n)
  }

  async function ouvrir(n: number) {
    const c = casier(n)
    c.classList.add('is-open')
    if (etatBorne) etatBorne.textContent = gabarit(T.porteOuverte, { n })
    await attendre(650)
  }
  async function fermer(n: number) {
    const c = casier(n)
    c.classList.remove('is-open', 'is-prend', 'is-depose')
    if (etatBorne) etatBorne.textContent = T.fermes
    await attendre(550)
  }

  async function scanner() {
    viseur?.classList.add('is-scan')
    qr?.classList.add('is-vise')
    annoncer(T.codeLu)
    await attendre(1100)
    viseur?.classList.remove('is-scan')
    qr?.classList.remove('is-vise')
    aller('identif')
  }

  function identifier(form: HTMLFormElement) {
    const donnees = new FormData(form)
    const s = String(donnees.get('sejour') ?? '').trim()
    const n = String(donnees.get('nom') ?? '').trim()
    const err = q('[data-erreur]')
    if (!s || !n) {
      if (err) err.hidden = false
      return
    }
    if (err) err.hidden = true
    sejour = s
    nom = n
    majStocks()
    annoncer(gabarit(T.bonjour, { nom: n }))
    aller('choix')
  }

  async function choisir(k: Kind) {
    const dispo = casiers.filter((c) => c.dataset.k === k)
    if (dispo.length === 0) return
    choix = k
    // Le casier le plus loin dans la liste : même numéro que sur les écrans de l'appli.
    numeroPris = Number(dispo[dispo.length - 1]!.dataset.casier)
    setNum('ouvert', numeroPris)
    aller('ouvert', false)
    annoncer(gabarit(T.ouvert, { n: numeroPris }))
    await ouvrir(numeroPris)
    q<HTMLElement>('[data-ecran="ouvert"] button')?.focus({ preventScroll: true })
  }

  async function prendre() {
    if (!choix) return
    const c = casier(numeroPris)
    c.classList.add('is-prend')
    await attendre(520)
    c.dataset.k = ''
    await fermer(numeroPris)
    const o = q('[data-ecran="emprunt"] [data-objet]')
    if (o) o.textContent = NOMS[choix]
    const h = q('[data-heure]')
    if (h) h.textContent = new Date().toLocaleTimeString(T.locale, { hour: '2-digit', minute: '2-digit' })
    const sj = q('[data-ecran="emprunt"] [data-sejour]')
    if (sj) sj.textContent = sejour
    const num = q('[data-ecran="emprunt"] [data-num]')
    if (num) num.textContent = String(numeroPris)
    majStocks()
    aller('emprunt')
    majGerant()
    annoncer(gabarit(T.empruntEnregistre, { objet: NOMS[choix], n: numeroPris }))
  }

  async function rendre() {
    // Le casier 6 s'il est libre, comme sur l'écran de l'appli ; sinon le premier libre.
    const libre = casiers.find((c) => c.dataset.casier === '6' && !c.dataset.k) ?? casiers.find((c) => !c.dataset.k)
    if (!libre || !choix) return
    const n = Number(libre.dataset.casier)
    setNum('retour', n)
    aller('retour', false)
    annoncer(gabarit(T.deposez, { n }))
    libre.dataset.k = choix
    libre.classList.add('is-depose')
    await ouvrir(n)
    numeroPris = n
    q<HTMLElement>('[data-ecran="retour"] button')?.focus({ preventScroll: true })
  }

  async function deposer() {
    await fermer(numeroPris)
    majStocks()
    aller('fini')
    majGerant()
    annoncer(T.retourEnregistre)
  }

  function rejouer() {
    casiers.forEach((c, i) => {
      c.dataset.k = initial[i] ?? ''
      c.classList.remove('is-open', 'is-prend', 'is-depose')
    })
    choix = null
    numeroPris = 0
    majStocks()
    aller('scan')
    majGerant()
    if (etatBorne) etatBorne.textContent = T.fermes
    annoncer(T.remise)
  }

  async function agir(fn: () => void | Promise<void>) {
    if (occupe) return
    occupe = true
    racine.classList.add('is-occupe')
    try {
      await fn()
    } finally {
      occupe = false
      racine.classList.remove('is-occupe')
    }
  }

  racine.addEventListener('click', (ev) => {
    const cible = (ev.target as HTMLElement).closest<HTMLElement>('[data-act]')
    if (!cible || !racine.contains(cible)) return
    const act = cible.dataset.act
    if (act === 'scanner') void agir(scanner)
    else if (act === 'choisir') void agir(() => choisir(cible.dataset.kind as Kind))
    else if (act === 'prendre') void agir(prendre)
    else if (act === 'rendre') void agir(rendre)
    else if (act === 'deposer') void agir(deposer)
    else if (act === 'rejouer') void agir(rejouer)
  })

  racine.addEventListener('submit', (ev) => {
    const form = (ev.target as HTMLElement).closest<HTMLFormElement>('form[data-act="identifier"]')
    if (!form) return
    ev.preventDefault()
    void agir(() => identifier(form))
  })

  majStocks()
  aller('scan', false)
  majGerant()
  racine.classList.add('is-pret')
}
