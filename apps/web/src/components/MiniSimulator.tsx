import { useMemo, useState } from 'react'
import { EMPLACEMENTS_PAR_BORNE, OFFRES, recommendBornes } from '@/data/site'
import { tarifs } from '@/i18n/tarifs'
import type { Lang } from '@/i18n'

/**
 * Aide au dimensionnement et au budget.
 *
 * Ce n'est pas un simulateur de rentabilité : l'ancienne version projetait un
 * revenu de locations et un taux de subvention, deux chiffres inventés. Elle
 * répond à la seule question qu'un gérant se pose devant une grille tarifaire —
 * « chez moi, ça fait combien de bornes et combien d'euros ? »
 */

const eur = (n: number, lang: Lang): string => {
  const nombre = new Intl.NumberFormat(tarifs[lang].simulateur.locale, { maximumFractionDigits: 0 }).format(n)
  return lang === 'en' ? `€${nombre} excl. VAT` : `${nombre} € HT`
}

// Montants unitaires par formule, dérivés d'OFFRES pour rester cohérents avec
// la grille affichée juste au-dessus sur la page.
const PILOTE_SAISON = 894
const ACHAT_AN1 = 4500 + 790
const ACHAT_SUITE = 790
const LOCATION_SAISON = 349 * 6

export default function MiniSimulator({ lang = 'fr' }: { lang?: Lang }) {
  const t = tarifs[lang].simulateur
  const [emplacements, setEmplacements] = useState(180)

  const chiffres = useMemo(() => {
    const bornes = recommendBornes(emplacements)
    return {
      bornes,
      pilote: bornes * PILOTE_SAISON,
      achatAn1: bornes * ACHAT_AN1,
      achatSuite: bornes * ACHAT_SUITE,
      location: bornes * LOCATION_SAISON,
    }
  }, [emplacements])

  return (
    <div className="card-dark p-7 sm:p-9">
      <label
        htmlFor="emplacements"
        className="block text-xs uppercase tracking-[0.12em] text-white/55 mb-3"
      >
        {t.emplacements}
      </label>
      <input
        id="emplacements"
        type="range"
        min={40}
        max={600}
        step={10}
        value={emplacements}
        onChange={(event) => setEmplacements(Number(event.target.value))}
        className="w-full accent-brand-500"
      />
      <div className="flex flex-wrap items-baseline gap-x-3 mt-2 mb-8">
        <span className="font-extrabold text-3xl text-white">{emplacements}</span>
        <span className="text-white/50 font-light">{t.emplacementsUnite}</span>
        <span className="text-brand-400 font-medium ml-auto">
          {chiffres.bornes} {chiffres.bornes > 1 ? t.borne[1] : t.borne[0]}
        </span>
      </div>

      <div className="grid sm:grid-cols-3 gap-5">
        <div>
          <div className="text-xs uppercase tracking-[0.1em] text-brand-400 mb-1">
            {lang === 'en' ? t.pilote : (OFFRES[0]?.label ?? t.pilote)}
          </div>
          <div className="font-extrabold text-2xl text-white">{eur(chiffres.pilote, lang)}</div>
          <div className="text-xs text-white/45 font-light mt-1">{t.parSaison}</div>
        </div>
        <div>
          <div className="text-xs uppercase tracking-[0.1em] text-white/45 mb-1">{t.achat}</div>
          <div className="font-extrabold text-2xl text-white">{eur(chiffres.achatAn1, lang)}</div>
          <div className="text-xs text-white/45 font-light mt-1">
            {t.premiere} {eur(chiffres.achatSuite, lang)}
          </div>
        </div>
        <div>
          <div className="text-xs uppercase tracking-[0.1em] text-white/45 mb-1">{t.location}</div>
          <div className="font-extrabold text-2xl text-white">{eur(chiffres.location, lang)}</div>
          <div className="text-xs text-white/45 font-light mt-1">{t.toutCompris}</div>
        </div>
      </div>

      <p className="text-xs text-white/40 font-light mt-7 leading-relaxed">
        {t.noteAvant} {EMPLACEMENTS_PAR_BORNE} {t.noteApres}
      </p>
    </div>
  )
}
