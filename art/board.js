import * as THREE from 'three/webgpu'
import { M, mat, seeded, roundedRect, slab, mesh, paint, tube } from './lib.js'
import { resistor, capacitor, led, smallChip } from './parts.js'

const V = (x, y, z = 0) => new THREE.Vector3(x, y, z)
const lacquer = (color, roughness = 0.34) => mat({ color, roughness, clearcoat: 0.6, clearcoatRoughness: 0.2 })
const glow = (color, k = 0.9) => mat({ color, emissive: color, emissiveIntensity: k, roughness: 0.3 })
const box = (w, h, d, m, x = 0, y = 0, z = 0, r = 0.04) => mesh(slab(roundedRect(w - r, h - r, r), d - r, r / 2, 3, 10), m, x, y, z - (d - r) / 2)
/** Plated contacts: less mirror-like than solid gold, so flat ones do not go brown. */
const plated = () => mat({ color: '#f2b04a', metalness: 0.45, roughness: 0.38 })
/** Upright cylinder. */
const can = (r1, r2, h, m, x, y, z, seg = 72) => mesh(new THREE.CylinderGeometry(r1, r2, h, seg), m, x, y, z)
const ring = (r, t, m, y, seg = 96) => mesh(new THREE.TorusGeometry(r, t, 18, seg).rotateX(Math.PI / 2), m, 0, y, 0)
function bar(a, b, r, m) {
  const c = mesh(new THREE.CylinderGeometry(r, r, a.distanceTo(b), 14), m)
  c.position.copy(a).add(b).multiplyScalar(0.5)
  c.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize())
  return c
}

/* ---------- the circuit board, lying flat ---------- */

