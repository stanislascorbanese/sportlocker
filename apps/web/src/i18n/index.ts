/**
 * Langues de la vitrine.
 *
 * Le français est la langue source : ses adresses ne changent pas. L'anglais vit
 * sous `/en`, avec des adresses en anglais (`/en/pricing`, pas `/en/tarifs`).
 * Les textes sont dans des dictionnaires typés (un par page, plus `communs.ts`) :
 * le type de la version anglaise est celui de la version française, donc une
 * clé oubliée fait échouer `astro check`.
 *
 * Seules les pages de `TRADUITES` ont une jumelle anglaise. Pour les autres, les
 * liens de la version anglaise pointent vers la page française, et le sélecteur
 * de langue n'apparaît pas.
 */
export type Lang = 'fr' | 'en'

export const LANGUES: Lang[] = ['fr', 'en']

/** Les pages qui existent dans les deux langues, par clé. */
export const PAGES = {
  accueil: { fr: '/', en: '/en' },
  borne: { fr: '/la-borne', en: '/en/the-kiosk' },
  pourQui: { fr: '/pour-qui', en: '/en/who-its-for' },
  tarifs: { fr: '/tarifs', en: '/en/pricing' },
  installation: { fr: '/installation-sav', en: '/en/installation-support' },
  comment: { fr: '/comment-ca-marche', en: '/en/how-it-works' },
  contact: { fr: '/contact', en: '/en/contact' },
  aPropos: { fr: '/a-propos', en: '/en/about' },
} as const

export type PageKey = keyof typeof PAGES

/** Pages dont la jumelle anglaise est publiée. */
export const TRADUITES: ReadonlySet<PageKey> = new Set<PageKey>(['accueil', 'borne', 'pourQui', 'tarifs', 'installation', 'comment', 'contact', 'aPropos'])

const sansSlashFinal = (p: string): string => (p.length > 1 && p.endsWith('/') ? p.slice(0, -1) : p)

export function langDe(pathname: string): Lang {
  const p = sansSlashFinal(pathname)
  return p === '/en' || p.startsWith('/en/') ? 'en' : 'fr'
}

/** La clé de page d'une adresse, quelle que soit sa langue ; null si la page n'est pas appariée. */
export function cleDe(pathname: string): PageKey | null {
  const p = sansSlashFinal(pathname)
  for (const [cle, adresses] of Object.entries(PAGES) as [PageKey, (typeof PAGES)[PageKey]][]) {
    if (adresses.fr === p || adresses.en === p) return cle
  }
  return null
}

/**
 * L'adresse d'une page dans une langue. Si la page n'a pas (encore) de version
 * anglaise, on retombe sur le français plutôt que sur un lien mort.
 */
export function adresse(lang: Lang, cle: PageKey, ancre = ''): string {
  const langue: Lang = lang === 'en' && TRADUITES.has(cle) ? 'en' : 'fr'
  return PAGES[cle][langue] + ancre
}

/** L'adresse de la même page dans l'autre langue, ou null si elle n'existe pas. */
export function adresseAutreLangue(pathname: string): { lang: Lang; href: string } | null {
  const cle = cleDe(pathname)
  if (!cle || !TRADUITES.has(cle)) return null
  const autre: Lang = langDe(pathname) === 'fr' ? 'en' : 'fr'
  return { lang: autre, href: PAGES[cle][autre] }
}

/** Les alternates hreflang d'une page (fr, en, x-default), vide si elle n'a qu'une langue. */
export function alternates(pathname: string): { hreflang: string; href: string }[] {
  const cle = cleDe(pathname)
  if (!cle || !TRADUITES.has(cle)) return []
  return [
    { hreflang: 'fr', href: PAGES[cle].fr },
    { hreflang: 'en', href: PAGES[cle].en },
    { hreflang: 'x-default', href: PAGES[cle].fr },
  ]
}

export const HTML_LANG: Record<Lang, string> = { fr: 'fr', en: 'en' }
export const OG_LOCALE: Record<Lang, string> = { fr: 'fr_FR', en: 'en_GB' }

/**
 * Texte avec liens internes : `[libellé](cle)` ou `[libellé](cle#ancre)`, où `cle`
 * est une clé de `PAGES`. Rendu avec `set:html` ; les textes sont des constantes
 * du dépôt, jamais une entrée utilisateur.
 */
export function riche(lang: Lang, texte: string, classe = 'lien-texte'): string {
  return texte.replace(/\[([^\]]+)\]\((\w+)(#[\w-]+)?\)/g, (_m, libelle: string, cle: string, ancre?: string) => {
    const href = adresse(lang, cle as PageKey, ancre ?? '')
    return `<a href="${href}" class="${classe}">${libelle}</a>`
  })
}
