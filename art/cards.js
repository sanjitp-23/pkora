import * as THREE from 'three/webgpu'
import { M, mat, roundedRect, slab, mesh, paint, tube } from './lib.js'
import { resistor, capacitor, led, coil, discCap } from './parts.js'

const V = (x, y, z = 0) => new THREE.Vector3(x, y, z)
const lacquer = (color, roughness = 0.36) => mat({ color, roughness, clearcoat: 0.6, clearcoatRoughness: 0.2 })
const box = (w, h, d, m, x = 0, y = 0, z = 0, r = 0.03) => mesh(slab(roundedRect(w - r, h - r, r), d - r, r / 2, 3, 8), m, x, y, z - d / 2)

/** A bar from a to b. */
function bar(a, b, r, m) {
  const c = mesh(new THREE.CylinderGeometry(r, r, a.distanceTo(b), 10), m)
  c.position.copy(a).add(b).multiplyScalar(0.5)
  c.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize())
  return c
}

/* ---------- telecom mast and network switch ---------- */

export function cardTelecom() {
  const g = new THREE.Group()
  const red = lacquer('#c8321c'), cream = lacquer('#ead9b4'), au = M.gold(), teal = lacquer('#0e5f5b'), dark = M.black()
  const mast = new THREE.Group()
  const H = 2.75, N = 8
  const half = (y) => 0.52 - 0.4 * (y / H)
  const corner = (y, k) => { const s = half(y); return V([1, -1, -1, 1][k % 4] * s, y, [1, 1, -1, -1][k % 4] * s) }
  for (let i = 0; i < N; i++) {
    const y0 = (i / N) * H, y1 = ((i + 1) / N) * H, m = i % 2 ? cream : red
    for (let k = 0; k < 4; k++) {
      mast.add(bar(corner(y0, k), corner(y1, k), 0.036, m), bar(corner(y1, k), corner(y1, k + 1), 0.024, m))
      mast.add(bar(corner(y0, k), corner(y1, k + 1), 0.018, m), bar(corner(y0, k + 1), corner(y1, k), 0.018, m))
    }
  }
  mast.add(bar(V(0, H, 0), V(0, H + 0.62, 0), 0.026, M.steel()))
  const lamp = mat({ color: '#e3261a', emissive: '#e3261a', emissiveIntensity: 0.7, roughness: 0.15 })
  mast.add(mesh(new THREE.SphereGeometry(0.075, 24, 16), lamp, 0, H + 0.66, 0))
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * Math.PI * 2 + 0.5
    const p = box(0.17, 0.62, 0.09, cream)
    p.position.set(Math.sin(a) * 0.3, H + 0.02, Math.cos(a) * 0.3)
    p.rotation.y = a
    mast.add(p, bar(V(0, H + 0.02, 0), V(Math.sin(a) * 0.3, H + 0.02, Math.cos(a) * 0.3), 0.02, M.steel()))
  }
  const dish = (x, y, z, r, turn) => {
    const d = new THREE.Group()
    d.add(mesh(new THREE.LatheGeometry([[0, 0], [r * 0.5, 0.03], [r * 0.85, 0.1], [r, 0.17], [r * 0.97, 0.175], [r * 0.82, 0.12], [r * 0.45, 0.05], [0, 0.03]].map(([a, b]) => new THREE.Vector2(a, b)), 40), cream))
    d.add(mesh(new THREE.TorusGeometry(r * 0.985, 0.014, 10, 48).rotateX(Math.PI / 2), au, 0, 0.17, 0))
    d.add(bar(V(0, 0.03, 0), V(0, 0.3, 0), 0.014, au), mesh(new THREE.SphereGeometry(0.035, 16, 12), au, 0, 0.3, 0))
    d.rotation.set(Math.PI / 2 - 0.12, 0, turn, 'YXZ')
    d.rotation.y = turn
    d.rotation.z = 0
    d.position.set(x, y, z)
    return d
  }
  mast.add(dish(0.24, 1.95, 0.24, 0.34, 0.5), dish(-0.3, 1.42, 0.27, 0.26, -0.6))
  mast.position.set(-0.85, -1.5, -0.3)
  mast.rotation.y = 0.42
  g.add(mast)
  const base = mesh(new THREE.CylinderGeometry(0.95, 1, 0.1, 64), teal, -0.85, -1.54, -0.3)
  g.add(base)

  // Network switch with its cables plugged in.
  const sw = new THREE.Group()
  sw.add(box(2.1, 0.5, 1.1, dark, 0, 0, -0.55, 0.05))
  sw.add(box(2.02, 0.42, 0.03, lacquer('#12383a'), 0, 0, 0.0, 0.02))
  const colours = ['#efa844', '#0e6f69', '#ead9b4', '#c8321c', '#efa844', '#0e6f69']
  for (let i = 0; i < 6; i++) {
    const x = -0.76 + i * 0.27
    sw.add(box(0.2, 0.19, 0.03, au, x, -0.02, 0.022, 0.02), box(0.15, 0.14, 0.03, dark, x, -0.02, 0.03, 0.01))
    sw.add(mesh(new THREE.BoxGeometry(0.05, 0.025, 0.02), mat({ color: '#43d38a', emissive: '#43d38a', emissiveIntensity: 0.9 }), x, 0.13, 0.022))
    if (i === 3) continue
    const m = lacquer(colours[i])
    sw.add(box(0.13, 0.12, 0.2, m, x, -0.02, 0.11, 0.02))
    const out = [0.95, 1.1, 1.3, 0, 1.25, 1.05][i]
    sw.add(tube([V(x, -0.02, 0.18), V(x + 0.02, -0.05, 0.4), V(x + 0.12 + i * 0.03, -0.3, 0.62), V(x + out * 0.5, -0.38, 0.6 + (i % 3) * 0.09), V(x + out, -0.37, 0.45 - i * 0.03), V(2.3 + i * 0.02, -0.36, 0.2 - i * 0.09)], 0.036, m, 120, 12))
  }
  for (const y of [0.05, -0.07]) sw.add(mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.03, 16).rotateX(Math.PI / 2), au, 0.92, y, 0.03))
  sw.position.set(0.72, -1.2, 0.95)
  sw.rotation.y = -0.34
  g.add(sw)
  // Radio waves leaving the mast.
  for (const [r, s] of [[0.42, 1], [0.66, 1], [0.9, 1]]) for (const side of [0, 1]) {
    const arc = mesh(new THREE.TorusGeometry(r, 0.03, 12, 40, 1.1), au, -0.85, 1.72, 0)
    arc.rotation.z = side * Math.PI - 0.55
    arc.scale.setScalar(s)
    g.add(arc)
  }
  g.position.set(0.02, -0.12, 0)
  g.scale.setScalar(0.86)
  return g
}