export function board(live = false) {
  const g = new THREE.Group()
  const W = 8.7, D = 4.3
  const rnd = seeded(23)
  const top = paint(2784, 1376, (c, w, h) => {
    c.fillStyle = live ? '#000' : '#0d5f55'; c.fillRect(0, 0, w, h)
    const s = 32 // grid for the traces
    c.lineCap = c.lineJoin = 'round'
    const pads = []
    const line = (pts, width, colour) => { c.strokeStyle = colour; c.lineWidth = width; c.beginPath(); pts.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x, y)); c.stroke() }
    // Bundles of parallel traces with 45 degree bends, running out from the middle.
    for (const side of [-1, 1]) for (let b = 0; b < 6; b++) {
      const y0 = h / 2 + (b - 2.5) * 74, y1 = h / 2 + (b - 2.5) * 226, x0 = w / 2 + side * 330, bend = w / 2 + side * (470 + Math.abs(b - 2.5) * 46)
      const dx = side * Math.abs(y1 - y0)
      for (let k = 0; k < 3; k++) {
        const o = (k - 1) * 17, end = w / 2 + side * (980 + rnd() * 300)
        line([[x0, y0 + o], [bend, y0 + o], [bend + dx, y1 + o], [end, y1 + o]], live ? 9 : 6, live ? (k === 1 ? '#ffc65c' : '#3fd6a4') : k === 1 ? '#e0a94e' : '#2a8c7c')
        pads.push([end, y1 + o])
      }
    }
    for (let i = 0; i < 90; i++) pads.push([Math.round((60 + rnd() * (w - 120)) / s) * s, Math.round((60 + rnd() * (h - 120)) / s) * s])
    for (const [x, y] of pads) { c.fillStyle = '#e0a94e'; c.beginPath(); c.arc(x, y, 10, 0, 7); c.fill(); c.fillStyle = '#07332e'; c.beginPath(); c.arc(x, y, 4.5, 0, 7); c.fill() }
    if (live) return
    c.strokeStyle = '#efe4cb'; c.lineWidth = 5
    c.strokeRect(38, 38, w - 76, h - 76)
    c.fillStyle = '#efe4cb'; c.font = '700 64px "Barlow Condensed"'
    c.fillText('PREM K  ·  ECE  ·  REV 2027', 205, h - 84)
    c.textAlign = 'right'; c.fillText('MAKING WAVES', w - 205, h - 84)
  })
  const slabMesh = mesh(slab(roundedRect(W, D, 0.22), 0.16, 0.025, 3, 24), lacquer('#0a4a43'))
  slabMesh.rotation.x = -Math.PI / 2
  slabMesh.position.y = -0.2
  g.add(slabMesh)
  const face = mesh(new THREE.ShapeGeometry(roundedRect(W, D, 0.22), 24), mat({ map: top, roughness: 0.36, clearcoat: 0.5, clearcoatRoughness: 0.25 }))
  const uv = face.geometry.attributes.uv, p = face.geometry.attributes.position
  for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / W + 0.5, p.getY(i) / D + 0.5)
  face.rotation.x = -Math.PI / 2
  face.position.y = -0.012
  g.add(face)
  const au = M.gold(), steel = M.steel()
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    g.add(mesh(new THREE.TorusGeometry(0.15, 0.045, 12, 40).rotateX(Math.PI / 2), au, x * (W / 2 - 0.36), 0, z * (D / 2 - 0.36)))
    g.add(can(0.12, 0.12, 0.05, steel, x * (W / 2 - 0.36), 0, z * (D / 2 - 0.36), 6))
  }
  // Gold contact fingers along the front edge.
  for (let i = 0; i < 26; i++) g.add(mesh(new THREE.BoxGeometry(0.075, 0.012, 0.26), plated(), (i - 12.5) * 0.118, 0.002, D / 2 - 0.15), mesh(new THREE.BoxGeometry(0.075, 0.16, 0.012), plated(), (i - 12.5) * 0.118, -0.1, D / 2 + 0.028))
  // Landing plate for the coil.
  g.add(can(1.02, 1.06, 0.06, M.black(), 0, 0.02, -0.25), ring(1.03, 0.03, au, 0.05).translateZ(-0.25))
  const lay = (o, x, z, turn, s = 1, y = 0.1) => { o.rotation.set(0, turn, 0); o.position.set(x, y, z); o.scale.setScalar(s); g.add(o) }
  const flat = (o, x, z, turn, s = 1) => { const f = new THREE.Group(); o.rotation.x = -Math.PI / 2; f.add(o); lay(f, x, z, turn, s, 0.07) }
  const B = [['#7a3a12', '#111', '#c2281c', '#d9a02b'], ['#1d6b3a', '#1f4fa0', '#7a3a12', '#d9a02b']]
  lay(resistor(B[0]), -1.55, 1.42, 0.05, 0.78); lay(resistor(B[1], '#4f9fae'), 1.7, 1.45, 0, 0.78); lay(resistor(B[1]), -3.62, 0.1, 1.57, 0.7); lay(resistor(B[0]), 3.62, 0.0, 1.57, 0.7)
  flat(smallChip(), -1.72, 0.55, 0, 0.95); flat(smallChip(), 1.72, 0.62, 1.57, 0.95); flat(smallChip(), 0, 1.38, 0, 1.0)
  for (const [x, z, c] of [[-0.95, 1.5, '#0e5f5b'], [1.05, 1.5, '#15191b'], [-3.3, -1.5, '#15191b'], [3.3, -1.55, '#0e5f5b']]) {
    const o = capacitor(c, 0.42, 0.15); o.rotation.z = -Math.PI / 2
    const f = new THREE.Group(); f.add(o); f.position.set(x, 0.21, z); g.add(f)
  }
  for (const [x, c] of [[-0.62, '#e3261a'], [0.7, '#1fa35a']]) { const o = led(c); o.rotation.z = -Math.PI / 2; const f = new THREE.Group(); f.add(o); f.position.set(x, 0.13, 1.62); f.scale.setScalar(0.72); g.add(f); f.userData.lamp = c }
  // The powered layer: everything black except what glows. The site adds it on top as light.
  if (live) {
    const dark = new THREE.MeshBasicMaterial({ color: '#000' })
    g.traverse((o) => { if (o.isMesh) o.material = o === face ? new THREE.MeshBasicMaterial({ map: top }) : dark })
    g.traverse((o) => { if (o.userData.lamp) o.traverse((k) => { if (k.isMesh) k.material = new THREE.MeshBasicMaterial({ color: o.userData.lamp }) }) })
  }
  return g
}

/* ---------- Tesla coil ---------- */

