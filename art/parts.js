import * as THREE from 'three/webgpu'
import RAPIER from '@dimforge/rapier3d-compat'
import { M, mat, seeded, roundedRect, slab, mesh, paint, tube } from './lib.js'

const V = (x, y, z = 0) => new THREE.Vector3(x, y, z)
const shared = {}
const once = (key, make) => (shared[key] ??= make())
const paintMat = (color) => once('p' + color, () => mat({ color, roughness: 0.34, clearcoat: 0.6, clearcoatRoughness: 0.2 }))
const steel = () => once('steel', M.steel)
const gold = () => once('gold', M.gold)
const black = () => once('black', M.black)
const wireGeo = (l) => once('w' + l, () => new THREE.CylinderGeometry(0.018, 0.018, l, 8))

/* ---------- small components, each lying along X ---------- */

export function resistor(bands, body = '#d9b27c') {
  const g = new THREE.Group()
  const prof = once('rprof', () => new THREE.LatheGeometry(
    [[0, -0.29], [0.075, -0.285], [0.115, -0.25], [0.12, -0.19], [0.092, -0.14], [0.092, 0.14], [0.12, 0.19], [0.115, 0.25], [0.075, 0.285], [0, 0.29]]
      .map(([x, y]) => new THREE.Vector2(x, y)), 28))
  g.add(mesh(prof, paintMat(body)))
  bands.forEach((c, i) => {
    const b = new THREE.CylinderGeometry(0.0945, 0.0945, 0.032, 28, 1, true)
    g.add(mesh(b, paintMat(c), 0, [-0.1, -0.04, 0.02, 0.1][i], 0))
  })
  g.add(mesh(wireGeo(1.15), steel()))
  g.rotation.z = Math.PI / 2
  return wrap(g)
}

export function capacitor(color = '#0e5f5b', h = 0.52, r = 0.17) {
  const g = new THREE.Group()
  g.add(mesh(new THREE.LatheGeometry([[0, 0], [r * 0.94, 0], [r, 0.03], [r, 0.07], [r * 0.93, 0.09], [r, 0.12], [r, h - 0.02], [r * 0.9, h]].map(([x, y]) => new THREE.Vector2(x, y - h / 2)), 32), paintMat(color)))
  g.add(mesh(new THREE.CylinderGeometry(r * 0.88, r * 0.88, 0.012, 32), steel(), 0, h / 2 + 0.002, 0))
  g.add(mesh(new THREE.CylinderGeometry(r + 0.002, r + 0.002, h * 0.7, 10, 1, true, 0, 0.7), paintMat('#ecd9b2'), 0, 0.03, 0))
  for (const x of [-0.06, 0.06]) g.add(mesh(wireGeo(0.4), steel(), x, -h / 2 - 0.2, 0))
  g.rotation.z = Math.PI / 2
  return wrap(g)
}

export function led(color) {
  const g = new THREE.Group()
  const lens = once('led' + color, () => mat({ color, roughness: 0.08, clearcoat: 1, emissive: color, emissiveIntensity: 0.22 }))
  g.add(mesh(new THREE.CapsuleGeometry(0.135, 0.17, 12, 28), lens, 0, 0.05, 0))
  g.add(mesh(new THREE.CylinderGeometry(0.165, 0.165, 0.05, 32), lens, 0, -0.15, 0))
  g.add(mesh(wireGeo(0.62), steel(), -0.055, -0.46, 0), mesh(wireGeo(0.5), steel(), 0.055, -0.4, 0))
  g.rotation.z = Math.PI / 2
  return wrap(g)
}

export function discCap(color = '#d9772b') {
  const g = new THREE.Group()
  const s = mesh(new THREE.SphereGeometry(0.2, 28, 18), paintMat(color))
  s.scale.set(1, 1, 0.38)
  g.add(s)
  for (const x of [-0.08, 0.08]) g.add(mesh(wireGeo(0.45), steel(), x, -0.36, 0))
  return wrap(g)
}

