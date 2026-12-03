/**
 * Le fil du matériel : un objet de sport, en 3D, qui suit la page.
 *
 * Il est posé sur un « sol » en bas de l'écran. Quand on fait défiler, il
 * roule et il rebondit ; quand on change de section, un autre objet tombe d'en
 * haut et rebondit à son tour. Chaque section de l'accueil porte un attribut
 * `data-sport` (football, basket, raquette, volant, boule, tennis) et
 * `data-cote` (g, d, c) : c'est tout ce que ce script lit de la page.
 *
 * Réalisme : aucun modèle téléchargé, tout est calculé.
 *   - football : le vrai dessin d'un icosaèdre tronqué (12 pentagones noirs,
 *     20 hexagones blancs), calculé pixel par pixel, avec des coutures creusées ;
 *   - basket : cuir granuleux, sillons noirs en relief inversé ;
 *   - tennis : feutre (bruit fin + reflet de fibres), couture blanche en relief ;
 *   - boule : acier poli, reflets de l'environnement, stries de fabrication ;
 *   - raquette : picots de caoutchouc, bois veiné ;
 *   - volant : dix-huit plumes qui se recouvrent, jupe ligaturée, tête en liège.
 * Les matériaux sont physiques (reflets, vernis, duvet) et éclairés par un
 * environnement de studio. Les textures font 2048 × 1024.
 *
 * Netteté et fluidité : le canevas n'est pas plein écran mais une bande étroite
 * qui suit l'objet. Cela permet de le dessiner à haute densité de pixels (jusqu'à
 * × 3 sur écran Retina) sans coût disproportionné. La boucle suit la cadence de
 * l'écran (120 images/s sur un écran 120 Hz si le téléphone suit) et s'arrête
 * quand rien ne bouge. Elle ne démarre pas si l'utilisateur demande moins de
 * mouvement.
 */
import type * as THREE_NS from 'three'

type Sport = 'football' | 'basket' | 'raquette' | 'volant' | 'boule' | 'tennis'
type Cote = 'g' | 'd' | 'c'

interface Etape {
  el: HTMLElement
  sport: Sport
  cote: Cote
}

const GRAVITE = 2600 // px/s²
const REBOND = 0.5