export function teslaCoil() {
  const g = new THREE.Group()
  const cu = M.copper(), au = M.gold(), black = M.black(), cream = lacquer('#ead9b4'), teal = lacquer('#0e5f5b')
  g.add(can(1.0, 1.06, 0.34, black, 0, -2.18, 0), ring(1.03, 0.035, au, -2.0), ring(1.075, 0.03, au, -2.33))
  g.add(can(0.5, 0.56, 0.2, teal, 0, -1.92, 0))
  // Heavy first winding, held by four posts.
  const wide = []
  for (let i = 0; i <= 4.5 * 36; i++) { const a = (i / 36) * Math.PI * 2; wide.push(V(Math.cos(a) * 0.83, -1.86 + (i / 162) * 0.62, Math.sin(a) * 0.83)) }
  g.add(tube(wide, 0.052, cu, 420, 14))
  for (let i = 0; i < 4; i++) { const a = 0.6 + (i * Math.PI) / 2; g.add(box(0.1, 0.86, 0.1, cream, Math.cos(a) * 0.83, -1.6, Math.sin(a) * 0.83, 0.03)) }
  // Fine second winding.
  g.add(can(0.4, 0.4, 3.0, cream, 0, -0.4, 0))
  const fine = []
  const N = 46
  for (let i = 0; i <= N * 24; i++) { const a = (i / 24) * Math.PI * 2; fine.push(V(Math.cos(a) * 0.415, -1.72 + (i / (N * 24)) * 2.62, Math.sin(a) * 0.415)) }
  g.add(tube(fine, 0.026, cu, 2300, 7))
  g.add(ring(0.43, 0.045, au, -1.78), ring(0.43, 0.045, au, 0.96))
  // Metal ring on top, where the sparks leave.
  g.add(can(0.2, 0.3, 0.3, au, 0, 1.16, 0))
  g.add(mesh(new THREE.TorusGeometry(0.62, 0.235, 36, 110).rotateX(Math.PI / 2), M.steel(), 0, 1.44, 0))
  g.add(can(0.6, 0.6, 0.09, au, 0, 1.44, 0), mesh(new THREE.SphereGeometry(0.15, 36, 24), au, 0, 1.76, 0), can(0.05, 0.09, 0.22, au, 0, 1.58, 0))
  return g
}

/* ---------- radar dish ---------- */

export function radarDish() {
  const g = new THREE.Group()
  const au = M.gold(), cream = lacquer('#ead9b4'), teal = lacquer('#0e5f5b'), black = M.black(), red = lacquer('#c8321c')
  g.add(can(1.12, 1.2, 0.22, teal, 0, -1.72, 0), ring(1.15, 0.032, au, -1.6))
  g.add(can(0.62, 0.8, 0.52, cream, 0, -1.36, 0), ring(0.64, 0.035, au, -1.1))
  // Round radar screen on the base.
  const scope = paint(512, 512, (c, w) => {
    const m = w / 2
    c.fillStyle = '#03211d'; c.fillRect(0, 0, w, w)
    const sweep = c.createConicGradient(-1.2, m, m); sweep.addColorStop(0, 'rgba(67,211,138,.0)'); sweep.addColorStop(0.72, 'rgba(67,211,138,0)'); sweep.addColorStop(1, 'rgba(67,211,138,.85)')
    c.fillStyle = sweep; c.beginPath(); c.moveTo(m, m); c.arc(m, m, 236, 0, 7); c.fill()
    c.strokeStyle = '#43d38a'; c.lineWidth = 7
    for (const r of [80, 158, 236]) { c.beginPath(); c.arc(m, m, r, 0, 7); c.stroke() }
    c.lineWidth = 4; c.beginPath(); c.moveTo(m, 20); c.lineTo(m, w - 20); c.moveTo(20, m); c.lineTo(w - 20, m); c.stroke()
    c.fillStyle = '#d7ffe6'; for (const [x, y, r] of [[330, 170, 16], [180, 330, 12], [360, 330, 10]]) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill() }
  })
  const screen = new THREE.Group()
  screen.add(can(0.44, 0.46, 0.12, black, 0, 0, 0), ring(0.44, 0.045, au, 0.06))
  const lit = mesh(new THREE.CircleGeometry(0.41, 64).rotateX(-Math.PI / 2), mat({ map: scope, emissiveMap: scope, emissive: '#ffffff', emissiveIntensity: 0.55, roughness: 0.2 }), 0, 0.066, 0)
  screen.add(lit)
  screen.position.set(0.5, -1.28, 0.86); screen.rotation.set(1.05, 0, -0.32)
  g.add(screen)
  // Fork that carries the dish.
  const fork = new THREE.Group()
  fork.add(can(0.3, 0.36, 0.3, black, 0, -0.98, 0))
  for (const s of [-1, 1]) { fork.add(bar(V(s * 0.12, -0.92, 0), V(s * 0.55, -0.42, -0.02), 0.09, teal)); fork.add(bar(V(s * 0.55, -0.45, -0.02), V(s * 0.55, 0.08, -0.02), 0.09, teal)); const k = can(0.15, 0.15, 0.14, au, s * 0.57, 0.1, -0.02, 40); k.rotation.z = Math.PI / 2; fork.add(k) }
  const dish = new THREE.Group() // opens towards +Y
  const R = 1.42, prof = []
  for (let i = 0; i <= 22; i++) { const r = (i / 22) * R; prof.push([r, 0.42 * (r / R) ** 2]) }
  for (let i = 22; i >= 0; i--) { const r = (i / 22) * R; prof.push([r, 0.42 * (r / R) ** 2 + 0.05]) }
  dish.add(mesh(new THREE.LatheGeometry(prof.map(([a, b]) => new THREE.Vector2(a, b)), 120), mat({ color: '#ead9b4', roughness: 0.4, clearcoat: 0.5, side: THREE.DoubleSide })))
  dish.add(ring(R, 0.05, au, 0.445, 140))
  for (const r of [0.5, 0.96]) dish.add(ring(r, 0.011, au, 0.42 * (r / R) ** 2 + 0.056, 110))
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, pts = []; for (let k = 2; k <= 10; k++) { const r = (k / 10) * R * 0.98; pts.push(V(Math.cos(a) * r, 0.42 * (r / R) ** 2 + 0.056, Math.sin(a) * r)) } dish.add(tube(pts, 0.01, au, 30, 6)) }
  for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2 + 0.3; dish.add(bar(V(Math.cos(a) * 1.0, 0.24, Math.sin(a) * 1.0), V(0, 1.2, 0), 0.026, M.steel())) }
  dish.add(can(0.1, 0.16, 0.26, red, 0, 1.18, 0, 40), mesh(new THREE.SphereGeometry(0.1, 28, 18), au, 0, 1.33, 0), can(0.34, 0.2, 0.2, black, 0, -0.06, 0, 48))
  dish.position.set(0, 0.34, 0.04)
  dish.rotation.set(0.86, 0, 0)
  fork.add(dish)
  fork.rotation.y = -0.62
  g.add(fork)
  g.scale.setScalar(0.95)
  g.position.y = -0.06
  return g
}