/* ---------- phone with its screen design lifting off ---------- */

export function cardDesign() {
  const g = new THREE.Group()
  const au = M.gold(), teal = lacquer('#0e6f69'), cream = lacquer('#f1e4c4'), gold = lacquer('#efa844'), red = lacquer('#d3502c')
  const p = new THREE.Group()
  p.add(mesh(slab(roundedRect(1.62, 3.05, 0.26), 0.14, 0.04, 5, 32), au, 0, 0, -0.16))
  p.add(mesh(slab(roundedRect(1.5, 2.93, 0.21), 0.02, 0.012, 3, 32), lacquer('#04302f', 0.2), 0, 0, 0.02))
  const grid = mat({ color: '#2c7f78', roughness: 0.5 })
  for (let i = -3; i <= 3; i++) p.add(mesh(new THREE.BoxGeometry(0.006, 2.7, 0.004), grid, i * 0.2, 0, 0.055))
  for (let i = -6; i <= 6; i++) p.add(mesh(new THREE.BoxGeometry(1.36, 0.006, 0.004), grid, 0, i * 0.21, 0.055))
  const card = (w, h, m, x, y, z, r = 0.07) => p.add(mesh(slab(roundedRect(w, h, r), 0.05, 0.014, 3, 14), m, x, y, z))
  card(1.24, 0.17, cream, 0, 1.17, 0.28, 0.08)
  card(0.17, 0.09, teal, -0.5, 1.17, 0.36, 0.04)
  card(1.34, 0.98, cream, 0, 0.45, 0.62)
  // Picture symbol: hills and a sun.
  const hill = (x, w, h, m, z) => { const s = new THREE.Shape(); s.moveTo(x - w / 2, 0); s.lineTo(x, h); s.lineTo(x + w / 2, 0); s.closePath(); p.add(mesh(slab(s, 0.02, 0.012, 2, 4), m, 0, 0.08, z)) }
  hill(-0.2, 0.72, 0.5, teal, 0.71); hill(0.26, 0.6, 0.34, lacquer('#3b978d'), 0.74)
  p.add(mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.04, 32).rotateX(Math.PI / 2), gold, 0.42, 0.72, 0.71))
  card(0.6, 0.42, teal, -0.36, -0.42, 0.4); card(0.6, 0.42, gold, 0.36, -0.42, 0.54)
  for (const [x, z] of [[-0.36, 0.49], [0.36, 0.63]]) { card(0.38, 0.05, cream, x, -0.36, z, 0.025); card(0.24, 0.05, cream, x - 0.07, -0.48, z, 0.025) }
  card(1.3, 0.07, cream, 0, -0.82, 0.22, 0.035); card(0.9, 0.07, cream, -0.2, -0.96, 0.22, 0.035)
  card(1.1, 0.26, red, 0, -1.22, 0.5, 0.13); card(0.46, 0.06, cream, 0, -1.22, 0.59, 0.03)
  p.rotation.set(-0.5, -0.62, 0.1)
  p.scale.setScalar(0.98)
  p.position.set(-0.35, 0.02, 0)
  g.add(p)
  // Drawing pen.
  const pen = new THREE.Group()
  pen.add(mesh(new THREE.CylinderGeometry(0.095, 0.095, 1.7, 40), cream, 0, 0.1, 0))
  pen.add(mesh(new THREE.CylinderGeometry(0.097, 0.097, 0.1, 40), au, 0, -0.76, 0), mesh(new THREE.CylinderGeometry(0.097, 0.097, 0.07, 40), au, 0, 0.82, 0))
  pen.add(mesh(new THREE.CylinderGeometry(0.095, 0.022, 0.32, 40), teal, 0, -0.97, 0), mesh(new THREE.CylinderGeometry(0.02, 0.008, 0.07, 20), dark(), 0, -1.16, 0))
  pen.add(mesh(new THREE.SphereGeometry(0.095, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), cream, 0, 0.95, 0))
  pen.position.set(1.42, 0.12, 0.9)
  pen.rotation.set(0.3, 0, -0.52)
  g.add(pen)
  return g
}
const dark = () => M.black()