export function coil() {
  const g = new THREE.Group()
  g.add(mesh(new THREE.TorusGeometry(0.21, 0.075, 14, 36), paintMat('#12383a')))
  const cu = once('cu', M.copper)
  const pts = []
  for (let i = 0; i <= 22 * 10; i++) {
    const a = (i / 220) * Math.PI * 1.75, b = (i / 10) * Math.PI * 2, r = 0.21 + Math.cos(b) * 0.1
    pts.push(V(Math.cos(a) * r, Math.sin(a) * r, Math.sin(b) * 0.1))
  }
  g.add(tube(pts, 0.018, cu, 420, 6))
  return wrap(g)
}

export function smallChip() {
  const g = new THREE.Group()
  g.add(mesh(slab(roundedRect(0.6, 0.34, 0.03), 0.1, 0.015, 2, 6), black(), 0, 0, -0.05))
  g.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.005, 16).rotateX(Math.PI / 2), paintMat('#ecd9b2'), -0.22, -0.09, 0.067))
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) {
    const x = -0.22 + i * 0.11
    g.add(mesh(new THREE.BoxGeometry(0.05, 0.07, 0.02), gold(), x, s * 0.21, 0))
    g.add(mesh(new THREE.BoxGeometry(0.04, 0.02, 0.18), gold(), x, s * 0.245, -0.08))
  }
  return wrap(g)
}

function wrap(inner) {
  const g = new THREE.Group()
  g.add(inner)
  return g
}

/* ---------- the three falling chips ---------- */

function legs(g, n, pitch, y, len, material) {
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) {
    const x = (i - (n - 1) / 2) * pitch
    g.add(mesh(new THREE.BoxGeometry(pitch * 0.52, 0.1, 0.03), material, x, s * (y + 0.03), 0))
    g.add(mesh(new THREE.BoxGeometry(pitch * 0.52, 0.03, len * 0.45), material, x, s * (y + 0.075), -len * 0.21))
    g.add(mesh(new THREE.BoxGeometry(pitch * 0.26, 0.03, len * 0.6), material, x, s * (y + 0.075), -len * 0.68))
  }
}

/** White ceramic processor with a gold lid. */
export function chipCeramic() {
  const g = new THREE.Group()
  const w = M.ceramic(), au = M.gold()
  g.add(mesh(slab(roundedRect(2.1, 0.84, 0.03), 0.13, 0.02), w, 0, 0, -0.08))
  g.add(mesh(slab(roundedRect(0.76, 0.66, 0.02), 0.03, 0.008), au, 0, 0, 0.07))
  g.add(mesh(slab(roundedRect(0.6, 0.5, 0.05), 0.02, 0.01), M.goldBrushed(), 0, 0, 0.11))
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) {
    const x = (i - 4) * 0.22
    if (Math.abs(x) < 0.4) continue
    g.add(mesh(new THREE.BoxGeometry(0.03, 0.2, 0.004), au, x, s * 0.31, 0.073))
    g.add(mesh(new THREE.BoxGeometry(Math.abs(x) - 0.38, 0.018, 0.004), au, Math.sign(x) * (Math.abs(x) + 0.38) / 2, s * (0.21 - Math.abs(i - 4) * 0.035), 0.073))
  }
  g.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.01, 24).rotateX(Math.PI / 2), au, -0.95, -0.02, 0.073))
  legs(g, 9, 0.22, 0.42, 0.42, au)
  g.rotation.set(-0.5, 0.5, 0.42)
  return g
}

/** Black microcontroller with gold pins on all four sides. */
export function chipBlack() {
  const g = new THREE.Group()
  const au = M.gold()
  const text = paint(512, 512, (c, w, h) => {
    c.fillStyle = '#131617'; c.fillRect(0, 0, w, h)
    c.fillStyle = '#c9c2b0'; c.font = '700 96px "Barlow Condensed"'; c.textAlign = 'center'
    c.fillText('PREM K', w / 2, 220)
    c.font = '700 58px "Barlow Condensed"'
    c.fillText('ECE · 2027', w / 2, 300)
    c.beginPath(); c.arc(74, 438, 22, 0, 7); c.fill()
  })
  g.add(mesh(slab(roundedRect(1.36, 1.36, 0.05), 0.12, 0.035), M.black(), 0, 0, -0.07))
  g.add(mesh(new THREE.PlaneGeometry(1.24, 1.24), mat({ map: text, roughness: 0.55 }), 0, 0, 0.0865))
  for (let side = 0; side < 4; side++) {
    const s = new THREE.Group()
    for (let i = 0; i < 12; i++) {
      const x = (i - 5.5) * 0.102
      s.add(mesh(new THREE.BoxGeometry(0.055, 0.14, 0.022), au, x, 0.76, 0))
      s.add(mesh(new THREE.BoxGeometry(0.055, 0.022, 0.13), au, x, 0.825, -0.06))
      s.add(mesh(new THREE.BoxGeometry(0.055, 0.12, 0.022), au, x, 0.88, -0.12))
    }
    s.rotation.z = (side * Math.PI) / 2
    g.add(s)
  }
  g.rotation.set(-0.62, -0.5, -0.32)
  return g
}