/* ---------- phone running the app's flow ---------- */

export function appPhone() {
  const g = new THREE.Group()
  const au = M.gold(), cream = lacquer('#f1e4c4'), teal = lacquer('#0e7168'), gold = lacquer('#efa844'), red = lacquer('#d3502c'), mint = lacquer('#8fc9bb')
  const p = new THREE.Group()
  p.add(mesh(slab(roundedRect(1.78, 3.3, 0.3), 0.18, 0.05, 6, 36), cream, 0, 0, -0.2))
  const screen = paint(712, 1360, (c, w, h) => {
    c.fillStyle = '#052f2d'; c.fillRect(0, 0, w, h)
    c.fillStyle = 'rgba(255,255,255,.09)'; for (let y = 60; y < h; y += 56) for (let x = 44; x < w; x += 56) { c.beginPath(); c.arc(x, y, 4, 0, 7); c.fill() }
    c.fillStyle = '#0e7168'; c.beginPath(); c.roundRect(44, 1170, w - 88, 130, 44); c.fill()
    c.fillStyle = '#f1e4c4'; for (let i = 0; i < 4; i++) { c.globalAlpha = i ? 0.5 : 1; c.beginPath(); c.arc(140 + i * 144, 1235, 24, 0, 7); c.fill() }
  })
  const scr = mesh(new THREE.ShapeGeometry(roundedRect(1.62, 3.12, 0.23), 28), mat({ map: screen, roughness: 0.16, clearcoat: 1 }), 0, 0, 0.036)
  const uv = scr.geometry.attributes.uv, q = scr.geometry.attributes.position
  for (let i = 0; i < uv.count; i++) uv.setXY(i, q.getX(i) / 1.62 + 0.5, q.getY(i) / 3.12 + 0.5)
  p.add(scr, box(0.44, 0.11, 0.03, M.black(), 0, 1.4, 0.06, 0.05))
  for (const y of [0.7, 0.35]) p.add(box(0.05, 0.28, 0.09, au, 0.95, y, -0.06, 0.03))
  // Five linked steps rise off the screen.
  const node = (x, y, z, w, h, m, r) => p.add(mesh(slab(roundedRect(w, h, r), 0.09, 0.022, 4, 24), m, x, y, z))
  const link = (pts) => p.add(tube(pts.map((a) => V(...a)), 0.026, au, 60, 10))
  const Z = 0.42
  node(0, 1.0, Z, 0.86, 0.36, gold, 0.17); node(-0.5, 0.28, Z + 0.1, 0.66, 0.5, cream, 0.1); node(0.5, 0.28, Z + 0.22, 0.66, 0.5, mint, 0.1)
  node(0, -0.46, Z + 0.16, 0.6, 0.36, red, 0.17); node(0, -1.02, Z, 1.1, 0.3, cream, 0.12)
  link([[0, 0.84, Z + 0.04], [0, 0.72, Z + 0.05], [-0.3, 0.66, Z + 0.08], [-0.5, 0.6, Z + 0.12], [-0.5, 0.5, Z + 0.14]])
  link([[0, 0.84, Z + 0.04], [0, 0.72, Z + 0.05], [0.3, 0.66, Z + 0.14], [0.5, 0.6, Z + 0.22], [0.5, 0.5, Z + 0.26]])
  link([[-0.5, 0.05, Z + 0.14], [-0.5, -0.08, Z + 0.14], [-0.2, -0.16, Z + 0.16], [0, -0.2, Z + 0.18], [0, -0.3, Z + 0.2]])
  link([[0.5, 0.05, Z + 0.26], [0.5, -0.08, Z + 0.25], [0.2, -0.16, Z + 0.2], [0, -0.2, Z + 0.19], [0, -0.3, Z + 0.2]])
  link([[0, -0.62, Z + 0.18], [0, -0.75, Z + 0.1], [0, -0.88, Z + 0.05]])
  // Simple marks on the steps: a person, bars, a tick.
  const mark = (geo, m, x, y, z) => p.add(mesh(geo, m, x, y, z))
  mark(new THREE.SphereGeometry(0.075, 24, 16), teal, -0.5, 0.36, Z + 0.24); mark(new THREE.CapsuleGeometry(0.07, 0.14, 8, 20).rotateZ(Math.PI / 2), teal, -0.5, 0.18, Z + 0.24)
  for (let i = 0; i < 3; i++) node(0.33 + i * 0.17, 0.2 + i * 0.05, Z + 0.35, 0.09, 0.16 + i * 0.1, teal, 0.03)
  p.add(tube([V(-0.13, -0.46, Z + 0.3), V(-0.03, -0.55, Z + 0.3), V(0.16, -0.36, Z + 0.3)], 0.03, cream, 40, 10))
  node(0, 1.0, Z + 0.1, 0.46, 0.06, teal, 0.03); node(0, -1.02, Z + 0.1, 0.7, 0.06, teal, 0.03)
  p.rotation.set(-0.2, 0.52, -0.05)
  p.position.set(0, 0.12, 0)
  g.add(p)
  g.add(can(0.86, 0.92, 0.14, teal, 0, -1.74, -0.05), ring(0.89, 0.028, au, -1.66))
  return g
}

