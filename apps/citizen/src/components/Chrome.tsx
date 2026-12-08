'use client'

import Link from 'next/link'
import { LangPicker } from './LangPicker'
import { ThemeToggle } from './ThemeToggle'

/**
 * Bandeau haut. Volontairement pauvre : ni menu, ni compte, ni notification.
 * Le nom du site rassure le vacancier sur le fait qu'il est au bon endroit ;
 * les deux réglages à droite sont les seuls qu'il puisse avoir besoin de
 * toucher, et il les touche une fois.
 */
export function TopBar({
  siteName,
  compact = false,
}: {
  siteName?: string | undefined
  /** Accueil carte : l'en-tête garde la place de la carte, et se pose à ras du bord. */
  compact?: boolean
}) {
  return (
    <header
      className={`flex items-center justify-between gap-2 ${compact ? 'shrink-0 px-4 pb-2' : 'mb-6'}`}
      style={compact ? { paddingTop: 'calc(var(--safe-top) + 0.5rem)' } : undefined}
    >
      <Link href="/" className="flex min-w-0 flex-1 items-center gap-2">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo-mark.png" alt="" width={32} height={32} className="h-8 w-8 shrink-0" />
        <span className="min-w-0">
          <span className="block whitespace-nowrap font-display text-[1.0625rem] font-bold leading-none tracking-tight text-ink">
            Sport<span className="text-brand">Locker</span>
          </span>
          {siteName ? (
            <span className="mt-1 block truncate text-[0.9375rem] font-semibold leading-tight text-ink-muted">
              {siteName}
            </span>
          ) : null}
        </span>
      </Link>
      <div className="flex shrink-0 items-center gap-1">
        <LangPicker />
        <ThemeToggle />
      </div>
    </header>
  )
}

export function Note({
  tone = 'info',
  children,
}: {
  tone?: 'info' | 'error'
  children: React.ReactNode
}) {
  const styles =
    tone === 'error'
      ? 'border-danger/40 bg-danger-soft text-danger'
      : 'border-line bg-surface-2 text-ink-muted'

  return (
    <p
      role={tone === 'error' ? 'alert' : undefined}
      className={`rounded-card border px-4 py-3 text-[0.9375rem] leading-relaxed ${styles}`}
    >
      {children}
    </p>
  )
}

export function Spinner({ label }: { label: string }) {
  return (
    <div className="flex flex-col items-center gap-4 py-16 text-ink-muted" role="status">
      <span className="h-9 w-9 animate-spin rounded-full border-[3px] border-line border-t-brand" />
      <span className="text-[0.9375rem]">{label}</span>
    </div>
  )
}

/**
 * La pastille de disponibilité, reprise de l'ancienne app.
 *
 * C'était le seul élément de l'écran précédent qu'on lisait sans lire : un
 * chiffre sur fond coloré dit « il y en a » ou « il n'y en a plus » avant même
 * qu'on ait décodé le mot à côté. Le mot reste quand même, parce qu'une
 * information portée par la seule couleur n'existe pas pour un daltonien.
 */
export function StockPill({ count, label }: { count: number; label: string }) {
  return (
    <span
      className={
        /* Neutre dans les deux cas. Le vert de la marque ne sert qu'à ce qui se
         * touche : une pastille de stock informe, elle ne se clique pas. La
         * teindre en vert apprenait au vacancier que le vert ne veut rien dire. */
        'inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-surface-2 px-2.5 py-1 ' +
        'text-[0.8125rem] font-bold tabular-nums text-ink-muted'
      }
    >
      {label}
    </span>
  )
}
