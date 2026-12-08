/** Textes de la page contact (hors formulaire, qui est dans communs.ts). */
import type { Lang } from './index'

const fr = {
  titre: 'Demander un devis',
  description:
    'Devis, visite de site ou simple échange sur votre façon de prêter du matériel aujourd’hui. Réponse sous 48 h ouvrées, par mail ou par téléphone.',
  ariane: 'Contact',
  tag: 'Contact',
  h1a: 'Demander un devis.',
  h1b: 'Parlons de votre établissement.',
  intro:
    'Dites-nous la taille de votre établissement et comment vous prêtez du matériel aujourd’hui. On revient sous 48 h ouvrées avec un prix ferme, ou simplement une date pour échanger — les deux nous vont.',
  points: [
    { icone: '⏱', titre: 'Réponse sous 48 h ouvrées', texte: 'Par email, et un appel court si c’est plus simple.' },
    { icone: '📋', titre: 'Devis sans engagement', texte: 'Un prix ferme et un calendrier. Pas de relance à répétition.' },
    { icone: '📍', titre: 'Visite de site offerte', texte: 'Vendée, Loire-Atlantique et Charente-Maritime. Ailleurs : visioconférence, ou déplacement sur devis.' },
  ],
  emailDirect: 'Préférez l\'email direct ?',
}

const en: typeof fr = {
  titre: 'Request a quote',
  description:
    'A quote, a site visit or simply a chat about how you lend equipment today. Reply within 48 working hours, by email or phone.',
  ariane: 'Contact',
  tag: 'Contact',
  h1a: 'Request a quote.',
  h1b: 'Let’s talk about your site.',
  intro:
    'Tell us the size of your site and how you lend equipment today. We come back within 48 working hours with a firm price, or simply a date to talk — either suits us.',
  points: [
    { icone: '⏱', titre: 'Reply within 48 working hours', texte: 'By email, and a short call if that is easier.' },
    { icone: '📋', titre: 'No-obligation quote', texte: 'A firm price and a schedule. No repeated chasing.' },
    { icone: '📍', titre: 'Free site visit', texte: 'Vendée, Loire-Atlantique and Charente-Maritime. Elsewhere: video call, or travel on quote.' },
  ],
  emailDirect: 'Prefer direct email?',
}

export const contactPage: Record<Lang, typeof fr> = { fr, en }