/* ---------- network plug ---------- */

export function networkPlug() {
  const g = new THREE.Group()
  const au = M.gold(), body = mat({ color: '#cfe9df', roughness: 0.14, clearcoat: 1, clearcoatRoughness: 0.08 }), teal = lacquer('#0e7168'), cream = lacquer('#ead9b4'), black = M.black()
  const p = new THREE.Group() // the plug points along +X, contacts on top
  p.add(box(1.5, 0.92, 1.36, body, 0.75, 0, 0, 0.07))
  p.add(box(0.8, 0.1, 1.2, lacquer('#a9d3c8'), 1.06, 0.45, 0, 0.04))
  const wires = ['#e8862a', '#f3ead4', '#1fa35a', '#f3ead4', '#2563b0', '#f3ead4', '#8a4a1c', '#f3ead4']
  for (let i = 0; i < 8; i++) {
    const z = (i - 3.5) * 0.145
    p.add(box(0.62, 0.1, 0.085, plated(), 1.1, 0.51, z, 0.02), mesh(new THREE.BoxGeometry(0.03, 0.32, 0.085), plated(), 1.515, 0.3, z))
    p.add(bar(V(0.05, 0.44, z), V(0.72, 0.48, z), 0.05, lacquer(wires[i])))
  }
  // Spring clip underneath.
  p.add(bar(V(1.35, -0.48, 0), V(0.0, -0.74, 0), 0.05, body))
  const clip = box(1.5, 0.07, 0.42, body, 0.62, -0.62, 0, 0.03); clip.rotation.z = 0.19; p.add(clip)
  // Sleeve with grip ribs, then the cable.
  p.add(mesh(new THREE.CylinderGeometry(0.4, 0.56, 0.86, 48).rotateZ(Math.PI / 2), teal, -0.4, 0, 0))
  for (let i = 0; i < 4; i++) p.add(mesh(new THREE.TorusGeometry(0.54 - i * 0.034, 0.04, 14, 56).rotateY(Math.PI / 2), black, -0.16 - i * 0.18, 0, 0))
  p.add(tube([V(-0.7, 0, 0), V(-1.2, 0.02, 0), V(-1.85, 0.3, 0.1), V(-1.95, 1.05, 0.05), V(-1.3, 1.4, -0.1), V(-0.72, 0.98, -0.3), V(-1.05, 0.42, -0.5), V(-1.9, 0.02, -0.55), V(-2.35, -0.5, -0.4)], 0.215, gold2(), 260, 28))
  p.add(mesh(new THREE.SphereGeometry(0.215, 28, 18), gold2(), -2.35, -0.5, -0.4))
  p.rotation.set(0.5, -0.5, 0.12, 'YXZ')
  p.scale.setScalar(0.86)
  p.position.set(0.3, -0.42, 0)
  g.add(p)
  return g
}
const gold2 = () => lacquer('#efa844')

