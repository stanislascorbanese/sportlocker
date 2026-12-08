/** Textes de la page installation et assistance. Le français est la source. */
import type { Lang } from './index'

const fr = {
  titre: 'Installation, SAV et garanties',
  description:
    'De la visite de site au bilan de saison : intervention sous 48 h en saison, garantie 2 ans, pièces en stock, dossier d’exploitation à l’installation.',
  ariane: 'Installation & SAV',
  hero: {
    tag: 'Installation & SAV',
    title: 'Installation et SAV.',
    highlight: 'Ce qui se passe quand ça casse.',
    desc: 'C’est la vraie question quand on achète à quelqu’un qu’on ne connaît pas encore. Voici les délais, les garanties, et ce qu’on vous remet le jour de l’installation.',
    primary: 'Demander une visite',
    secondary: 'Voir les tarifs',
  },
  etapes: {
    eyebrow: 'De la visite à la saison',
    h2: 'Six étapes, chacune avec son délai',
    liste: [
      { n: '01', titre: 'Visite de site', delai: '30 minutes', detail: 'On regarde ensemble où poser la borne, où est la prise 230 V, et à quelle distance de vos terrains. C’est aussi là qu’on vous dit si ça n’a pas de sens chez vous.' },
      { n: '02', titre: 'Devis', delai: 'sous 48 h', detail: 'Un prix ferme, une date d’installation, et la liste de ce qui est inclus. Pas d’option cachée à négocier ensuite.' },
      { n: '03', titre: 'Fabrication', delai: '4 à 6 semaines', detail: 'La borne est assemblée et garnie avec les douze articles choisis avec vous. Vous recevez les photos avant la livraison.' },
      { n: '04', titre: 'Installation et mise en service', delai: 'une demi-journée', detail: 'Pose, raccordement, test des huit casiers un par un, pose du QR code, de la consigne d’usage et de l’affichage réglementaire. Vous repartez avec le dossier d’exploitation.' },
      { n: '05', titre: 'Formation de l’accueil', delai: '10 minutes', detail: 'Votre équipe n’a qu’un écran à connaître : quels casiers sont vides, quoi remettre dedans. On la refait gratuitement à chaque changement de saisonnier.' },
      { n: '06', titre: 'Bilan de saison', delai: 'en octobre', detail: 'Ce qui a été emprunté, quand, et ce qui n’est pas revenu. De quoi décider si vous continuez, et avec quel matériel.' },
    ],
  },
  engagements: { eyebrow: 'Nos engagements', h2: 'Chiffrés, donc opposables' },
  charge: {
    eyebrow: 'Le partage',
    h2: 'Ce qui reste à votre charge',
    sub: 'Écrit ici pour éviter le litige, pas pour l’éviter. Ce qui est compris, à l’inverse, est détaillé dans les [trois formules](tarifs), et les prérequis du site sur la [fiche technique](borne).',
  },
  pms: { eyebrow: 'Compatibilité' },
  faq: {
    eyebrow: 'Questions',
    h2: 'Les questions qui fâchent',
    items: [
      { q: 'Qui intervient si la borne tombe en panne en plein mois d’août ?', a: 'Nous, sous 48 h sur la Vendée, la Loire-Atlantique et la Charente-Maritime. Une bonne partie des incidents se règle à distance — la borne nous alerte souvent avant que vous ne l’ayez vue. Si un casier reste bloqué, la procédure d’ouverture manuelle est dans le dossier d’exploitation remis à l’installation : vous n’attendez jamais pour récupérer votre matériel.' },
      { q: 'Et si personne ne peut venir ?', a: 'En location et en saison pilote, une borne immobilisée plus de cinq jours en saison est remplacée ou le mois n’est pas facturé. C’est écrit dans le contrat, pas seulement sur cette page.' },
      { q: 'Que se passe-t-il si un vacancier se blesse en jouant ?', a: 'Le matériel est mis à disposition par votre établissement, comme le reste de vos équipements de loisirs, et relève de votre responsabilité d’exploitant — la même que pour votre piscine ou votre terrain multisports, au sens du Code du sport. De notre côté, nous portons une responsabilité civile professionnelle et produit dont l’attestation vous est remise à l’installation et renouvelée chaque année.' },
      { q: 'Y a-t-il une déclaration à faire, ou un affichage obligatoire ?', a: 'Aucune déclaration : celle des établissements d’activités physiques et sportives a été supprimée en 2014. Votre établissement, qui met le matériel à disposition, a en revanche les obligations qu’il connaît déjà pour sa piscine : une assurance qui couvre les pratiquants, une trousse de secours et un moyen d’alerte, un affichage (attestation d’assurance, tableau des secours, information sur les dispositifs de signalement) et la déclaration au préfet de tout accident grave. La borne arrive avec le kit d’affichage prêt à poser et la fiche de procédure ; il ne vous reste qu’à y glisser votre attestation.' },
      { q: 'Faut-il un contrôle réglementaire, comme pour une aire de jeux ?', a: 'Une borne de prêt n’est pas une aire collective de jeux au sens du décret de 1996 : elle ne comporte aucun équipement sur lequel on grimpe. Elle porte en revanche un marquage CE et un registre de maintenance, tous deux fournis. Si votre organisme de classement vous demande une pièce particulière, dites-le nous, on la produit.' },
      { q: 'Les pièces détachées sont-elles disponibles ?', a: 'Serrures, capteurs de porte et cartes électroniques sont tenus en stock. Une serrure se remplace en dix minutes sans démonter la borne, et nous pouvons vous en laisser une d’avance sur site si vous êtes loin.' },
      { q: 'Que devient la borne en fin de contrat ?', a: 'En location et en saison pilote, nous la déposons à la fermeture, sans frais. En achat, elle reste chez vous et continue de fonctionner même sans abonnement — vous perdez la maintenance à distance et les mises à jour, pas le prêt.' },
    ],
  },
  cta: {
    title: 'On commence par une visite.',
    sub: 'Trente minutes chez vous, et vous saurez où la borne irait, ce qu’il faut prévoir, et combien ça coûte.',
    primary: 'Demander une visite',
    secondary: 'Fiche technique',
    fine: 'Devis sous 48 h ouvrées · Intervention sous 48 h en saison',
  },
}