/* ---------- graduation cap whose top is a processor ---------- */

export function cardDegree() {
  const g = new THREE.Group()
  const au = M.gold(), teal = lacquer('#0b5450')
  const cap = new THREE.Group() // up is +Y
  const face = paint(512, 512, (c, w, h) => {
    c.fillStyle = '#131617'; c.fillRect(0, 0, w, h)
    c.strokeStyle = '#d9a04a'; c.lineWidth = 5
    for (let i = 0; i < 7; i++) for (let s = 0; s < 4; s++) {
      c.save(); c.translate(w / 2, h / 2); c.rotate((s * Math.PI) / 2)
      const x = (i - 3) * 56
      c.beginPath(); c.moveTo(x, -h / 2); c.lineTo(x, -185 + Math.abs(i - 3) * 12); c.lineTo(x * 0.55, -140); c.lineTo(x * 0.55, -92); c.stroke()
      c.restore()
    }
    c.fillStyle = '#d9a04a'; c.fillRect(w / 2 - 92, h / 2 - 92, 184, 184)
    c.fillStyle = '#131617'; c.fillRect(w / 2 - 82, h / 2 - 82, 164, 164)
  })
  const top = new THREE.Group() // drawn facing +Z, then laid flat
  top.add(mesh(slab(roundedRect(2.3, 2.3, 0.07), 0.12, 0.04), M.black(), 0, 0, -0.06))
  top.add(mesh(new THREE.PlaneGeometry(2.2, 2.2), mat({ map: face, roughness: 0.42, clearcoat: 0.3 }), 0, 0, 0.1015))
  for (let s = 0; s < 4; s++) {
    const side = new THREE.Group()
    for (let i = 0; i < 13; i++) {
      const x = (i - 6) * 0.165
      side.add(mesh(new THREE.BoxGeometry(0.085, 0.16, 0.03), au, x, 1.26, 0), mesh(new THREE.BoxGeometry(0.085, 0.03, 0.17), au, x, 1.33, -0.08))
    }
    side.rotation.z = (s * Math.PI) / 2
    top.add(side)
  }
  top.rotation.x = -Math.PI / 2
  top.position.y = 0.42
  cap.add(top)
  cap.add(mesh(new THREE.CylinderGeometry(0.78, 0.86, 0.62, 72), teal, 0, 0.03, 0))
  cap.add(mesh(new THREE.TorusGeometry(0.862, 0.035, 14, 72).rotateX(Math.PI / 2), au, 0, -0.27, 0))
  // Tassel made from a bundle of copper wire.
  const cu = M.copper()
  cap.add(mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.07, 32), au, 0, 0.56, 0))
  cap.add(tube([V(0, 0.6, 0), V(0.5, 0.58, 0.42), V(1.0, 0.57, 0.86), V(1.26, 0.52, 1.08), V(1.34, 0.3, 1.16), V(1.35, -0.12, 1.17)], 0.032, au, 120, 12))
  cap.add(mesh(new THREE.CylinderGeometry(0.075, 0.09, 0.17, 24), au, 1.35, -0.18, 1.17))
  for (let i = 0; i < 26; i++) {
    const a = i * 2.4, r = 0.075 * Math.sqrt(i / 26)
    cap.add(tube([V(1.35 + Math.cos(a) * r, -0.24, 1.17 + Math.sin(a) * r), V(1.35 + Math.cos(a) * r * 1.5, -0.5, 1.17 + Math.sin(a) * r * 1.5), V(1.35 + Math.cos(a) * r * 2, -0.78 - (i % 3) * 0.03, 1.17 + Math.sin(a) * r * 2)], 0.017, cu, 16, 7))
  }
  cap.rotation.set(0.06, 0.62, -0.14)
  cap.position.set(-0.12, 0.0, 0)
  cap.scale.setScalar(1.02)
  g.add(cap)
  return g
}