export async function demarrerFilSport(): Promise<void> {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const etapes: Etape[] = Array.from(document.querySelectorAll<HTMLElement>('[data-sport]')).map(
    (el) => ({
      el,
      sport: el.dataset.sport as Sport,
      cote: (el.dataset.cote as Cote) ?? 'd',
    }),
  )
  if (etapes.length === 0) return

  // La police du titre sert aussi à « imprimer » le nom sur les ballons.
  try {
    await document.fonts.load('800 64px "Big Shoulders Display"')
  } catch {
    /* repli : Arial Narrow */
  }
  let THREE: typeof THREE_NS
  let RoomEnvironment: typeof import('three/examples/jsm/environments/RoomEnvironment.js').RoomEnvironment
  try {
    THREE = await import('three')
    ;({ RoomEnvironment } = await import('three/examples/jsm/environments/RoomEnvironment.js'))
  } catch {
    return
  }

  const canevas = document.createElement('canvas')
  canevas.className = 's-fil'
  canevas.setAttribute('aria-hidden', 'true')
  document.body.prepend(canevas)

  let renderer: THREE_NS.WebGLRenderer
  try {
    renderer = new THREE.WebGLRenderer({ canvas: canevas, alpha: true, antialias: true, powerPreference: 'high-performance' })
  } catch {
    canevas.remove()
    return
  }
  renderer.setClearColor(0x000000, 0)
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.1
  renderer.outputColorSpace = THREE.SRGBColorSpace
  const anisotropie = renderer.capabilities.getMaxAnisotropy()

  const scene = new THREE.Scene()
  const pmrem = new THREE.PMREMGenerator(renderer)
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.03).texture
  scene.environmentIntensity = 0.42

  const camera = new THREE.OrthographicCamera(0, 1, 1, 0, -2000, 2000)
  camera.position.z = 1000

  scene.add(new THREE.HemisphereLight(0xdfe9ff, 0x0b1220, 0.22))
  const cle = new THREE.DirectionalLight(0xfff1de, 4.2)
  cle.position.set(-620, 640, 460)
  scene.add(cle)
  const remplissage = new THREE.DirectionalLight(0x9db8ff, 0.5)
  remplissage.position.set(500, -120, 500)
  scene.add(remplissage)
  const contre = new THREE.DirectionalLight(0xd6f23a, 1.7)
  contre.position.set(430, 200, -340)
  scene.add(contre)

  // ── Outils de texture ───────────────────────────────────────────────────
  const L = innerWidth < 720 ? 1536 : 2048
  const H = L / 2
  const toile = (l: number, h: number) => {
    const cv = document.createElement('canvas')
    cv.width = l
    cv.height = h
    return { cv, c: cv.getContext('2d')! }
  }
  const tex = (cv: HTMLCanvasElement, couleur: boolean, repeter = false) => {
    const t = new THREE.CanvasTexture(cv)
    t.anisotropy = anisotropie
    t.generateMipmaps = true
    t.minFilter = THREE.LinearMipmapLinearFilter
    if (couleur) t.colorSpace = THREE.SRGBColorSpace
    if (repeter) t.wrapS = t.wrapT = THREE.RepeatWrapping
    return t
  }
  // Une graine fixe : le même ballon à chaque visite.
  let graine = 1337
  const alea = () => {
    graine = (graine * 1664525 + 1013904223) >>> 0
    return graine / 4294967296
  }
  const grains = (c: CanvasRenderingContext2D, l: number, h: number, n: number, rMin: number, rMax: number, clair: string, sombre: string) => {
    for (let i = 0; i < n; i++) {
      const x = alea() * l
      const y = alea() * h
      const r = rMin + alea() * (rMax - rMin)
      const g = c.createRadialGradient(x, y, 0, x, y, r)
      g.addColorStop(0, clair)
      g.addColorStop(1, sombre)
      c.fillStyle = g
      c.beginPath()
      c.arc(x, y, r, 0, Math.PI * 2)
      c.fill()
    }
  }
  // Carte de relief → carte de normales : l'éclairage « creuse » vraiment la surface.
  const normales = (src: HTMLCanvasElement, force: number) => {
    const l = src.width
    const h = src.height
    const sd = src.getContext('2d')!.getImageData(0, 0, l, h).data
    const sortie = toile(l, h)
    const od = sortie.c.createImageData(l, h)
    const ht = (x: number, y: number) => sd[(Math.min(h - 1, Math.max(0, y)) * l + ((x + l) % l)) * 4] / 255
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < l; x++) {
        const dx = (ht(x + 1, y) - ht(x - 1, y)) * force
        const dy = (ht(x, y + 1) - ht(x, y - 1)) * force
        const n = Math.hypot(dx, dy, 1)
        const i = (y * l + x) * 4
        od.data[i] = (-dx / n * 0.5 + 0.5) * 255
        od.data[i + 1] = (dy / n * 0.5 + 0.5) * 255
        od.data[i + 2] = (1 / n * 0.5 + 0.5) * 255
        od.data[i + 3] = 255
      }
    }
    sortie.c.putImageData(od, 0, 0)
    return tex(sortie.cv, false)
  }
  // Imprime « SportLocker » à la place d'une marque : texte posé à (lon, lat) en degrés.
  const imprimer = (c: CanvasRenderingContext2D, lignes: string[], lon: number, lat: number, taille: number, rot: number, encre: string, contour?: string) => {
    c.save()
    c.translate(((lon + 180) / 360) * L, ((90 - lat) / 180) * H)
    c.rotate(rot)
    c.font = `800 ${taille}px "Big Shoulders Display", "Arial Narrow", sans-serif`
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.lineJoin = 'round'
    lignes.forEach((t, i) => {
      const y = (i - (lignes.length - 1) / 2) * taille * 0.95
      if (contour) {
        c.strokeStyle = contour
        c.lineWidth = Math.max(2, taille * 0.05)
        c.strokeText(t, 0, y)
      }
      c.fillStyle = encre
      c.fillText(t, 0, y)
    })
    c.restore()
  }
  const lonX = (lon: number, l = L) => ((lon + 180) / 360) * l
  const latY = (lat: number, h = H) => ((90 - lat) / 180) * h

  const prets: (() => void)[] = []
  let reveil: () => void = () => {}

  // ── Football : icosaèdre tronqué, calculé pixel par pixel ───────────────
  const construireFootball = (mat: THREE_NS.MeshPhysicalMaterial) => {
    const phi = (1 + Math.sqrt(5)) / 2
    const norm = (v: number[]) => {
      const n = Math.hypot(v[0], v[1], v[2])
      return [v[0] / n, v[1] / n, v[2] / n]
    }
    const pentagones: number[][] = []
    for (const a of [-1, 1]) for (const b of [-1, 1]) {
      pentagones.push(norm([0, a, b * phi]), norm([a, b * phi, 0]), norm([b * phi, 0, a]))
    }
    const hexagones: number[][] = []
    for (const a of [-1, 1]) for (const b of [-1, 1]) {
      hexagones.push(norm([0, a / phi, b * phi]), norm([a / phi, b * phi, 0]), norm([b * phi, 0, a / phi]))
      for (const c of [-1, 1]) hexagones.push(norm([a, b, c]))
    }
    const pts = [...pentagones, ...hexagones]
    // Distance du plan de chaque face au centre (arête = 1) : pentagone 2,3274, hexagone 2,2673.
    const echelle = pts.map((_, i) => (i < 12 ? 1 : 2.2673 / 2.3274))
    const px = new Float32Array(pts.map((p) => p[0]))
    const py = new Float32Array(pts.map((p) => p[1]))
    const pz = new Float32Array(pts.map((p) => p[2]))

    const couleur = toile(L, H)
    const relief = toile(L, H)
    const cd = couleur.c.createImageData(L, H)
    const rd = relief.c.createImageData(L, H)
    const cosLon = new Float32Array(L)
    const sinLon = new Float32Array(L)
    for (let x = 0; x < L; x++) {
      const lon = (x / L) * Math.PI * 2 - Math.PI
      cosLon[x] = Math.cos(lon)
      sinLon[x] = Math.sin(lon)
    }
    let s = 99
    const bruit = () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff)
    for (let y = 0; y < H; y++) {
      const lat = Math.PI / 2 - (y / H) * Math.PI
      const cl = Math.cos(lat)
      const sl = Math.sin(lat)
      for (let x = 0; x < L; x++) {
        const nx = cl * cosLon[x]
        const ny = sl
        const nz = cl * sinLon[x]
        let meilleur = -9
        let second = -9
        let idx = 0
        for (let k = 0; k < 32; k++) {
          const d = (nx * px[k] + ny * py[k] + nz * pz[k]) / echelle[k]
          if (d > meilleur) {
            second = meilleur
            meilleur = d
            idx = k
          } else if (d > second) second = d
        }
        const ecart = meilleur - second
        // Couture : une gorge étroite et nette entre deux panneaux.
        let g = Math.max(0, 1 - ecart / 0.014)
        g = g * g * (3 - 2 * g)
        const halo = Math.max(0, 1 - ecart / 0.06)
        const dome = Math.min(1, ecart / 0.14)
        const grain = (bruit() - 0.5) * 7
        const i4 = (y * L + x) * 4
        const noir = idx < 12
        const base = noir ? 24 : 247
        const teinte = noir ? base + g * 34 : base * (1 - 0.05 * halo) * (1 - 0.62 * g)
        cd.data[i4] = teinte + grain
        cd.data[i4 + 1] = teinte + grain
        cd.data[i4 + 2] = teinte + grain * 0.9 + (noir ? 3 : 0)
        cd.data[i4 + 3] = 255
        const h = 165 - g * 120 + dome * 22 + grain * 1.6
        rd.data[i4] = rd.data[i4 + 1] = rd.data[i4 + 2] = h
        rd.data[i4 + 3] = 255
      }
    }
    couleur.c.putImageData(cd, 0, 0)
    relief.c.putImageData(rd, 0, 0)
    // Le nom, à la place de la marque, sur deux hexagones blancs de l'équateur.
    for (const lon of [20.9, -159.1]) imprimer(couleur.c, ['Sport', 'Locker'], lon, 0, 46, 0, '#16181c')
    mat.map = tex(couleur.cv, true)
    mat.normalMap = normales(relief.cv, 20)
    mat.normalScale.set(1.4, 1.4)
    mat.displacementMap = tex(relief.cv, false)
    mat.displacementScale = 0.07
    mat.displacementBias = -0.65 * 0.07
    mat.needsUpdate = true
    reveil()
  }

  // ── Basket : cuir granuleux, sillons profonds ───────────────────────────
  const construireBasket = (mat: THREE_NS.MeshStandardMaterial) => {
    const couleur = toile(L, H)
    const relief = toile(L, H)
    const cc = couleur.c
    const rc = relief.c
    const fond = cc.createLinearGradient(0, 0, 0, H)
    fond.addColorStop(0, '#b9561a')
    fond.addColorStop(0.5, '#cc671f')
    fond.addColorStop(1, '#b9561a')
    cc.fillStyle = fond
    cc.fillRect(0, 0, L, H)
    rc.fillStyle = 'rgb(150,150,150)'
    rc.fillRect(0, 0, L, H)
    // Granulation : des milliers de petits dômes.
    grains(cc, L, H, L * 22, 2.4, 3.8, 'rgba(232,135,68,0.4)', 'rgba(100,35,5,0.3)')
    grains(rc, L, H, L * 22, 2.4, 3.8, 'rgba(255,255,255,0.9)', 'rgba(70,70,70,0.8)')
    // Les sillons sont calculés sur la sphère elle-même (pas dessinés à plat) :
    // ils ont la même largeur partout, quel que soit l'angle de vue.
    // Dessin d'un ballon officiel, vérifié sous plusieurs angles : deux grands cercles
    // perpendiculaires (la croix) + une courbe en S du type couture de balle de tennis
    // qui contourne la croix. Jamais plus de quatre lignes en un même point.
    const dep = toile(L, H)
    const cdn = cc.getImageData(0, 0, L, H)
    const rdn = rc.getImageData(0, 0, L, H)
    const ddn = dep.c.createImageData(L, H)
    const W = 0.02
    const pas = (a: number, b: number, x: number) => {
      const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
      return t * t * (3 - 2 * t)
    }
    // Échantillons de la courbe (axe polaire = y), rangés dans une grille 3D.
    const A = 0.55
    const NB = 2600
    const cp = new Float32Array(NB * 3)
    for (let i = 0; i < NB; i++) {
      const T = (i / NB) * Math.PI * 4
      const th = Math.PI / 2 - (Math.PI / 2 - A) * Math.cos(T)
      const ph = T / 2 + A * Math.sin(2 * T)
      cp[i * 3] = Math.sin(th) * Math.cos(ph)
      cp[i * 3 + 1] = Math.cos(th)
      cp[i * 3 + 2] = Math.sin(th) * Math.sin(ph)
    }
    const CEL = 0.05
    const GN = Math.ceil(2 / CEL) + 3
    const cellule = (v: number) => Math.floor((v + 1) / CEL) + 1
    const debut = new Int32Array(GN * GN * GN + 1)
    const idxCel = (ix: number, iy: number, iz: number) => (ix * GN + iy) * GN + iz
    for (let i = 0; i < NB; i++) debut[idxCel(cellule(cp[i * 3]), cellule(cp[i * 3 + 1]), cellule(cp[i * 3 + 2])) + 1]++
    for (let i = 0; i < debut.length - 1; i++) debut[i + 1] += debut[i]
    const rempli = new Int32Array(GN * GN * GN)
    const liste = new Int32Array(NB)
    for (let i = 0; i < NB; i++) {
      const c = idxCel(cellule(cp[i * 3]), cellule(cp[i * 3 + 1]), cellule(cp[i * 3 + 2]))
      liste[debut[c] + rempli[c]++] = i
    }
    const distCourbe = (px: number, py: number, pz: number) => {
      const cx = cellule(px)
      const cy = cellule(py)
      const cz = cellule(pz)
      let m = 9
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) {
        const k = idxCel(cx + a, cy + b, cz + c)
        for (let j = debut[k]; j < debut[k + 1]; j++) {
          const q = liste[j] * 3
          const dx = cp[q] - px
          const dy = cp[q + 1] - py
          const dz = cp[q + 2] - pz
          const d2 = dx * dx + dy * dy + dz * dz
          if (d2 < m) m = d2
        }
      }
      return Math.sqrt(m)
    }
    for (let y = 0; y < H; y++) {
      const lat = Math.PI / 2 - ((y + 0.5) / H) * Math.PI
      const cl = Math.cos(lat)
      const sl = Math.sin(lat)
      for (let x = 0; x < L; x++) {
        const lon = ((x + 0.5) / L) * Math.PI * 2 - Math.PI
        const nx = cl * Math.cos(lon)
        const nz = cl * Math.sin(lon)
        const dCroix = Math.min(Math.abs(Math.asin(nz)), Math.abs(Math.asin(nx)))
        const d = Math.min(dCroix, distCourbe(nx, sl, nz))
        const g = 1 - pas(W * 0.5, W, d)
        const ao = 1 - pas(W, W * 2.4, d)
        const i = (y * L + x) * 4
        const k = 1 - 0.18 * ao
        cdn.data[i] = cdn.data[i] * k * (1 - g) + 20 * g
        cdn.data[i + 1] = cdn.data[i + 1] * k * (1 - g) + 13 * g
        cdn.data[i + 2] = cdn.data[i + 2] * k * (1 - g) + 9 * g
        const hv = rdn.data[i] * (1 - g) + 10 * g - ao * 6
        rdn.data[i] = rdn.data[i + 1] = rdn.data[i + 2] = hv
        const dv = 150 - g * 150
        ddn.data[i] = ddn.data[i + 1] = ddn.data[i + 2] = dv
        ddn.data[i + 3] = 255
      }
    }
    cc.putImageData(cdn, 0, 0)
    rc.putImageData(rdn, 0, 0)
    dep.c.putImageData(ddn, 0, 0)
    // Le nom du produit, à la place de la marque : dans les deux plus grands panneaux, dans le sens des sillons.
    for (const lon of [16, -164]) {
      imprimer(cc, ['SportLocker'], lon, 0, 125, -Math.PI / 2, '#15110e', '#d8d2c4')
      imprimer(rc, ['SportLocker'], lon, 0, 125, -Math.PI / 2, 'rgb(175,175,175)')
    }
    mat.map = tex(couleur.cv, true)
    mat.normalMap = normales(relief.cv, 9)
    mat.normalScale.set(1.3, 1.3)
    mat.displacementMap = tex(dep.cv, false)
    mat.displacementScale = 0.045
    mat.displacementBias = -0.59 * 0.045
    mat.needsUpdate = true
  }

  // ── Tennis : feutre et couture en relief ─────────────────────────────────
  const construireTennis = (mat: THREE_NS.MeshPhysicalMaterial) => {
    const couleur = toile(L, H)
    const relief = toile(L, H)
    const cc = couleur.c
    const rc = relief.c
    cc.fillStyle = '#c3dc22'
    cc.fillRect(0, 0, L, H)
    const dep = toile(L, H)
    dep.c.fillStyle = 'rgb(100,100,100)'
    dep.c.fillRect(0, 0, L, H)
    rc.fillStyle = 'rgb(128,128,128)'
    rc.fillRect(0, 0, L, H)
    // Fibres : des milliers de traits minuscules dans toutes les directions.
    for (let i = 0; i < L * 90; i++) {
      const x = alea() * L
      const y = alea() * H
      const a = alea() * Math.PI
      const l = 2 + alea() * 4
      const claire = alea() > 0.5
      cc.strokeStyle = claire ? 'rgba(232,247,120,0.5)' : 'rgba(120,150,10,0.45)'
      cc.lineWidth = 1
      cc.beginPath()
      cc.moveTo(x, y)
      cc.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l)
      cc.stroke()
      rc.strokeStyle = claire ? 'rgba(255,255,255,0.55)' : 'rgba(0,0,0,0.5)'
      rc.beginPath()
      rc.moveTo(x, y)
      rc.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l)
      rc.stroke()
    }
    // Vraie couture de balle de tennis (P. Bourke) : x = sin(π/2 − (π/2 − A)·cos T)·cos(T/2 + A·sin 2T), etc., A = 0,44.
    const A = 0.44
    const ptsCouture: [number, number][] = []
    const couture = (c: CanvasRenderingContext2D, style: string, largeur: number, flou: number) => {
      c.save()
      c.filter = `blur(${flou}px)`
      c.strokeStyle = style
      c.lineWidth = largeur
      c.lineCap = 'round'
      c.lineJoin = 'round'
      c.beginPath()
      let px0 = 0
      const N = 2400
      for (let i = 0; i <= N; i++) {
        const T = (i / N) * Math.PI * 4
        const th = Math.PI / 2 - (Math.PI / 2 - A) * Math.cos(T)
        const ph = T / 2 + A * Math.sin(2 * T)
        const X = Math.sin(th) * Math.cos(ph)
        const Y = Math.sin(th) * Math.sin(ph)
        const Z = Math.cos(th)
        const px = ((Math.atan2(Y, X) + Math.PI) / (Math.PI * 2)) * L
        const py = ((Math.PI / 2 - Math.asin(Z)) / Math.PI) * H
        if (c === cc) ptsCouture.push([px, py])
        if (i === 0 || Math.abs(px - px0) > L / 2) c.moveTo(px, py)
        else c.lineTo(px, py)
        px0 = px
      }
      c.stroke()
      c.restore()
    }
    couture(cc, '#f4f6e6', 20, 1.4)
    couture(rc, 'rgb(255,255,255)', 24, 3.5)
    couture(dep.c, 'rgb(255,255,255)', 24, 5)
    // Le nom, imprimé en noir au milieu d'un lobe (là où la couture est la plus loin).
    let meilleurX = 0
    let meilleurD = -1
    for (let x = 0; x < L; x += 16) {
      let d = Infinity
      for (const [px, py] of ptsCouture) {
        if (Math.abs(py - H / 2) > 120) continue
        d = Math.min(d, Math.min(Math.abs(px - x), L - Math.abs(px - x)))
      }
      if (d > meilleurD) { meilleurD = d; meilleurX = x }
    }
    for (const x of [meilleurX, (meilleurX + L / 2) % L]) {
      imprimer(cc, ['SportLocker'], (x / L) * 360 - 180, 0, 74, 0, 'rgba(20,24,8,0.82)')
    }
    mat.map = tex(couleur.cv, true)
    mat.normalMap = normales(relief.cv, 7)
    mat.normalScale.set(1.2, 1.2)
    mat.displacementMap = tex(dep.cv, false)
    mat.displacementScale = 0.04
    mat.displacementBias = -0.39 * 0.04
    mat.needsUpdate = true
  }

  // ── Boule : acier, stries de fabrication ─────────────────────────────────
  const construireBoule = (mat: THREE_NS.MeshStandardMaterial) => {
    const rugosite = toile(L, H)
    const relief = toile(L, H)
    rugosite.c.fillStyle = 'rgb(70,70,70)'
    rugosite.c.fillRect(0, 0, L, H)
    relief.c.fillStyle = 'rgb(140,140,140)'
    relief.c.fillRect(0, 0, L, H)
    // Micro-rayures circulaires autour de l'axe.
    for (let i = 0; i < 5200; i++) {
      const y = alea() * H
      const x = alea() * L
      const l = 40 + alea() * 260
      const v = 40 + Math.floor(alea() * 90)
      rugosite.c.strokeStyle = `rgba(${v + 60},${v + 60},${v + 60},0.16)`
      rugosite.c.lineWidth = 1
      rugosite.c.beginPath()
      rugosite.c.moveTo(x, y)
      rugosite.c.lineTo(x + l, y + (alea() - 0.5) * 3)
      rugosite.c.stroke()
    }
    // Deux jeux de stries gravées, comme sur une boule de compétition.
    for (const [lat, n] of [[24, 3], [-24, 3], [8, 1], [-8, 1]] as [number, number][]) {
      for (let k = 0; k < n; k++) {
        const y = latY(lat + k * 3.2)
        relief.c.fillStyle = 'rgba(20,20,20,0.9)'
        relief.c.fillRect(0, y - 3, L, 6)
        rugosite.c.fillStyle = 'rgba(200,200,200,0.9)'
        rugosite.c.fillRect(0, y - 3, L, 6)
      }
    }
    mat.roughnessMap = tex(rugosite.cv, false)
    mat.normalMap = normales(relief.cv, 8)
    mat.needsUpdate = true
  }

  // ── Raquette : picots de caoutchouc, bois veiné ─────────────────────────
  const construireRaquette = () => {
    const picots = toile(1024, 1024)
    const rc = picots.c
    rc.fillStyle = 'rgb(90,90,90)'
    rc.fillRect(0, 0, 1024, 1024)
    const pas = 24
    for (let y = 0, r = 0; y < 1024 + pas; y += pas * 0.866, r++) {
      for (let x = (r % 2) * (pas / 2); x < 1024 + pas; x += pas) {
        const g = rc.createRadialGradient(x, y, 0, x, y, pas * 0.42)
        g.addColorStop(0, 'rgb(255,255,255)')
        g.addColorStop(0.7, 'rgb(190,190,190)')
        g.addColorStop(1, 'rgb(90,90,90)')
        rc.fillStyle = g
        rc.beginPath()
        rc.arc(x, y, pas * 0.42, 0, Math.PI * 2)
        rc.fill()
      }
    }
    const bois = toile(1024, 512)
    const bc = bois.c
    const fond = bc.createLinearGradient(0, 0, 1024, 0)
    fond.addColorStop(0, '#b98650')
    fond.addColorStop(0.5, '#caa06a')
    fond.addColorStop(1, '#b4804a')
    bc.fillStyle = fond
    bc.fillRect(0, 0, 1024, 512)
    for (let i = 0; i < 520; i++) {
      const y = alea() * 512
      bc.strokeStyle = `rgba(${90 + Math.floor(alea() * 40)},${55 + Math.floor(alea() * 25)},25,${0.1 + alea() * 0.22})`
      bc.lineWidth = 0.6 + alea() * 1.6
      bc.beginPath()
      bc.moveTo(0, y)
      for (let x = 0; x <= 1024; x += 64) bc.lineTo(x, y + Math.sin(x * 0.01 + i) * 3 + (alea() - 0.5) * 1.5)
      bc.stroke()
    }
    return { picots: tex(picots.cv, false, true), picotsNorm: normales(picots.cv, 6), bois: tex(bois.cv, true) }
  }

  // ── Volant : plumes ─────────────────────────────────────────────────────
  const construirePlumes = () => {
    const { cv, c } = toile(256, 512)
    const fond = c.createLinearGradient(0, 0, 0, 512)
    fond.addColorStop(0, '#fbfbf7')
    fond.addColorStop(1, '#ecebe2')
    c.fillStyle = fond
    c.fillRect(0, 0, 256, 512)
    // Tige centrale et barbes obliques.
    c.strokeStyle = 'rgba(150,146,130,0.8)'
    c.lineWidth = 3
    c.beginPath()
    c.moveTo(128, 0)
    c.lineTo(128, 512)
    c.stroke()
    for (let y = 0; y < 512; y += 4) {
      c.strokeStyle = `rgba(160,156,140,${0.1 + alea() * 0.18})`
      c.lineWidth = 1
      c.beginPath()
      c.moveTo(128, y)
      c.lineTo(10 + alea() * 12, y - 26 - alea() * 10)
      c.moveTo(128, y)
      c.lineTo(246 - alea() * 12, y - 26 - alea() * 10)
      c.stroke()
    }
    return tex(cv, true)
  }
  const construireCuir = () => {
    const { cv, c } = toile(512, 256)
    c.fillStyle = '#f2efe6'
    c.fillRect(0, 0, 512, 256)
    grains(c, 512, 256, 5200, 1.2, 2.6, 'rgba(255,255,255,0.9)', 'rgba(150,140,120,0.4)')
    c.strokeStyle = 'rgba(120,110,95,0.7)'
    c.lineWidth = 3
    for (let x = 0; x <= 512; x += 64) {
      c.beginPath()
      c.moveTo(x, 0)
      c.lineTo(x, 256)
      c.stroke()
    }
    return tex(cv, true)
  }

  // ── Objets ──────────────────────────────────────────────────────────────
  const detail = innerWidth < 720 ? 1 : 1.4
  const sphere = (rayon: number, mat: THREE_NS.Material, seg = 96) =>
    new THREE.Mesh(new THREE.SphereGeometry(rayon, Math.round(seg * detail), Math.round((seg * 0.75) * detail)), mat)

  const matRaquette = { picots: null as THREE_NS.Texture | null, picotsNorm: null as THREE_NS.Texture | null, bois: null as THREE_NS.Texture | null }
  let plumesTex: THREE_NS.Texture | null = null
  let cuirTex: THREE_NS.Texture | null = null

  const fabriquer = (sport: Sport): THREE_NS.Group => {
    const g = new THREE.Group()
    switch (sport) {
      case 'football': {
        const m = new THREE.MeshPhysicalMaterial({
          color: 0xffffff,
          roughness: 0.38,
          clearcoat: 0.7,
          clearcoatRoughness: 0.28,
          sheen: 0.2,
        })
        g.add(sphere(1, m, 190))
        // Le calcul est lourd : on l'attend après le premier affichage.
        setTimeout(() => construireFootball(m), 30)
        break
      }
      case 'basket': {
        const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.62, metalness: 0 })
        g.add(sphere(1, m, 128))
        construireBasket(m)
        break
      }
      case 'tennis': {
        const m = new THREE.MeshPhysicalMaterial({
          color: 0xffffff,
          roughness: 0.96,
          sheen: 1,
          sheenRoughness: 0.55,
          sheenColor: new THREE.Color(0xeaff7a),
        })
        g.add(sphere(0.78, m, 128))
        construireTennis(m)
        break
      }
      case 'boule': {
        const m = new THREE.MeshStandardMaterial({
          color: 0xc4cbd3,
          metalness: 1,
          roughness: 1,
          envMapIntensity: 1.9,
        })
        g.add(sphere(0.85, m, 128))
        construireBoule(m)
        break
      }
      case 'volant': {
        plumesTex ??= construirePlumes()
        cuirTex ??= construireCuir()
        const NB = 16
        const R0 = 0.37
        const R1 = 1
        const HT = 1.75
        const rayonA = (t: number) => R0 + (R1 - R0) * Math.pow(t, 0.9)
        const matPlume = new THREE.MeshPhysicalMaterial({
          map: plumesTex,
          roughness: 0.5,
          side: THREE.DoubleSide,
          sheen: 0.6,
          sheenRoughness: 0.5,
          sheenColor: new THREE.Color(0xffffff),
        })
        for (let i = 0; i < NB; i++) {
          const th = (i / NB) * Math.PI * 2
          const pos: number[] = []
          const uv: number[] = []
          const idx: number[] = []
          const rangs = 10
          const jitter = 1 + (i % 2 ? 0.02 : -0.02)
          for (let j = 0; j <= rangs; j++) {
            const t = j / rangs
            const r = rayonA(t) * jitter
            const larg = 0.07 + 0.21 * t
            const cx = Math.cos(th) * r
            const cz = Math.sin(th) * r
            const tx = -Math.sin(th)
            const tz = Math.cos(th)
            const y = t * HT
            pos.push(cx - tx * larg, y, cz - tz * larg, cx + tx * larg, y, cz + tz * larg)
            uv.push(0, t, 1, t)
          }
          for (let j = 0; j < rangs; j++) {
            const a = j * 2
            idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2)
          }
          const geo = new THREE.BufferGeometry()
          geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
          geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
          geo.setIndex(idx)
          geo.computeVertexNormals()
          g.add(new THREE.Mesh(geo, matPlume))
        }
        // Deux ligatures de fil, comme sur un vrai volant.
        const fil = new THREE.MeshStandardMaterial({ color: 0xd9d2b8, roughness: 0.8 })
        for (const t of [0.22, 0.78]) {
          const anneau = new THREE.Mesh(new THREE.TorusGeometry(rayonA(t) * 1.01, 0.016, 8, 96), fil)
          anneau.rotation.x = Math.PI / 2
          anneau.position.y = t * HT
          g.add(anneau)
        }
        // Tête : demi-sphère de liège recouverte de cuir, plus sombre que les plumes.
        const tete = sphere(R0 * 1.02, new THREE.MeshPhysicalMaterial({ map: cuirTex, color: 0xd9b27a, roughness: 0.5, clearcoat: 0.35 }), 48)
        tete.scale.y = 0.95
        g.add(tete)
        g.position.y = -0.85
        const parent = new THREE.Group()
        parent.add(g)
        parent.rotation.z = 0.32
        return parent
      }
      case 'raquette': {
        if (!matRaquette.picots) Object.assign(matRaquette, construireRaquette())
        const bois = new THREE.MeshStandardMaterial({ map: matRaquette.bois, roughness: 0.55 })
        const caoutchouc = (couleur: number) => {
          const p = matRaquette.picotsNorm!.clone()
          p.wrapS = p.wrapT = THREE.RepeatWrapping
          p.needsUpdate = true
          p.repeat.set(6, 6)
          return new THREE.MeshPhysicalMaterial({ color: couleur, roughness: 0.5, sheen: couleur === 0x15171b ? 0 : 0.4, sheenRoughness: 0.5, sheenColor: new THREE.Color(0xff9a8a), envMapIntensity: 1.1, normalMap: p, normalScale: new THREE.Vector2(1.2, 1.2) })
        }
        // Raquette de ping-pong : lame ronde en bois, manche évasé (forme « anatomique »),
        // une mousse + un revêtement rouge d'un côté, noir de l'autre.
        const EP = 0.1
        const reglage = { depth: EP, bevelEnabled: true, bevelSize: 0.018, bevelThickness: 0.02, bevelSegments: 3, curveSegments: 64 }
        const forme = new THREE.Shape()
        forme.absarc(0, 0, 1, 0, Math.PI * 2, false)
        const lame = new THREE.Mesh(new THREE.ExtrudeGeometry(forme, reglage), bois)
        lame.geometry.translate(0, 0, -EP / 2)
        const m = new THREE.Shape()
        m.moveTo(-0.17, -0.88)
        m.bezierCurveTo(-0.17, -1.25, -0.27, -1.5, -0.27, -1.9)
        m.quadraticCurveTo(0, -2.08, 0.27, -1.9)
        m.bezierCurveTo(0.27, -1.5, 0.17, -1.25, 0.17, -0.88)
        m.closePath()
        const manche = new THREE.Mesh(new THREE.ExtrudeGeometry(m, { ...reglage, depth: EP + 0.02 }), bois)
        manche.geometry.translate(0, 0, -(EP + 0.02) / 2)
        const mousse = new THREE.MeshStandardMaterial({ color: 0xe8d8a0, roughness: 0.9 })
        const disque = (rayon: number, ep: number, z: number, mat: THREE_NS.Material) => {
          const d = new THREE.Mesh(new THREE.CylinderGeometry(rayon, rayon, ep, 96), mat)
          d.rotation.x = Math.PI / 2
          d.position.z = z
          return d
        }
        const plat = new THREE.Group()
        plat.add(
          lame,
          manche,
          disque(0.93, 0.03, EP / 2 + 0.025, mousse),
          disque(0.93, 0.03, -EP / 2 - 0.025, mousse),
          disque(0.945, 0.03, EP / 2 + 0.055, caoutchouc(0xb3121a)),
          disque(0.945, 0.03, -EP / 2 - 0.055, caoutchouc(0x15171b)),
        )
        plat.position.y = 0.52
        plat.rotation.x = -0.22
        const g2 = new THREE.Group()
        g2.add(plat)
        g2.rotation.z = -0.4
        return g2
      }
    }
    return g
  }

  // ── Scène ───────────────────────────────────────────────────────────────
  const ombreTex = (() => {
    const { cv, c } = toile(256, 256)
    const d = c.createRadialGradient(128, 128, 6, 128, 128, 124)
    d.addColorStop(0, 'rgba(0,0,0,.85)')
    d.addColorStop(0.35, 'rgba(0,0,0,.45)')
    d.addColorStop(1, 'rgba(0,0,0,0)')
    c.fillStyle = d
    c.fillRect(0, 0, 256, 256)
    return tex(cv, false)
  })()
  const ombre = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({ map: ombreTex, transparent: true, depthWrite: false }),
  )
  const contact = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({ map: ombreTex, transparent: true, depthWrite: false }),
  )
  scene.add(ombre, contact)

  interface Actif {
    pivot: THREE_NS.Group
    sport: Sport
    echelle: number // 0 → 1
    sortie: boolean
  }
  const rangement: Actif[] = []
  let courant: Actif | null = null

  let w = 0
  let h = 0
  let mobile = false
  let rayon = 90
  let sol = 100
  let marge = 0
  let bande = 300
  const redimensionner = () => {
    w = innerWidth
    h = innerHeight
    mobile = w < 720
    // Sur grand écran, l'objet vit dans la marge, à côté du contenu (1120 px de large) :
    // il ne passe jamais derrière un texte. Sur téléphone, il n'y a pas de marge.
    marge = Math.max(0, (w - 1120) / 2)
    rayon = mobile ? 38 : Math.max(52, Math.min(100, marge * 0.5))
    sol = h * (mobile ? 0.07 : 0.13)
    // Une bande étroite qui suit l'objet : on peut la dessiner très finement.
    bande = Math.ceil(rayon * 3.8)
    renderer.setPixelRatio(Math.max(2, Math.min(devicePixelRatio, 3)))
    renderer.setSize(bande, h, false)
    canevas.style.width = `${bande}px`
    canevas.style.height = `${h}px`
    camera.top = h
    camera.bottom = 0
  }
  redimensionner()

  const xCible = (c: Cote) => {
    if (c === 'c') return w / 2
    const dec = mobile ? w * 0.1 : Math.max(rayon * 1.1, marge / 2)
    return c === 'g' ? dec : w - dec
  }

  let x = xCible('d')
  let hauteur = 0 // px au-dessus du sol
  let vy = 0
  let spin = 0
  let derniereEtape: Etape | null = null

  const poser = (etape: Etape) => {
    if (courant) courant.sortie = true
    const pivot = fabriquer(etape.sport)
    scene.add(pivot)
    courant = { pivot, sport: etape.sport, echelle: 0.2, sortie: false }
    rangement.push(courant)
    hauteur = h * 0.85
    vy = 0
    spin = 7
    derniereEtape = etape
  }

  const etapeActive = (): Etape => {
    const milieu = h * 0.55
    let meilleure = etapes[0]
    let d = Infinity
    for (const e of etapes) {
      const r = e.el.getBoundingClientRect()
      const dist = r.top <= milieu && r.bottom >= milieu ? 0 : Math.min(Math.abs(r.top - milieu), Math.abs(r.bottom - milieu))
      if (dist < d) { d = dist; meilleure = e }
    }
    return meilleure
  }

  let dernierY = scrollY
  let enMarche = false
  let t0 = performance.now()
  let calme = 0

  const image = (maintenant: number) => {
    const dt = Math.min(0.033, (maintenant - t0) / 1000)
    t0 = maintenant

    const cible = etapeActive()
    if (cible !== derniereEtape) poser(cible)

    const dy = scrollY - dernierY
    dernierY = scrollY
    const vitesse = Math.abs(dy) / Math.max(dt, 0.001) // px/s

    let ecartX = 0
    if (courant) {
      const cote = derniereEtape?.cote ?? 'd'
      ecartX = xCible(cote) - x
      x += ecartX * Math.min(1, dt * 5)

      // Sol : un petit saut quand on défile vite.
      if (hauteur <= 1 && vitesse > 500) vy = Math.min(520, vitesse * 0.22)
      vy -= GRAVITE * dt
      hauteur += vy * dt
      if (hauteur < 0) {
        hauteur = 0
        vy = Math.abs(vy) > 90 ? -vy * REBOND : 0
      }
      spin += (Math.min(9, vitesse / 260) - spin) * Math.min(1, dt * 2.2)
      spin = Math.max(spin, 0.35)

      courant.echelle += (1 - courant.echelle) * Math.min(1, dt * 9)
    }

    // La bande suit l'objet.
    canevas.style.transform = `translate3d(${(x - bande / 2).toFixed(2)}px,0,0)`
    camera.left = x - bande / 2
    camera.right = x + bande / 2
    camera.updateProjectionMatrix()

    for (const a of rangement) {
      const r = rayon * (a.sport === 'tennis' ? 0.78 : a.sport === 'boule' ? 0.7 : a.sport === 'volant' ? 0.58 : a.sport === 'raquette' ? 0.66 : 1)
      const e = a.sortie ? 0 : a.echelle
      if (a.sortie) a.echelle += (0 - a.echelle) * Math.min(1, dt * 12)
      const s = Math.max(0.0001, (a.sortie ? a.echelle : e)) * r
      a.pivot.scale.setScalar(s)
      a.pivot.position.set(x, sol + r * 0.9 + (a === courant ? hauteur : 0), 0)
      if (a === courant) {
        a.pivot.rotation.y += spin * dt
        if (a.sport !== 'volant' && a.sport !== 'raquette') a.pivot.rotation.x += spin * 0.45 * dt
      }
    }
    for (let i = rangement.length - 1; i >= 0; i--) {
      const a = rangement[i]
      if (a.sortie && a.echelle < 0.02) {
        scene.remove(a.pivot)
        rangement.splice(i, 1)
      }
    }

    // Deux ombres : une large et douce, une petite et dense au contact.
    const hauteurRel = Math.min(1, hauteur / (h * 0.5))
    ombre.position.set(x, sol - 2, -10)
    ombre.scale.set(rayon * (2.5 - hauteurRel * 1), rayon * 0.55 * (1 - hauteurRel * 0.4), 1)
    ombre.material.opacity = 0.7 - hauteurRel * 0.5
    contact.position.set(x, sol - 1, -9)
    contact.scale.set(rayon * (1.25 - hauteurRel * 0.6), rayon * 0.2 * (1 - hauteurRel * 0.5), 1)
    contact.material.opacity = Math.max(0, 0.95 - hauteurRel * 1.4)

    renderer.render(scene, camera)

    const actif = vitesse > 5 || Math.abs(vy) > 5 || hauteur > 0.5 || spin > 0.6 || Math.abs(ecartX) > 0.5 || (courant && courant.echelle < 0.99) || rangement.length > 1
    if (actif) calme = 0
    else calme += dt
    if (calme > 0.6) {
      enMarche = false
      return
    }
    requestAnimationFrame(image)
  }

  const reveiller = () => {
    if (enMarche || document.hidden) return
    enMarche = true
    t0 = performance.now()
    calme = 0
    requestAnimationFrame(image)
  }
  reveil = reveiller

  addEventListener('scroll', reveiller, { passive: true })
  addEventListener('resize', () => {
    redimensionner()
    reveiller()
  })
  document.addEventListener('visibilitychange', reveiller)
  void prets

  poser(etapeActive())
  canevas.classList.add('s-fil-visible')
  reveiller()
}
