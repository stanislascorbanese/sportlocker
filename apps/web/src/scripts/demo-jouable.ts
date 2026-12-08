/**
 * Logique de la démo jouable (src/components/DemoJouable.astro).
 *
 * Une petite machine à états : scan → identification → choix → ouvert → emprunt
 * → retour → fini. Tout reste dans la page : rien n'est envoyé, rien n'est
 * stocké. Les valeurs saisies par le visiteur ne passent jamais par innerHTML.
 * Avec `prefers-reduced-motion`, les portes et les objets changent d'état d'un
 * coup, sans délai.
 */
type Kind = 'foot' | 'basket' | 'ping'
type Etape = 'scan' | 'identif' | 'choix' | 'ouvert' | 'emprunt' | 'retour' | 'fini'

const NOMS: Record<Kind, string> = {
  foot: 'Ballon de football',
  basket: 'Ballon de basket',
  ping: 'Raquettes de ping-pong',
}

// La légende au-dessus de la scène : ce que chaque étape apporte au camping.
const LEGENDES: Record<Etape, { atout: string; titre: string; texte: string }> = {
  scan: {
    atout: 'Rien à installer',
    titre: 'Il scanne le code collé sur la borne',
    texte: 'L’appareil photo du téléphone suffit : le code ouvre la page dans le navigateur. Pas d’application à télécharger, pas de borne à toucher.',
  },
  identif: {
    atout: 'Aucun compte à créer',
    titre: 'Il s’identifie avec son contrat de séjour',
    texte: 'Numéro de séjour et nom de famille : ceux que votre accueil a déjà vérifiés. Ni mot de passe, ni e-mail, ni carte bancaire.',
  },
  choix: {
    atout: 'Plus de file à l’accueil',
    titre: 'Il voit ce qu’il reste, et choisit',
    texte: 'Disponible ou déjà sorti : l’écran dit la vérité. Un article à la fois, il en reste pour les autres.',
  },
  ouvert: {
    atout: 'Un emprunt nominatif',
    titre: 'La porte s’ouvre, le numéro s’affiche',
    texte: 'Le casier s’ouvre, son numéro est écrit sur la porte. L’emprunt est enregistré au nom du séjour, avec la date et l’heure.',
  },
  emprunt: {
    atout: 'Un emprunt nominatif',
    titre: 'Il joue, et l’accueil sait où est le ballon',
    texte: 'Le nom du client et son emplacement apparaissent dans la liste des non-rendus, à l’accueil, jusqu’au retour.',
  },
  retour: {
    atout: 'Un retour enregistré',
    titre: 'Il rend, la borne enregistre',
    texte: 'Un casier libre s’ouvre pour déposer le matériel. Le retour est noté tout seul : votre accueil n’a rien à vérifier.',
  },
  fini: {
    atout: 'Un retour enregistré',
    titre: 'C’est rentré, la liste se vide',
    texte: 'Le matériel est de nouveau disponible pour le client suivant, sans que personne ait eu à compter.',
  },
}

export function demarrerDemo(racine: HTMLElement): void {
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
      if (span) span.textContent = n === 0 ? 'Tout est sorti' : n === 1 ? '1 disponible' : `${n} disponibles`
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
    if (etatBorne) etatBorne.textContent = `La porte du casier ${n} est ouverte.`
    await attendre(650)
  }
  async function fermer(n: number) {
    const c = casier(n)
    c.classList.remove('is-open', 'is-prend', 'is-depose')
    if (etatBorne) etatBorne.textContent = 'Les huit casiers sont fermés.'
    await attendre(550)
  }

  async function scanner() {
    viseur?.classList.add('is-scan')
    qr?.classList.add('is-vise')
    annoncer('Code lu.')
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
    annoncer(`Bonjour ${n}. Choisissez un article.`)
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
    annoncer(`C’est ouvert. Casier ${numeroPris}.`)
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
    if (h) h.textContent = new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
    const sj = q('[data-ecran="emprunt"] [data-sejour]')
    if (sj) sj.textContent = sejour
    const num = q('[data-ecran="emprunt"] [data-num]')
    if (num) num.textContent = String(numeroPris)
    majStocks()
    aller('emprunt')
    majGerant()
    annoncer(`Emprunt enregistré : ${NOMS[choix]}, casier ${numeroPris}. Il apparaît dans les non-rendus de l’accueil.`)
  }

  async function rendre() {
    // Le casier 6 s'il est libre, comme sur l'écran de l'appli ; sinon le premier libre.
    const libre = casiers.find((c) => c.dataset.casier === '6' && !c.dataset.k) ?? casiers.find((c) => !c.dataset.k)
    if (!libre || !choix) return
    const n = Number(libre.dataset.casier)
    setNum('retour', n)
    aller('retour', false)
    annoncer(`Déposez le matériel dans le casier ${n}.`)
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
    annoncer('Retour enregistré. La liste des non-rendus est vide.')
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
    if (etatBorne) etatBorne.textContent = 'Les huit casiers sont fermés.'
    annoncer('Démo remise au début.')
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
