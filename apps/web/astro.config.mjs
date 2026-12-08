import { defineConfig } from 'astro/config'
import tailwind from '@astrojs/tailwind'
import react from '@astrojs/react'
import sitemap from '@astrojs/sitemap'
import { PAGES, TRADUITES } from './src/i18n/index.ts'

// Pages exclues du sitemap : pages légales/utilitaires à faible valeur SEO.
// On les laisse indexables (pas de noindex) mais hors sitemap, comme le faisait
// l'ancien sitemap.xml manuel — qui dérivait à chaque ajout de page.
//
// `/contact` N'EN EST PLUS. Le commentaire qui justifiait son exclusion disait
// qu'elle était en `noindex` ; elle ne l'est plus — `Base.astro` n'émet la
// balise que si la page la demande, et `/contact` passe `noindex={false}`. Une
// page de conversion indexable et absente du sitemap, c'est le signal
// contradictoire inverse de celui qu'on voulait éviter.
const SITEMAP_EXCLUDE = [
  '/cgu', '/cgv', '/mentions-legales', '/confidentialite',
  // Anciennes adresses, désormais redirigées en 301 par `public/serve.json`.
  // Elles restent listées ici par sécurité : si une page-relais réapparaissait,
  // elle n'entrerait pas au sitemap pour autant.
  '/mairies', '/couverture', '/communes', '/faq', '/campings',
]

// Sitemap multilingue : chaque page qui existe en français et en anglais déclare
// ses deux versions (xhtml:link). Les adresses anglaises ne sont pas celles du
// français (`/en/pricing`), donc le réglage `i18n` du plugin ne s'applique pas :
// on construit les alternates à la main, depuis la même table que les pages.
const ALTERNATES = new Map()
for (const cle of TRADUITES) {
  const { fr, en } = PAGES[cle]
  const liens = [
    { url: `https://sportlocker.fr${fr}`, lang: 'fr' },
    { url: `https://sportlocker.fr${en}`, lang: 'en' },
  ]
  ALTERNATES.set(`https://sportlocker.fr${fr}`, liens)
  ALTERNATES.set(`https://sportlocker.fr${en}`, liens)
}

export default defineConfig({
  site: 'https://sportlocker.fr',
  trailingSlash: 'never',
  integrations: [
    tailwind({ applyBaseStyles: false }),
    react(),
    sitemap({
      filter: (page) =>
        !SITEMAP_EXCLUDE.some((path) => page === `https://sportlocker.fr${path}`),
      serialize(item) {
        const sans = item.url.length > 'https://sportlocker.fr/'.length ? item.url.replace(/\/$/, '') : item.url
        const liens = ALTERNATES.get(sans)
        if (liens) item.links = liens
        return item
      },
    }),
  ],
  build: {
    inlineStylesheets: 'auto',
  },
  vite: {
    build: {
      assetsInlineLimit: 4096,
    },
  },
})