/* ---------- wireless sensor ---------- */

export function sensorNode() {
  const g = new THREE.Group()
  const au = M.gold(), cream = lacquer('#ead9b4'), teal = lacquer('#0e5f5b'), black = M.black()
  const s = new THREE.Group()
  s.add(box(2.1, 1.75, 1.35, cream, 0, 0, 0, 0.3))
  s.add(box(2.16, 0.24, 1.41, teal, 0, -0.84, 0, 0.1), mesh(new THREE.BoxGeometry(1.98, 0.035, 1.37), au, 0, -0.71, 0.0))
  // Lit ring and speaker-like sensor openings.
  s.add(mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.08, 72).rotateX(Math.PI / 2), black, -0.24, 0.1, 0.69), mesh(new THREE.TorusGeometry(0.6, 0.05, 18, 90), au, -0.24, 0.1, 0.72))
  s.add(mesh(new THREE.TorusGeometry(0.46, 0.035, 16, 80), glow('#43d38a', 1.1), -0.24, 0.1, 0.74))
  for (let r = 0; r < 3; r++) for (let i = 0; i < (r ? r * 6 : 1); i++) { const a = (i / (r * 6 || 1)) * Math.PI * 2; s.add(mesh(new THREE.SphereGeometry(0.045, 16, 12), au, -0.24 + Math.cos(a) * r * 0.15, 0.1 + Math.sin(a) * r * 0.15, 0.73)) }
  for (const [y, c] of [[0.45, '#43d38a'], [0.2, '#f0a21a']]) s.add(mesh(new THREE.SphereGeometry(0.07, 24, 16), glow(c), 0.7, y, 0.68))
  for (let i = 0; i < 3; i++) s.add(box(0.36, 0.05, 0.03, teal, 0.7, -0.12 - i * 0.13, 0.7, 0.02))
  // Aerial.
  s.add(can(0.12, 0.15, 0.2, au, 0.68, 0.95, 0), can(0.07, 0.1, 1.05, black, 0.68, 1.5, 0), mesh(new THREE.SphereGeometry(0.1, 24, 16), au, 0.68, 2.06, 0))
  for (const r of [0.34, 0.58, 0.82]) { const a = mesh(new THREE.TorusGeometry(r, 0.045, 14, 48, 1.35), au, 0.68, 2.06, 0); a.rotation.z = Math.PI - 0.675; const b = a.clone(); b.rotation.z = -0.675; s.add(a, b) }
  s.rotation.set(0.0, -0.46, 0)
  s.position.set(-0.2, -0.66, 0)
  s.scale.setScalar(0.9)
  g.add(s)
  return g
}