/** Small square chip with a full gold cap and pins underneath. */
export function chipGold() {
  const g = new THREE.Group()
  const au = M.gold()
  g.add(mesh(slab(roundedRect(1.5, 1.5, 0.08), 0.14, 0.03), M.ceramic(), 0, 0, -0.07))
  g.add(mesh(slab(roundedRect(1.02, 1.02, 0.05), 0.07, 0.03), au, 0, 0, 0.09))
  g.add(mesh(slab(roundedRect(0.78, 0.78, 0.04), 0.02, 0.012), M.goldBrushed(), 0, 0, 0.19))
  const wave = []
  for (let i = 0; i <= 60; i++) wave.push(V(-0.28 + (i / 60) * 0.56, Math.sin((i / 60) * Math.PI * 6) * 0.13, 0.225))
  g.add(tube(wave, 0.014, mat({ color: '#04302f', roughness: 0.4 }), 160, 8))
  for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) {
    if (i > 1 && i < 7 && j > 1 && j < 7) continue
    g.add(mesh(new THREE.CylinderGeometry(0.025, 0.02, 0.26, 10).rotateX(Math.PI / 2), au, (i - 4) * 0.165, (j - 4) * 0.165, -0.22))
  }
  g.rotation.set(-0.5, 0.62, 0.28)
  return g
}

const BANDS = [['#7a3a12', '#111', '#c2281c', '#d9a02b'], ['#c9a21a', '#6c2a8c', '#111', '#d9a02b'], ['#1d6b3a', '#1f4fa0', '#7a3a12', '#d9a02b'], ['#c2281c', '#c2281c', '#d9772b', '#d9a02b']]
export function anyPart(rnd) {
  const k = rnd()
  if (k < 0.36) return { o: resistor(BANDS[Math.floor(rnd() * 4)], rnd() < 0.3 ? '#4f9fae' : '#d9b27c'), c: ['x', 0.29, 0.12] }
  if (k < 0.56) return { o: led(['#e3261a', '#f0a21a', '#1fa35a', '#e3261a'][Math.floor(rnd() * 4)]), c: ['x', 0.2, 0.16] }
  if (k < 0.74) return { o: capacitor(rnd() < 0.5 ? '#0e5f5b' : '#15191b'), c: ['x', 0.26, 0.17] }
  if (k < 0.86) return { o: discCap(rnd() < 0.5 ? '#d9772b' : '#c9a21a'), c: ['b', 0.2, 0.2, 0.08] }
  if (k < 0.94) return { o: smallChip(), c: ['b', 0.32, 0.25, 0.09] }
  return { o: coil(), c: ['b', 0.29, 0.29, 0.1] }
}

/* ---------- tipped-over parts tin ---------- */

