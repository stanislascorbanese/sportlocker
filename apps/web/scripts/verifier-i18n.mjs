// Vérifie que la version anglaise des faits produit suit le français : même
// structure (clés, longueurs de listes) et mêmes nombres, chaîne par chaîne.
// Un prix ou un délai qui diverge entre les deux langues est un défaut grave :
// ce script échoue alors, et fait échouer `pnpm typecheck`.
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const lire = (nom) => JSON.parse(readFileSync(fileURLToPath(new URL(`../src/data/${nom}`, import.meta.url)), 'utf8'))
const fr = lire('produit.json')
const en = lire('produit.en.json')

const nombres = (texte) =>
  String(texte)
    // « 4 500 » (français) et « 4,500 » (anglais) sont le même nombre.
    .replace(/(\d)[\s  ,](?=\d{3}(?!\d))/g, '$1')
    .match(/\d+/g)
    ?.sort()
    .join(',') ?? ''

const erreurs = []

function comparer(a, b, chemin) {
  if (typeof a !== typeof b || Array.isArray(a) !== Array.isArray(b)) {
    erreurs.push(`${chemin} : type différent`)
    return
  }
  if (Array.isArray(a)) {
    if (a.length !== b.length) erreurs.push(`${chemin} : ${a.length} éléments en français, ${b.length} en anglais`)
    for (let i = 0; i < Math.min(a.length, b.length); i++) comparer(a[i], b[i], `${chemin}[${i}]`)
    return
  }
  if (a && typeof a === 'object') {
    const ka = Object.keys(a).sort().join(',')
    const kb = Object.keys(b).sort().join(',')
    if (ka !== kb) erreurs.push(`${chemin} : clés différentes (fr : ${ka} ; en : ${kb})`)
    for (const k of Object.keys(a)) if (k in b && !k.startsWith('_')) comparer(a[k], b[k], `${chemin}.${k}`)
    return
  }
  if (typeof a === 'string') {
    if (nombres(a) !== nombres(b)) erreurs.push(`${chemin} : nombres différents — « ${a} » / « ${b} »`)
    if (chemin.endsWith('.slug') && a !== b) erreurs.push(`${chemin} : le slug doit rester identique`)
  } else if (a !== b) {
    erreurs.push(`${chemin} : « ${a} » / « ${b} »`)
  }
}

comparer(fr, en, 'produit')

if (erreurs.length > 0) {
  console.error('i18n : la version anglaise de produit.json ne suit pas le français.')
  for (const e of erreurs) console.error(`  - ${e}`)
  process.exit(1)
}
console.log('i18n : produit.en.json suit produit.json (structure et nombres).')
