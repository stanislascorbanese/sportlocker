/**
 * Le fil du matériel : un objet de sport, en 3D, qui suit la page.
 *
 * Il est posé sur un « sol » en bas de l'écran. Quand on fait défiler, il
 * roule et il rebondit ; quand on change de section, un autre objet tombe d'en
 * haut et rebondit à son tour. Chaque section de l'accueil porte un attribut
 * `data-sport` (football, basket, raquette, volant, boule, tennis) et
 * `data-cote` (g, d, c) : c'est tout ce que ce script lit de la page.
 *
 * Tout est construit dans le code : une sphère, un cylindre, une texture
 * dessinée sur un canevas. Aucun modèle à télécharger. Seul three.js est
 * chargé, et seulement après l'affichage de la page.
 *
 * L'animation ne tourne que quand il se passe quelque chose : au repos, la
 * boucle s'arrête. Elle ne démarre pas si l'utilisateur demande moins de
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
    renderer = new THREE.WebGLRenderer({ canvas: canevas, alpha: true, antialias: true })
  } catch {
    canevas.remove()
    return
  }
  renderer.setClearColor(0x000000, 0)
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.05
  renderer.outputColorSpace = THREE.SRGBColorSpace

  const scene = new THREE.Scene()
  const pmrem = new THREE.PMREMGenerator(renderer)
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
  scene.environmentIntensity = 0.55

  const camera = new THREE.OrthographicCamera(0, 1, 1, 0, -2000, 2000)
  camera.position.z = 1000

  scene.add(new THREE.HemisphereLight(0xdfe9ff, 0x0b1220, 0.5))
  const cle = new THREE.DirectionalLight(0xffffff, 2.4)
  cle.position.set(-300, 520, 700)
  scene.add(cle)
  const contre = new THREE.DirectionalLight(0xd6f23a, 1.5)
  contre.position.set(420, 180, -320)
  scene.add(contre)

  // ── Textures dessinées ──────────────────────────────────────────────────
  const texture = (l: number, h: number, dessiner: (c: CanvasRenderingContext2D) => void, couleur = true) => {
    const cv = document.createElement('canvas')
    cv.width = l
    cv.height = h
    const c = cv.getContext('2d')!
    dessiner(c)
    const t = new THREE.CanvasTexture(cv)
    t.anisotropy = 4
    if (couleur) t.colorSpace = THREE.SRGBColorSpace
    return t
  }
  const bruit = (c: CanvasRenderingContext2D, l: number, h: number, n: number, a: number) => {
    for (let i = 0; i < n; i++) {
      const g = Math.random() * 255
      c.fillStyle = `rgba(${g},${g},${g},${a})`
      c.fillRect(Math.random() * l, Math.random() * h, 2, 2)
    }
  }

  const L = 1024
  const H = 512
  const lonX = (lon: number) => ((lon + 180) / 360) * L
  const latY = (lat: number) => ((90 - lat) / 180) * H

  // Football : douze pentagones noirs aux sommets d'un icosaèdre.
  const texFoot = texture(L, H, (c) => {
    c.fillStyle = '#f4f4f1'
    c.fillRect(0, 0, L, H)
    c.strokeStyle = 'rgba(40,40,40,.55)'
    c.lineWidth = 3
    const sommets: [number, number][] = [[90, 0], [-90, 0]]
    for (let k = 0; k < 5; k++) {
      sommets.push([26.565, -180 + k * 72], [-26.565, -144 + k * 72])
    }
    c.fillStyle = '#16181b'
    for (const [lat, lon] of sommets) {
      const dx = 1 / Math.max(0.25, Math.cos((lat * Math.PI) / 180))
      for (const decal of [0, -L, L]) {
        c.beginPath()
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * Math.PI * 2 + Math.PI / 2
          const x = lonX(lon) + decal + Math.cos(a) * 46 * dx
          const y = latY(lat) + Math.sin(a) * 46
          i ? c.lineTo(x, y) : c.moveTo(x, y)
        }
        c.closePath()
        c.fill()
      }
      // Coutures vers les sommets voisins.
      for (const [lat2, lon2] of sommets) {
        if (Math.abs(lat - lat2) < 70 && Math.abs(lon - lon2) < 80 && (lat !== lat2 || lon !== lon2)) {
          c.beginPath()
          c.moveTo(lonX(lon), latY(lat))
          c.lineTo(lonX(lon2), latY(lat2))
          c.stroke()
        }
      }
    }
  })

  // Basket : orange granuleux, sillons noirs.
  const texBasket = texture(L, H, (c) => {
    c.fillStyle = '#e4611a'
    c.fillRect(0, 0, L, H)
    bruit(c, L, H, 22000, 0.09)
    c.strokeStyle = '#1b130e'
    c.lineWidth = 7
    c.beginPath()
    c.moveTo(0, H / 2); c.lineTo(L, H / 2)
    for (const lon of [0, 180, 360]) { c.moveTo(lonX(lon - 180), 0); c.lineTo(lonX(lon - 180), H) }
    c.stroke()
    for (const lon of [-90, 90]) {
      c.beginPath()
      for (let y = 0; y <= H; y += 8) {
        const lat = 90 - (y / H) * 180
        const x = lonX(lon) + Math.sin((lat * Math.PI) / 90) * 70
        y ? c.lineTo(x, y) : c.moveTo(x, y)
      }
      c.stroke()
    }
  })

  // Tennis : jaune-vert duveteux, couture blanche en vague.
  const texTennis = texture(L, H, (c) => {
    c.fillStyle = '#c9e02d'
    c.fillRect(0, 0, L, H)
    bruit(c, L, H, 40000, 0.14)
    c.strokeStyle = '#f6f8ea'
    c.lineWidth = 14
    for (const dec of [0, Math.PI]) {
      c.beginPath()
      for (let x = 0; x <= L; x += 6) {
        const lon = (x / L) * Math.PI * 2
        const y = H / 2 + Math.sin(lon * 2 + dec) * 95
        x ? c.lineTo(x, y) : c.moveTo(x, y)
      }
      c.stroke()
    }
  })

  // Boule de pétanque : acier, sillons en anneaux.
  const bumpBoule = texture(L, H, (c) => {
    c.fillStyle = '#888'
    c.fillRect(0, 0, L, H)
    c.strokeStyle = '#222'
    c.lineWidth = 6
    for (const y of [H * 0.3, H * 0.36, H * 0.64, H * 0.7]) { c.beginPath(); c.moveTo(0, y); c.lineTo(L, y); c.stroke() }
  }, false)

  const plumes = texture(256, 256, (c) => {
    c.fillStyle = '#f2f2ee'
    c.fillRect(0, 0, 256, 256)
    c.strokeStyle = 'rgba(120,120,115,.55)'
    c.lineWidth = 2
    for (let x = 0; x <= 256; x += 16) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 256); c.stroke() }
    c.strokeStyle = 'rgba(120,120,115,.35)'
    c.beginPath(); c.moveTo(0, 40); c.lineTo(256, 40); c.stroke()
  })

  // ── Objets ──────────────────────────────────────────────────────────────
  const sphere = (rayon: number, mat: THREE_NS.Material) =>
    new THREE.Mesh(new THREE.SphereGeometry(rayon, 64, 48), mat)

  const fabriquer = (sport: Sport): THREE_NS.Group => {
    const g = new THREE.Group()
    switch (sport) {
      case 'football':
        g.add(sphere(1, new THREE.MeshPhysicalMaterial({ map: texFoot, roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.35 })))
        break
      case 'basket':
        g.add(sphere(1, new THREE.MeshStandardMaterial({ map: texBasket, bumpMap: texBasket, bumpScale: 1.2, roughness: 0.78 })))
        break
      case 'tennis':
        g.add(sphere(0.78, new THREE.MeshStandardMaterial({ map: texTennis, bumpMap: texTennis, bumpScale: 1.8, roughness: 0.95 })))
        break
      case 'boule':
        g.add(sphere(0.85, new THREE.MeshStandardMaterial({ color: 0xb9c0c8, metalness: 1, roughness: 0.28, bumpMap: bumpBoule, bumpScale: 2, envMapIntensity: 1.6 })))
        break
      case 'volant': {
        const jupe = new THREE.Mesh(
          new THREE.CylinderGeometry(1, 0.36, 1.5, 40, 1, true),
          new THREE.MeshStandardMaterial({ map: plumes, side: THREE.DoubleSide, roughness: 0.7, transparent: true, opacity: 0.96 }),
        )
        jupe.position.y = 0.75
        const bague = new THREE.Mesh(new THREE.TorusGeometry(1, 0.025, 8, 64), new THREE.MeshStandardMaterial({ color: 0x1d9e75, roughness: 0.5 }))
        bague.rotation.x = Math.PI / 2
        bague.position.y = 1.5
        const liege = sphere(0.4, new THREE.MeshStandardMaterial({ color: 0xe9d3a6, roughness: 0.6 }))
        liege.position.y = -0.05
        g.add(jupe, bague, liege)
        g.position.y = -0.7
        const parent = new THREE.Group()
        parent.add(g)
        parent.rotation.z = 0.32
        return parent
      }
      case 'raquette': {
        const lame = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.1, 64), new THREE.MeshStandardMaterial({ color: 0xc8a06a, roughness: 0.6 }))
        const caoutchouc = new THREE.MeshStandardMaterial({ color: 0xd8262b, roughness: 0.85 })
        const face = new THREE.Mesh(new THREE.CylinderGeometry(0.93, 0.93, 0.03, 64), caoutchouc)
        face.position.y = 0.065
        const dos = new THREE.Mesh(new THREE.CylinderGeometry(0.93, 0.93, 0.03, 64), new THREE.MeshStandardMaterial({ color: 0x14161a, roughness: 0.85 }))
        dos.position.y = -0.065
        const manche = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.1, 0.95), new THREE.MeshStandardMaterial({ color: 0xa9783f, roughness: 0.55 }))
        manche.position.z = 1.35
        const plat = new THREE.Group()
        plat.add(lame, face, dos, manche)
        plat.rotation.x = Math.PI / 2 - 0.35
        const g2 = new THREE.Group()
        g2.add(plat)
        g2.rotation.z = -0.4
        return g2
      }
    }
    return g
  }

  // ── Scène ───────────────────────────────────────────────────────────────
  const ombreTex = texture(128, 128, (c) => {
    const d = c.createRadialGradient(64, 64, 4, 64, 64, 62)
    d.addColorStop(0, 'rgba(0,0,0,.65)')
    d.addColorStop(1, 'rgba(0,0,0,0)')
    c.fillStyle = d
    c.fillRect(0, 0, 128, 128)
  }, false)
  const ombre = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({ map: ombreTex, transparent: true, depthWrite: false }),
  )
  scene.add(ombre)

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
  const redimensionner = () => {
    w = innerWidth
    h = innerHeight
    mobile = w < 720
    // Sur grand écran, l'objet vit dans la marge, à côté du contenu (1120 px de large) :
    // il ne passe jamais derrière un texte. Sur téléphone, il n'y a pas de marge.
    marge = Math.max(0, (w - 1120) / 2)
    rayon = mobile ? 38 : Math.max(52, Math.min(100, marge * 0.5))
    sol = h * (mobile ? 0.07 : 0.13)
    renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.5 : 2))
    renderer.setSize(w, h, false)
    canevas.style.width = '100%'
    canevas.style.height = '100%'
    camera.left = 0
    camera.right = w
    camera.top = h
    camera.bottom = 0
    camera.updateProjectionMatrix()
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

    if (courant) {
      const cote = derniereEtape?.cote ?? 'd'
      x += (xCible(cote) - x) * Math.min(1, dt * 5)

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

    for (const a of rangement) {
      const r = rayon * (a.sport === 'tennis' ? 0.78 : a.sport === 'boule' ? 0.7 : a.sport === 'volant' ? 0.62 : 1)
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

    const hauteurRel = Math.min(1, hauteur / (h * 0.5))
    ombre.position.set(x, sol - 2, -10)
    ombre.scale.set(rayon * (2.4 - hauteurRel * 0.9), rayon * 0.5 * (1 - hauteurRel * 0.4), 1)
    ombre.material.opacity = 0.85 - hauteurRel * 0.55

    renderer.render(scene, camera)

    const actif = vitesse > 5 || Math.abs(vy) > 5 || hauteur > 0.5 || spin > 0.6 || (courant && courant.echelle < 0.99) || rangement.length > 1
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

  addEventListener('scroll', reveiller, { passive: true })
  addEventListener('resize', () => {
    redimensionner()
    reveiller()
  })
  document.addEventListener('visibilitychange', reveiller)

  poser(etapeActive())
  canevas.classList.add('s-fil-visible')
  reveiller()
}