export async function partsTin() {
  await RAPIER.init()
  const g = new THREE.Group()
  const floor = -1.25, R = 1.2, L = 3.1
  const axis = V(-0.86, 0.05, 0.5).normalize() // the way the opening faces
  const mouth = V(-0.55, floor + R + 0.03, -0.2)
  const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), axis)
  const tin = new THREE.Group()
  const label = paint(2048, 768, (c, w, h) => {
    c.fillStyle = '#e8cf9c'; c.fillRect(0, 0, w, h)
    c.fillStyle = '#0b4a48'; c.fillRect(0, h * 0.2, w, h * 0.6)
    c.fillStyle = '#efa844'; c.fillRect(0, h * 0.225, w, 10); c.fillRect(0, h * 0.76, w, 10)
    c.fillStyle = '#f6ead0'; c.font = '700 230px "Barlow Condensed"'; c.textAlign = 'center'; c.textBaseline = 'middle'
    for (let i = 0; i < 3; i++) c.fillText('PARTS', w * (0.21 + i / 3), h * 0.505)
  })
  label.wrapS = THREE.RepeatWrapping
  const wall = mesh(new THREE.CylinderGeometry(R, R, L, 96, 1, true), mat({ map: label, roughness: 0.4, clearcoat: 0.5, clearcoatRoughness: 0.2, side: THREE.DoubleSide }), 0, -L / 2, 0)
  tin.add(wall)
  tin.add(mesh(new THREE.CylinderGeometry(R - 0.03, R - 0.03, L, 96, 1, true), mat({ color: '#c9cbc9', metalness: 1, roughness: 0.35, side: THREE.DoubleSide }), 0, -L / 2, 0))
  const rim = (y, m) => { const t = mesh(new THREE.TorusGeometry(R, 0.055, 16, 96), m, 0, y, 0); t.rotation.x = Math.PI / 2; tin.add(t) }
  rim(0, M.gold()); rim(-0.34, M.tin()); rim(-L, M.gold())
  tin.add(mesh(new THREE.CylinderGeometry(R, R, 0.05, 96), M.tin(), 0, -L, 0))
  tin.position.copy(mouth)
  tin.quaternion.copy(q)
  g.add(tin)

  const world = new RAPIER.World({ x: 0, y: -9.8, z: 0 })
  world.createCollider(RAPIER.ColliderDesc.cuboid(20, 0.5, 20).setTranslation(0, floor - 0.5, 0).setFriction(0.9))
  const N = 28
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2
    const p = V(Math.cos(a) * R, -L / 2, Math.sin(a) * R).applyQuaternion(q).add(mouth)
    const r = q.clone().multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), -a))
    world.createCollider(RAPIER.ColliderDesc.cuboid(0.05, L / 2, R * Math.tan(Math.PI / N) * 1.05).setTranslation(p.x, p.y, p.z).setRotation(r).setFriction(0.8))
  }
  const rnd = seeded(41)
  const items = []
  const drop = (p) => {
    const { o, c } = anyPart(rnd)
    const s = 0.86 + rnd() * 0.3
    o.scale.setScalar(s)
    const rot = new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd() * 6, rnd() * 6, rnd() * 6))
    const body = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(p.x, p.y, p.z).setRotation(rot).setAngularDamping(1.5).setLinearDamping(0.3))
    const shape = c[0] === 'x'
      ? RAPIER.ColliderDesc.cylinder(c[1] * s, c[2] * s).setRotation(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), Math.PI / 2))
      : RAPIER.ColliderDesc.cuboid(c[1] * s, c[2] * s, c[3] * s)
    world.createCollider(shape.setFriction(0.9), body)
    items.push({ o, body })
    g.add(o)
  }
  const step = (n) => { for (let i = 0; i < n; i++) world.step() }
  // Fill the mouth of the tin, then let more pour out in front of it.
  for (let i = 0; i < 95; i++) {
    drop(V((rnd() - 0.5) * 1.1, -0.25 - rnd() * 1.5, (rnd() - 0.5) * 1.1).applyQuaternion(q).add(mouth))
    if (i % 4 === 3) step(14)
  }
  for (let i = 0; i < 74; i++) {
    const t = Math.pow(rnd(), 1.7)
    drop(V(mouth.x - 0.05 - t * 1.75, floor + 1.2 + rnd() * 0.4, mouth.z + 0.4 + (rnd() - 0.5) * (0.9 - t * 0.3)))
    if (i % 3 === 2) step(16)
  }
  step(260)
  for (const { o, body } of items) {
    const p = body.translation()
    // Anything that rolled out of the picture is left out.
    if (p.x < -3.3 || p.x > 0.9 || p.z > 1.25 || p.y < floor) { g.remove(o); continue }
    o.position.copy(body.translation())
    o.quaternion.copy(body.rotation())
  }
  return g
}

/* ---------- copper wire burst ---------- */