/* ---------- school books and calculator ---------- */

export function cardSchool() {
  const g = new THREE.Group()
  const au = M.gold(), paper = mat({ color: '#efe4cb', roughness: 0.8 })
  const pages = paint(64, 256, (c, w, h) => { for (let y = 0; y < h; y += 4) { c.fillStyle = y % 8 ? '#f3ead4' : '#cdbd98'; c.fillRect(0, y, w, 4) } })
  const pageMat = mat({ map: pages, roughness: 0.85 })
  const book = (w, d, h, colour, y, turn, x = 0) => {
    const b = new THREE.Group(), m = lacquer(colour, 0.42)
    b.add(mesh(new THREE.BoxGeometry(w, 0.055, d), m, 0, h / 2 - 0.028, 0), mesh(new THREE.BoxGeometry(w, 0.055, d), m, 0, -h / 2 + 0.028, 0))
    const spine = mesh(new THREE.CylinderGeometry(h / 2, h / 2, w, 40), m, 0, 0, d / 2)
    spine.rotation.set(0, 0, Math.PI / 2)
    spine.scale.set(1, 1, 0.5)
    b.add(spine)
    b.add(mesh(new THREE.BoxGeometry(w - 0.12, h - 0.11, d - 0.08), pageMat, 0, 0, 0))
    for (const s of [-1, 1]) for (const k of [0.4, 0.33]) {
      const band = mesh(new THREE.TorusGeometry(1, 0.03, 8, 48), au, s * w * k, 0, d / 2)
      band.rotation.y = Math.PI / 2
      band.scale.set(h / 4 + 0.004, h / 2 + 0.004, 0.6)
      b.add(band)
    }
    b.position.set(x, y, 0)
    b.rotation.y = turn
    g.add(b)
  }
  book(3.0, 1.9, 0.5, '#0b5450', -1.15, 0.24)
  book(2.7, 1.75, 0.42, '#efa844', -0.69, -0.12, 0.05)
  book(2.5, 1.65, 0.46, '#f1e4c4', -0.25, 0.32, -0.05)
  const calc = new THREE.Group()
  calc.add(mesh(slab(roundedRect(1.05, 1.5, 0.12), 0.13, 0.03, 4, 16), M.black(), 0, 0, -0.08))
  const lcd = paint(512, 160, (c, w, h) => { c.fillStyle = '#b9cfa6'; c.fillRect(0, 0, w, h); c.fillStyle = '#1c2a1c'; c.font = '700 132px "Barlow Condensed"'; c.textAlign = 'right'; c.textBaseline = 'middle'; c.fillText('2023', w - 26, h / 2 + 8) })
  calc.add(mesh(slab(roundedRect(0.88, 0.32, 0.04), 0.02, 0.01), au, 0, 0.5, 0.07), mesh(new THREE.PlaneGeometry(0.8, 0.25), mat({ map: lcd, roughness: 0.3 }), 0, 0.5, 0.102))
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) calc.add(mesh(slab(roundedRect(0.16, 0.14, 0.035), 0.045, 0.014, 2, 8), lacquer(c === 3 ? '#efa844' : r ? '#ead9b4' : '#0e6f69'), -0.33 + c * 0.22, 0.16 - r * 0.21, 0.07))
  calc.position.set(-0.3, 0.82, 0.18)
  calc.rotation.set(-0.3, 0.28, 0.14)
  g.add(calc)
  // Pencil resting against the pile.
  const pencil = new THREE.Group()
  pencil.add(mesh(new THREE.CylinderGeometry(0.085, 0.085, 1.75, 6), lacquer('#c8321c'), 0, 0, 0))
  pencil.add(mesh(new THREE.CylinderGeometry(0.083, 0.018, 0.25, 24), mat({ color: '#e0b987', roughness: 0.7 }), 0, -1.0, 0), mesh(new THREE.CylinderGeometry(0.022, 0.004, 0.07, 16), M.black(), 0, -1.13, 0))
  pencil.add(mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.14, 32), au, 0, 0.93, 0), mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.12, 32), lacquer('#d98a7a', 0.7), 0, 1.05, 0))
  pencil.rotation.set(-0.25, 0, -0.5)
  pencil.position.set(1.02, 0.72, 0.1)
  g.add(pencil)
  g.scale.setScalar(0.93)
  g.position.y = 0.02
  return g
}

/* ---------- single parts that drift round the operator ---------- */

const single = (part, scale, r) => () => {
  const o = part()
  o.scale.setScalar(scale)
  o.rotation.set(...r)
  return o
}
export const partResistor = single(() => resistor(['#7a3a12', '#111', '#c2281c', '#d9a02b']), 2.15, [0.5, 0.55, 0.65])
export const partLed = single(() => led('#e3261a'), 2.7, [0.35, 0.5, 0.9])
export const partCapacitor = single(() => capacitor('#0e5f5b'), 2.6, [0.5, -0.6, 0.85])
export const partCoil = single(() => coil(), 3.6, [-0.55, 0.5, 0.2])
export const partDisc = single(() => discCap('#efa21f'), 3.3, [0.15, 0.5, -0.45])
