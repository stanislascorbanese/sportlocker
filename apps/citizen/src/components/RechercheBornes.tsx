'use client'

import type { Route } from 'next'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useId, useMemo, useState } from 'react'
import { MapPin, Search } from 'lucide-react'
import { Note, StockPill } from '@/components/Chrome'
import type { Borne } from '@/lib/bornes'
import { useLang } from '@/lib/i18n'
import type { EtatPosition, PositionConnue } from '@/lib/position'
import { chercherBornes, formaterDistance } from '@/lib/recherche-bornes'
import { libelleStock } from '@/lib/stock-bornes'
import type { EtatBornes } from '@/lib/use-bornes'

/** Sans rien de tape, on ne montre que les premieres : la carte est juste en dessous. */
const MAX_SANS_REQUETE = 5

/**
 * Le champ de recherche et la liste qui va avec.
 *
 * La liste est la voie principale (decision du 15/09), la carte vient en
 * appui. Des la premiere lettre, elle se filtre ; sans rien de tape, elle
 * montre les bornes les plus proches quand on sait ou est la personne, sinon
 * les premieres par ordre alphabetique. Toucher une ligne mene a la borne,
 * exactement comme toucher son marqueur sur la carte.
 *
 * Le code imprime sur la borne garde sa porte : valider ce qui est tape, meme
 * si rien ne correspond, ouvre la page de ce code. Une borne fraichement
 * installee peut ne pas etre encore dans la liste ; son code, lui, est deja
 * sur la machine.
 */
export function RechercheBornes({
  bornes,
  etatBornes,
  stocks,
  position,
  etatPosition,
  onPremierGeste,
}: {
  bornes: Borne[]
  etatBornes: EtatBornes
  /** Ce que la carte sait de chaque borne : la liste dit la même chose qu'elle. */
  stocks: ReadonlyMap<string, { articles: number | null; casiersLibres: number }>
  position: PositionConnue | null
  etatPosition: EtatPosition
  /** Premier focus du champ : c'est la qu'on demande la position. */
  onPremierGeste: () => void
}) {
  const { t, lang } = useLang()
  const router = useRouter()
  const idListe = useId()
  const [requete, setRequete] = useState('')
  const tapee = requete.trim()

  const resultats = useMemo(
    () => chercherBornes(bornes, tapee, position, tapee ? Infinity : MAX_SANS_REQUETE),
    [bornes, tapee, position],
  )

  function ouvrir(serial: string) {
    router.push(`/b/${encodeURIComponent(serial)}` as Route)
  }

  return (
    <section className="flex flex-col gap-4" aria-labelledby={`${idListe}-label`}>
      <form
        onSubmit={(event) => {
          event.preventDefault()
          // Un seul resultat : c'est lui. Aucun : on prend ce qui est tape
          // pour un code, tel quel — l'API compare le code a l'exact.
          if (resultats.length === 1) ouvrir(resultats[0]!.serialNumber)
          else if (resultats.length === 0 && tapee) ouvrir(tapee)
        }}
      >
        <label id={`${idListe}-label`} htmlFor={`${idListe}-champ`} className="label">
          {t.recherche.label}
        </label>
        <div className="relative">
          <Search
            size={20}
            aria-hidden
            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-muted"
          />
          <input
            id={`${idListe}-champ`}
            type="search"
            value={requete}
            onChange={(event) => setRequete(event.target.value)}
            onFocus={onPremierGeste}
            className="field pl-12"
            placeholder={t.recherche.placeholder}
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="search"
            aria-controls={`${idListe}-resultats`}
          />
        </div>
      </form>

      {etatBornes === 'erreur' && <Note>{t.carte.bornesIndispo}</Note>}

      {etatPosition === 'demandee' && (
        <p className="text-meta text-ink-muted" role="status">{t.recherche.localisation}</p>
      )}

      {resultats.length > 0 && (
        <div>
          {!tapee && (
            <p className="mb-2 text-meta font-semibold uppercase tracking-wide text-ink-muted">
              {position ? t.recherche.plusProches : t.recherche.toutes}
            </p>
          )}
          <ul id={`${idListe}-resultats`} className="flex flex-col gap-2">
            {resultats.map((b) => (
              <li key={b.serialNumber}>
                <Link
                  href={`/b/${encodeURIComponent(b.serialNumber)}` as Route}
                  className="flex flex-col gap-1.5 rounded-card border border-line bg-surface px-4 py-3 transition-colors hover:border-brand focus-visible:border-brand active:bg-surface-2"
                >
                  <span className="truncate font-semibold">{b.name}</span>
                  {/* Le nom prend toute la largeur ; la distance et la pastille se
                      partagent la ligne du dessous. Sur 390 px, une pastille a cote
                      du nom le tronquait apres deux mots. */}
                  <span className="flex items-center justify-between gap-3 text-meta text-ink-muted">
                    <span className="flex min-w-0 items-center gap-1">
                      <MapPin size={13} aria-hidden className="shrink-0" />
                      <span className="truncate">
                        {b.distanceKm !== null && (
                          <span className="tabular-nums">{formaterDistance(b.distanceKm, lang)}</span>
                        )}
                        {b.distanceKm !== null && b.addressLine && ' · '}
                        {b.addressLine ?? (b.distanceKm === null ? t.recherche.sansPosition : null)}
                      </span>
                    </span>
                    <StockPill
                      count={stocks.get(b.serialNumber)?.articles ?? b.idleLockers}
                      label={libelleStock(t.carte, stocks.get(b.serialNumber), b.idleLockers)}
                    />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      {tapee && resultats.length === 0 && etatBornes !== 'chargement' && (
        <div className="flex flex-col gap-3">
          <Note>{t.recherche.aucune(tapee)}</Note>
          <button type="button" onClick={() => ouvrir(tapee)} className="btn-secondary">
            {t.recherche.ouvrirCode(tapee)}
          </button>
        </div>
      )}
    </section>
  )
}