export function wireBurst() {
  const g = new THREE.Group()
  const rnd = seeded(12)
  const cu = M.copper(), dark = mat({ color: '#b9501f', metalness: 1, roughness: 0.26 }), cream = paintMat('#ecd9b2'), teal = paintMat('#0e6f69')
  const strand = (start, mid, tip, curl, r, m) => {
    const pts = [...start, ...mid, tip]
    const prev = mid[mid.length - 1]
    const dir = tip.clone().sub(prev).normalize()
    const side = V(-dir.y, dir.x).multiplyScalar(curl.sign)
    const c = tip.clone().addScaledVector(side, curl.r)
    const a0 = Math.atan2(tip.y - c.y, tip.x - c.x)
    if (curl.turns < 0.3) pts.push(tip.clone().addScaledVector(dir, 0.22).addScaledVector(side, 0.5))
    else for (let i = 1; i <= curl.turns * 12; i++) {
      const a = a0 + curl.sign * (i / 12) * Math.PI * 2, k = curl.r * (1 - (i / (curl.turns * 12)) * 0.62)
      pts.push(V(c.x + Math.cos(a) * k, c.y + Math.sin(a) * k, tip.z + i * 0.012))
    }
    g.add(tube(pts, r, m, 260, 12))
    const end = mesh(new THREE.SphereGeometry(r * 1.02, 16, 12), m)
    end.position.copy(pts[pts.length - 1])
    g.add(end)
  }
  const j = (k) => (rnd() - 0.5) * k
  // Main sweep: in from the left, down through a bowl, up to the right.
  for (let i = 0; i < 30; i++) {
    const t = i / 29, z = j(0.7)
    const m = i % 9 === 4 ? cream : i % 11 === 6 ? teal : i % 3 ? cu : dark
    strand(
      [V(-3.9, -0.2 - t * 1.1 + j(0.1), z), V(-2.5, -0.75 - t * 0.75 + j(0.12), z + j(0.2))],
      [V(-0.6 + j(0.3), -1.0 - t * 0.75 + j(0.12), z + j(0.3)), V(0.9 + t * 0.35 + j(0.2), -0.72 - t * 0.6 + j(0.12), z + j(0.3))],
      V(1.35 + t * 1.45 + j(0.7), 1.25 - t * 1.5 + j(1.25), z + j(0.7)),
      { r: 0.1 + rnd() * 0.26, turns: rnd() < 0.72 ? 0 : 0.5 + rnd() * 1.1, sign: rnd() < 0.6 ? -1 : 1 }, 0.034 + rnd() * 0.03, m)
  }
  // Crown: strands thrown up on the left.
  for (let i = 0; i < 17; i++) {
    const t = i / 16, z = j(0.6)
    const m = i % 7 === 3 ? cream : i % 2 ? cu : dark
    strand(
      [V(-3.8, -0.7 + j(0.6), z)],
      [V(-2.3 + t * 0.7, -0.95 + j(0.3), z), V(-1.55 + t * 1.75, -0.1 + j(0.25), z + j(0.3))],
      V(-2.6 + t * 3.1 + j(0.5), 1.45 - Math.abs(t - 0.4) * 1.1 + j(1.3), z + j(0.6)),
      { r: 0.1 + rnd() * 0.22, turns: rnd() < 0.7 ? 0 : 0.5 + rnd(), sign: t < 0.5 ? 1 : -1 }, 0.03 + rnd() * 0.026, m)
  }
  // Loose parts caught in the burst, where the reference has flying beans.
  const fly = (o, x, y, z, s, r) => { o.position.set(x, y, z); o.scale.setScalar(s); o.rotation.set(...r); g.add(o) }
  fly(resistor(BANDS[0]), 1.0, 1.72, 0.6, 1, [0.4, 0.5, -0.7])
  fly(led('#e3261a'), 2.95, 0.72, 0.5, 1.05, [0.2, 0.7, 0.9])
  fly(capacitor('#0e5f5b'), 0.55, 0.42, 0.9, 1.1, [0.5, 0.4, 0.8])
  fly(resistor(BANDS[2], '#4f9fae'), 2.75, -0.95, 0.7, 1.05, [0.3, -0.5, 0.35])
  fly(smallChip(), 1.55, -1.75, 0.7, 1, [-0.7, 0.4, 0.3])
  fly(discCap(), -0.35, -1.78, 0.6, 0.9, [0.2, 0.5, 0.5])
  for (let i = 0; i < 16; i++) g.add(mesh(new THREE.SphereGeometry(0.02 + rnd() * 0.05, 20, 14), cu, -1.2 + rnd() * 4.3, -0.4 + rnd() * 2.4, j(1)))
  return g
}
