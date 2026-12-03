import type { Metadata } from 'next'
import type { ReactNode } from 'react'

import { Shell } from '../components/Shell'
import { LangProvider } from '../lib/lang-client'
import { getLang } from '../lib/lang-server'
import { getSessionUser } from '../lib/session-server'
import { ThemeProvider } from '../lib/theme'
import './globals.css'

export const metadata: Metadata = {
  title: 'SportLocker — Dashboard opérateur',
  description: 'Pilotage des distributeurs IoT SportLocker',
}

/**
 * Script anti-FOUC : pose la classe `dark` sur <html> AVANT le premier
 * paint quand l'utilisateur a stocké `dark` ou n'a aucune préférence
 * (dashboard est clair par défaut — pas de detection prefers-color-scheme
 * pour ne pas surprendre les admins habitués au look navy).
 *
 * IMPORTANT : la logique doit rester en sync avec `resolveTheme()` dans
 * `lib/theme.tsx`. Si tu changes l'une, change l'autre.
 */
const themeBootstrapScript = `
(function() {
  try {
    var stored = localStorage.getItem('sl-dashboard-theme');
    // Clair par défaut. Le sombre n'est posé que si l'utilisateur l'a choisi,
    // ou s'il suit le système (mode 'system') et que celui-ci est sombre.
    var dark = stored === 'dark'
      || (stored === 'system'
        && window.matchMedia('(prefers-color-scheme: dark)').matches);
    if (dark) document.documentElement.classList.add('dark');
  } catch (e) {}
})();
`

export default async function RootLayout({ children }: { children: ReactNode }) {
  const [user, lang] = await Promise.all([getSessionUser(), getLang()])
  return (
    <html lang={lang}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootstrapScript }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* En lien plutôt qu'en next/font : le build reste possible hors ligne,
            la pile système prend le relais sans que la mise en page bouge. */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@600;700&display=swap"
        />
      </head>
      <body className="min-h-screen bg-white font-sans text-navy-900 antialiased dark:bg-navy-900 dark:text-white">
        <ThemeProvider>
          <LangProvider initial={lang}>
            <Shell user={user}>{children}</Shell>
          </LangProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