const en: typeof fr = {
  titre: 'Installation, support and warranties',
  description:
    'From the site visit to the end-of-season review: response within 48 h in season, 2-year warranty, parts in stock, operating file handed over at installation.',
  ariane: 'Installation & support',
  hero: {
    tag: 'Installation & support',
    title: 'Installation and support.',
    highlight: 'What happens when it breaks.',
    desc: 'That is the real question when you buy from someone you do not know yet. Here are the lead times, the warranties, and what we hand over on installation day.',
    primary: 'Request a visit',
    secondary: 'See pricing',
  },
  etapes: {
    eyebrow: 'From the visit to the season',
    h2: 'Six steps, each with its lead time',
    liste: [
      { n: '01', titre: 'Site visit', delai: '30 minutes', detail: 'Together we look at where to put the kiosk, where the 230 V socket is, and how far it is from your courts. This is also where we tell you if it makes no sense for your site.' },
      { n: '02', titre: 'Quote', delai: 'within 48 h', detail: 'A firm price, an installation date, and the list of what is included. No hidden option to negotiate afterwards.' },
      { n: '03', titre: 'Manufacturing', delai: '4 to 6 weeks', detail: 'The kiosk is assembled and stocked with the twelve items chosen with you. You receive photos before delivery.' },
      { n: '04', titre: 'Installation and commissioning', delai: 'half a day', detail: 'Positioning, connection, testing the eight lockers one by one, fitting the QR code, the usage instructions and the compulsory signage. You leave with the operating file.' },
      { n: '05', titre: 'Reception team training', delai: '10 minutes', detail: 'Your team only has one screen to learn: which lockers are empty and what to put back in them. We repeat it free of charge whenever a seasonal worker changes.' },
      { n: '06', titre: 'End-of-season review', delai: 'in October', detail: 'What was borrowed, when, and what was not returned. Enough to decide whether you continue, and with which equipment.' },
    ],
  },
  engagements: { eyebrow: 'Our commitments', h2: 'In numbers, so you can hold us to them' },
  charge: {
    eyebrow: 'Who pays for what',
    h2: 'What remains your responsibility',
    sub: 'Written down here to avoid any dispute. What is included, on the other hand, is detailed in the [three plans](tarifs), and the site requirements on the [technical sheet](borne).',
  },
  pms: { eyebrow: 'Compatibility' },
  faq: {
    eyebrow: 'Questions',
    h2: 'The awkward questions',
    items: [
      { q: 'Who steps in if the kiosk breaks down in the middle of August?', a: 'We do, within 48 h across Vendée, Loire-Atlantique and Charente-Maritime. Many incidents are fixed remotely — the kiosk often alerts us before you have noticed. If a locker stays stuck, the manual opening procedure is in the operating file handed over at installation: you never have to wait to get your equipment back.' },
      { q: 'And if nobody can come?', a: 'With rental and the pilot season, a kiosk out of action for more than five days in season is replaced, or the month is not invoiced. It is in the contract, not just on this page.' },
      { q: 'What happens if a guest is injured while playing?', a: 'The equipment is made available by your establishment, like the rest of your leisure facilities, and falls under your responsibility as operator — the same as for your swimming pool or multisport court, within the meaning of the French Sports Code. For our part, we hold professional and product liability insurance; the certificate is given to you at installation and renewed every year.' },
      { q: 'Is there a declaration to make, or compulsory signage?', a: 'No declaration: the one for physical and sports activity establishments was abolished in 2014. Your establishment, which makes the equipment available, does however have the obligations it already knows for its swimming pool: insurance covering participants, a first-aid kit and a means of raising the alarm, signage (insurance certificate, emergency chart, information on reporting channels) and notifying the prefect of any serious accident. The kiosk arrives with a ready-to-fit signage kit and a procedure sheet; all that is left is for you to slip in your certificate.' },
      { q: 'Is a regulatory inspection needed, as for a playground?', a: 'A lending kiosk is not a collective play area within the meaning of the 1996 decree: it has no equipment to climb on. It does carry a CE marking and a maintenance log, both supplied. If your rating body asks for a particular document, tell us and we will produce it.' },
      { q: 'Are spare parts available?', a: 'Locks, door sensors and electronic boards are kept in stock. A lock is replaced in ten minutes without taking the kiosk apart, and we can leave a spare on site if you are far away.' },
      { q: 'What happens to the kiosk at the end of the contract?', a: 'With rental and the pilot season, we collect it at closing, free of charge. With purchase, it stays with you and keeps working even without the subscription — you lose remote maintenance and updates, not lending.' },
    ],
  },
  cta: {
    title: 'We start with a visit.',
    sub: 'Thirty minutes at your site, and you will know where the kiosk would go, what to plan for, and what it costs.',
    primary: 'Request a visit',
    secondary: 'Technical sheet',
    fine: 'Quote within 48 working hours · Response within 48 h in season',
  },
}

export const installation: Record<Lang, typeof fr> = { fr, en }
