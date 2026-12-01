/**
 * Les trois e-mails de la caution du libre-service : le rappel (à mi-chemin
 * puis une heure avant), le débit effectué, le débit refusé.
 *
 * Même facture que signin-link.ts : HTML sobre, texte brut complet, rien qui
 * dépende d'une image distante. Le vacancier lit ça sur son téléphone, souvent
 * dehors, parfois dans une langue qui n'est pas la sienne — les phrases sont
 * courtes et les montants en gros.
 */

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

export interface RenderedEmail {
  subject: string
  html: string
  text: string
}

export interface CautionEmailInput {
  /** Prénom ou nom d'affichage, pour l'accroche ; peut manquer. */
  displayName: string | null
  /** Libellé de l'article emprunté — « Ballon de football ». */
  itemLabel: string
  /** Nom de la borne / du site. */
  siteName: string
  cautionCents: number
  /** Échéance du débit. */
  chargeDueAt: Date
  /** Lien vers l'écran « rendre » de l'app. */
  returnUrl: string
}

const euros = (cents: number) =>
  new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(cents / 100)

const quand = (d: Date) =>
  new Intl.DateTimeFormat('fr-FR', {
    weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit',
    timeZone: 'Europe/Paris',
  }).format(d)

function gabarit(titre: string, paragraphes: string[], bouton?: { label: string; url: string }): string {
  const corps = paragraphes
    .map((p) => `<p style="margin:0 0 14px;font-size:16px;line-height:1.5;color:#0f1a16;">${p}</p>`)
    .join('\n')
  const cta = bouton
    ? `<p style="margin:22px 0 0;"><a href="${escapeHtml(bouton.url)}" style="display:inline-block;padding:14px 22px;border-radius:12px;background:#1D9E75;color:#ffffff;font-weight:700;text-decoration:none;">${escapeHtml(bouton.label)}</a></p>`
    : ''
  return `<!doctype html>
<html lang="fr">
  <head><meta charset="utf-8"><title>${escapeHtml(titre)}</title></head>
  <body style="margin:0;padding:24px;background:#f6f8f7;font-family:-apple-system,Segoe UI,Roboto,sans-serif;">
    <div style="max-width:520px;margin:0 auto;background:#ffffff;border-radius:16px;padding:28px;">
      <p style="margin:0 0 18px;font-size:12px;letter-spacing:0.12em;text-transform:uppercase;color:#5b6b64;">SportLocker</p>
      <h1 style="margin:0 0 18px;font-size:22px;line-height:1.3;color:#0f1a16;">${escapeHtml(titre)}</h1>
      ${corps}
      ${cta}
      <p style="margin:26px 0 0;font-size:13px;color:#5b6b64;">— L’équipe SportLocker</p>
    </div>
  </body>
</html>`
}

const bonjour = (name: string | null) => (name ? `Bonjour ${escapeHtml(name)},` : 'Bonjour,')
const bonjourTexte = (name: string | null) => (name ? `Bonjour ${name},` : 'Bonjour,')

/** Rappel : l'article est encore dehors, le débit approche. */
export function renderCautionRappelEmail(
  input: CautionEmailInput & { dernier: boolean },
): RenderedEmail {
  const montant = euros(input.cautionCents)
  const echeance = quand(input.chargeDueAt)
  const subject = input.dernier
    ? `Dernier rappel : ${input.itemLabel} à rendre avant ${echeance}`
    : `Pensez à rendre ${input.itemLabel} à ${input.siteName}`

  const phrases = [
    `${input.itemLabel} emprunté à ${input.siteName} n'est pas encore revenu.`,
    input.dernier
      ? `Sans retour avant ${echeance}, la caution de ${montant} sera débitée sur votre carte enregistrée.`
      : `Si l'article n'est pas rendu avant ${echeance}, la caution de ${montant} sera débitée sur votre carte enregistrée.`,
    'Pour le rendre, ouvrez l’application : un casier s’ouvre, vous y déposez l’article, c’est fini.',
  ]

  const text = [
    bonjourTexte(input.displayName), '', ...phrases, '', `Rendre l'article : ${input.returnUrl}`, '',
    '— L’équipe SportLocker',
  ].join('\n')

  const html = gabarit(subject, [bonjour(input.displayName), ...phrases.map(escapeHtml)], {
    label: 'Rendre l’article',
    url: input.returnUrl,
  })
  return { subject, html, text }
}

/** Débit effectué : la caution a été prélevée. */
export function renderCautionDebiteeEmail(input: CautionEmailInput): RenderedEmail {
  const montant = euros(input.cautionCents)
  const subject = `Caution de ${montant} débitée — ${input.itemLabel} non rendu`
  const phrases = [
    `${input.itemLabel} emprunté à ${input.siteName} n'a pas été rendu avant ${quand(input.chargeDueAt)}.`,
    `Comme annoncé avant l'emprunt, la caution de ${montant} a été débitée sur votre carte enregistrée.`,
    "Si vous pensez qu'il s'agit d'une erreur, ou si l'article a été rendu depuis, répondez à cet e-mail : l'établissement peut décider d'un remboursement.",
  ]
  const text = [bonjourTexte(input.displayName), '', ...phrases, '', '— L’équipe SportLocker'].join('\n')
  const html = gabarit(subject, [bonjour(input.displayName), ...phrases.map(escapeHtml)])
  return { subject, html, text }
}

/** Débit refusé : la banque n'a pas suivi, l'établissement reprend la main. */
export function renderCautionRefuseeEmail(input: CautionEmailInput): RenderedEmail {
  const montant = euros(input.cautionCents)
  const subject = `${input.itemLabel} non rendu — le débit de la caution a été refusé`
  const phrases = [
    `${input.itemLabel} emprunté à ${input.siteName} n'a pas été rendu, et le débit de la caution de ${montant} a été refusé par votre banque.`,
    "Merci de rapporter l'article, ou de répondre à cet e-mail pour régulariser : l'établissement vous contactera sinon.",
  ]
  const text = [bonjourTexte(input.displayName), '', ...phrases, '', `Rendre l'article : ${input.returnUrl}`, '', '— L’équipe SportLocker'].join('\n')
  const html = gabarit(subject, [bonjour(input.displayName), ...phrases.map(escapeHtml)], {
    label: 'Rendre l’article',
    url: input.returnUrl,
  })
  return { subject, html, text }
}
