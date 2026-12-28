import * as THREE from 'three/webgpu'
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js'
import { M, mat, roundedRect, slab, mesh, paint, tube } from './lib.js'
import { LOGOS } from './logos.js'

const V = (x, y, z = 0) => new THREE.Vector3(x, y, z)
const lacquer = (color, roughness = 0.34) => mat({ color, roughness, clearcoat: 0.6, clearcoatRoughness: 0.2 })
const plate = (w, h, r, d, m, x = 0, y = 0, z = 0, bevel = 0.03) => mesh(slab(roundedRect(w, h, r), d, bevel, 4, 28), m, x, y, z)
const CREAM = '#f1e4c4', TEAL = '#0e5f5b', NIGHT = '#14191b'

/* ---------- a skill: a chip with gold legs and its mark standing proud of the face ---------- */

function chip(face, mark) {
  const g = new THREE.Group(), t = new THREE.Group()
  const au = M.gold()
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
    const y = (i - 1.5) * 0.4
    t.add(plate(0.3, 0.17, 0.05, 0.07, au, s * 0.98, y, -0.12, 0.02))
    t.add(plate(0.09, 0.17, 0.03, 0.3, au, s * 1.1, y, -0.38, 0.015))
  }
  t.add(plate(1.8, 1.8, 0.36, 0.24, lacquer(face), 0, 0, -0.3, 0.07))
  t.add(plate(1.86, 1.86, 0.38, 0.03, au, 0, 0, -0.2, 0.02))
  mark(t)
  t.rotation.set(0.14, -0.3, 0.02)
  g.add(t)
  return g
}
const F = 0.03 // height of the face

/** Raised logo from an outline. "paints" gives a colour for each separate piece. */
function logo(t, d, size, paints, depth = 0.1) {
  const path = new SVGLoader().parse(`<svg viewBox="0 0 24 24"><path d="${d}"/></svg>`).paths[0]
  const g = new THREE.Group()
  SVGLoader.createShapes(path).forEach((s, i) => g.add(mesh(new THREE.ExtrudeGeometry(s, { depth: depth * 24 / size, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.3, bevelSegments: 3, curveSegments: 20 }), paints[i % paints.length])))
  const k = size / 24
  g.scale.set(k, -k, k)
  g.position.set(-size / 2, size / 2, F)
  // Turning the drawing the right way up also turns its faces inside out.
  g.traverse((o) => { if (o.isMesh) { const x = o.geometry.toNonIndexed(), p = x.attributes.position; for (let i = 0; i < p.count; i += 3) { const a = [p.getX(i), p.getY(i), p.getZ(i)]; p.setXYZ(i, p.getX(i + 1), p.getY(i + 1), p.getZ(i + 1)); p.setXYZ(i + 1, ...a) } o.geometry = x; x.computeVertexNormals(); o.material.side = THREE.DoubleSide } })
  t.add(g)
}

export const TILES = {
  python: () => chip(CREAM, (t) => logo(t, LOGOS.python, 1.3, [lacquer('#f2b632'), lacquer('#2f6ea5')])),
  c: () => chip(CREAM, (t) => logo(t, LOGOS.c, 1.32, [lacquer('#2b62a8')])),
  git: () => chip(CREAM, (t) => logo(t, LOGOS.git, 1.32, [lacquer('#e2502c')])),
  github: () => chip(NIGHT, (t) => logo(t, LOGOS.github, 1.32, [lacquer('#f4efe4')])),
  // Not a skill: the LinkedIn link in the contact section, made to match the GitHub chip.
  linkedin: () => chip('#0a66c2', (t) => {
    const w = lacquer('#f4efe4')
    t.add(mesh(new THREE.CylinderGeometry(0.135, 0.135, 0.12, 48).rotateX(Math.PI / 2), w, -0.41, 0.43, F + 0.06))
    t.add(plate(0.22, 0.74, 0.02, 0.1, w, -0.41, -0.14, F, 0.018))
    const n = new THREE.Shape()
    n.moveTo(-0.15, -0.51); n.lineTo(-0.15, 0.23); n.lineTo(0.06, 0.23); n.lineTo(0.06, 0.13)
    n.bezierCurveTo(0.13, 0.22, 0.22, 0.26, 0.32, 0.26); n.bezierCurveTo(0.52, 0.26, 0.62, 0.12, 0.62, -0.1)
    n.lineTo(0.62, -0.51); n.lineTo(0.4, -0.51); n.lineTo(0.4, -0.13); n.bezierCurveTo(0.4, 0.01, 0.34, 0.07, 0.24, 0.07)
    n.bezierCurveTo(0.13, 0.07, 0.07, 0.0, 0.07, -0.13); n.lineTo(0.07, -0.51); n.closePath()
    t.add(mesh(slab(n, 0.1, 0.018, 3, 28), w, -0.02, 0, F))
  }),
  // A cup of coffee, drawn for this site.
  java: () => chip(CREAM, (t) => {
    const blue = lacquer('#2f6ea5'), red = lacquer('#dc4a2a')
    const s = new THREE.Shape()
    s.moveTo(-0.38, 0.0); s.lineTo(0.3, 0.0); s.bezierCurveTo(0.3, -0.3, 0.2, -0.42, 0.06, -0.46); s.lineTo(-0.14, -0.46); s.bezierCurveTo(-0.28, -0.42, -0.38, -0.3, -0.38, 0.0)
    t.add(mesh(slab(s, 0.12, 0.03, 4, 24), blue, 0, 0, F))
    const h = mesh(new THREE.TorusGeometry(0.145, 0.045, 16, 40, 3.6), blue, 0.33, -0.17, F + 0.09); h.rotation.z = -1.75; t.add(h)
    t.add(plate(0.96, 0.09, 0.045, 0.1, blue, -0.03, -0.6, F))
    for (const [x, k] of [[-0.2, 0.85], [0.0, 1.1], [0.2, 0.85]]) t.add(tube([V(x, 0.12, F + 0.08), V(x + 0.09, 0.12 + 0.16 * k, F + 0.08), V(x - 0.05, 0.12 + 0.34 * k, F + 0.08), V(x + 0.05, 0.12 + 0.5 * k, F + 0.08)], 0.045, red, 60, 14))
  }),
  // A stack of discs, the usual sign for a database.
  sql: () => chip(TEAL, (t) => {
    const g = new THREE.Group()
    for (let i = 0; i < 3; i++) {
      const y = (i - 1) * 0.36
      g.add(mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.25, 72), lacquer('#efa844'), 0, y, 0), mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.02, 72), lacquer('#ffd48a'), 0, y + 0.13, 0))
    }
    g.rotation.x = 0.42; g.position.set(0, 0, F + 0.42); g.scale.set(1.08, 1.08, 0.7)
    t.add(g)
  }),
  figma: () => chip(NIGHT, (t) => {
    const r = 0.21, z = F
    const half = (left) => { // rounded on one side only
      const s = new THREE.Shape()
      if (left) { s.moveTo(r, -r); s.lineTo(r, r); s.lineTo(0, r); s.absarc(0, 0, r, Math.PI / 2, Math.PI * 1.5) } else { s.moveTo(-r, r); s.lineTo(-r, -r); s.lineTo(0, -r); s.absarc(0, 0, r, -Math.PI / 2, Math.PI / 2) }
      return s
    }
    const add = (shape, c, x, y) => t.add(mesh(slab(shape, 0.1, 0.018, 3, 28), lacquer(c), x, y, z))
    const o = r * 1.03, u = r * 2.07
    add(half(true), '#ef4d24', -o, u); add(half(false), '#fb6a57', o, u)
    add(half(true), '#9a55f0', -o, 0)
    const dot = new THREE.Shape(); dot.absarc(0, 0, r, 0, Math.PI * 2); add(dot, '#25b3f5', o, 0)
    const foot = new THREE.Shape(); foot.moveTo(r, 0); foot.lineTo(r, r); foot.lineTo(0, r); foot.absarc(0, 0, r, Math.PI / 2, Math.PI * 2); add(foot, '#1fc47a', -o, -u)
  }),
  // A sheet of cells with one row filled in.
  excel: () => chip('#17734a', (t) => {
    const paper = lacquer('#f4efe4'), green = lacquer('#1d8f5c'), gold = lacquer('#efa844')
    t.add(plate(1.22, 1.06, 0.1, 0.06, paper, 0, 0, F))
    for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) t.add(plate(0.33, 0.19, 0.035, 0.04, r === 0 ? green : r === 2 ? gold : lacquer('#cfe3d6'), (c - 1) * 0.375, 0.37 - r * 0.245, F + 0.09, 0.012))
  }),
}

/* ---------- round housings, seen straight on ---------- */

/** A ring from its cross-section, facing the viewer. */
const turned = (pts, m) => mesh(new THREE.LatheGeometry([...pts].reverse().map(([r, z]) => new THREE.Vector2(r, z)), 180).rotateX(Math.PI / 2), m)
const hoop = (r, t, m, z) => mesh(new THREE.TorusGeometry(r, t, 20, 180), m, 0, 0, z)

/** Printed ring on top of a housing. draw(c, angle helper) works in units, centre 0,0. */
function printed(inner, outer, ground, draw, z) {
  const px = 330
  const map = paint(2048, 2048, (c) => {
    c.fillStyle = ground; c.fillRect(0, 0, 2048, 2048)
    c.translate(1024, 1024); c.scale(px, px)
    draw(c)
  })
  const geo = new THREE.RingGeometry(inner, outer, 180, 1), uv = geo.attributes.uv, p = geo.attributes.position
  for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) * px / 2048 + 0.5, p.getY(i) * px / 2048 + 0.5)
  return mesh(geo, mat({ map, roughness: 0.4, clearcoat: 0.5, clearcoatRoughness: 0.25 }), 0, 0, z)
}
const ticks = (c, n, colour, r0, len, every = 0, long = 0) => {
  c.strokeStyle = colour
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, big = every && i % every === 0; c.lineWidth = big ? 0.026 : 0.014; c.beginPath(); c.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); const r = r0 + (big ? long : len); c.lineTo(Math.cos(a) * r, Math.sin(a) * r); c.stroke() }
}
// Along the bottom half letters are turned round, so they read the right way up.
const around = (c, text, r, deg, size, colour, flip = deg > 90 && deg < 270) => {
  c.save(); c.rotate((deg * Math.PI) / 180); c.translate(0, -r); if (flip) c.rotate(Math.PI); c.fillStyle = colour; c.font = `700 ${size}px "Barlow Condensed"`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, 0, 0); c.restore()
}
/** Lettering that follows the ring. */
const curved = (c, text, r, deg, size, colour, gap = 1.12) => {
  c.font = `700 ${size}px "Barlow Condensed"`
  const w = [...text].map((k) => c.measureText(k).width * gap + 0.012), all = w.reduce((a, b) => a + b, 0)
  const flip = deg > 90 && deg < 270
  let at = -all / 2
  ;[...text].forEach((k, i) => { around(c, k, r, deg + (flip ? -1 : 1) * ((at + w[i] / 2) / r) * (180 / Math.PI), size, colour, flip); at += w[i] })
}

const IN = 2.52 // radius of the screen
function housing(colour, ground, draw, extras) {
  const g = new THREE.Group(), au = M.gold(), body = lacquer(colour)
  g.add(turned([[IN + 0.02, -0.3], [IN + 0.02, 0.14], [IN + 0.08, 0.2], [3.0, 0.2], [3.08, 0.17], [3.13, 0.09], [3.14, 0], [3.14, -0.3]], body))
  g.add(printed(IN + 0.1, 2.99, ground, draw, 0.205))
  g.add(hoop(IN + 0.045, 0.052, au, 0.2), hoop(3.03, 0.036, au, 0.19))
  extras?.(g, au)
  return g
}
const screws = (g, m, r, n, from = 45) => {
  for (let i = 0; i < n; i++) {
    const a = ((from + (i * 360) / n) * Math.PI) / 180, s = new THREE.Group()
    s.add(mesh(new THREE.CylinderGeometry(0.105, 0.12, 0.07, 40).rotateX(Math.PI / 2), m, 0, 0, 0))
    const slot = mesh(new THREE.BoxGeometry(0.15, 0.026, 0.02), M.black(), 0, 0, 0.032); slot.rotation.z = a * 1.7; s.add(slot)
    s.position.set(Math.cos(a) * r, Math.sin(a) * r, 0.235); g.add(s)
  }
}
const lamp = (g, deg, c) => { const a = (deg * Math.PI) / 180; g.add(mesh(new THREE.SphereGeometry(0.058, 28, 18), mat({ color: c, emissive: c, emissiveIntensity: 0.8, roughness: 0.25 }), Math.cos(a) * 2.78, Math.sin(a) * 2.78, 0.23)) }

export const HOUSINGS = {
  radar: () => housing('#0a4a43', '#0d5f55', (c) => {
    ticks(c, 72, '#f1e4c4', 2.64, 0.07, 6, 0.13)
    for (let d = 0; d < 360; d += 30) if (d % 90 !== 45) around(c, String(d).padStart(3, '0'), 2.875, d, 0.16, '#ffd48a')
  }, (g, au) => screws(g, au, 2.86, 4)),
  scope: () => housing('#d9c08c', '#ead9b4', (c) => {
    ticks(c, 60, '#0a4a43', 2.64, 0.07, 5, 0.12)
    curved(c, 'OSCILLOSCOPE', 2.87, 0, 0.17, '#0a4a43'); curved(c, 'TIME / DIV', 2.87, 90, 0.15, '#0a4a43'); curved(c, 'VOLTS / DIV', 2.87, 270, 0.15, '#0a4a43'); curved(c, 'CH 1  ·  CH 2', 2.87, 180, 0.15, '#0a4a43')
  }, (g) => {
    const dark = M.black(), au = M.gold()
    for (const d of [45, 135, 225, 315]) {
      const a = (d * Math.PI) / 180, k = new THREE.Group()
      k.add(mesh(new THREE.CylinderGeometry(0.15, 0.17, 0.2, 48).rotateX(Math.PI / 2), dark), mesh(new THREE.TorusGeometry(0.16, 0.018, 12, 60), au, 0, 0, -0.05), mesh(new THREE.BoxGeometry(0.03, 0.13, 0.02), au, 0, 0.06, 0.105))
      k.rotation.z = a; k.position.set(Math.cos(a) * 2.83, Math.sin(a) * 2.83, 0.3); g.add(k)
    }
  }),
  network: () => housing('#0b0f11', '#171d20', (c) => {
    ticks(c, 96, '#54666b', 2.64, 0.05, 8, 0.05)
    curved(c, 'NETWORK MONITOR', 2.85, 0, 0.17, '#ffd48a'); curved(c, 'LINK', 2.85, 90, 0.15, '#f1e4c4'); curved(c, 'ACTIVITY', 2.85, 270, 0.15, '#f1e4c4'); curved(c, 'PORTS 1 - 8', 2.85, 180, 0.15, '#f1e4c4')
  }, (g) => { for (let i = 0; i < 4; i++) for (let k = -1; k <= 1; k++) lamp(g, 45 + i * 90 + k * 6, k ? '#43d38a' : '#f0a21a') }),
  design: () => housing('#b7532f', '#d8734a', (c) => {
    ticks(c, 72, '#fff1dc', 2.64, 0.06, 6, 0.1)
    curved(c, 'WIREFRAME', 2.86, 270, 0.17, '#fff1dc'); curved(c, 'PROTOTYPE', 2.86, 90, 0.17, '#fff1dc'); curved(c, 'DESIGN VIEWER', 2.86, 0, 0.17, '#fff1dc'); curved(c, 'BEFORE / AFTER', 2.86, 180, 0.15, '#fff1dc')
  }, (g) => { ['#f4b544', '#0e7168', '#f1e4c4', '#a9d3c8'].forEach((c, i) => { const a = Math.PI / 4 + (i * Math.PI) / 2; g.add(mesh(new THREE.CylinderGeometry(0.13, 0.14, 0.09, 48).rotateX(Math.PI / 2), lacquer(c), Math.cos(a) * 2.84, Math.sin(a) * 2.84, 0.24)) }) }),
}

/** The round window in the middle of the orbit. Its opening has a radius of 2.0. */
export function porthole() {
  const g = new THREE.Group(), au = M.gold()
  g.add(turned([[2.0, -0.5], [2.0, 0.05], [2.06, 0.14], [2.44, 0.14], [2.52, 0.08], [2.55, 0], [2.55, -0.3]], lacquer('#0a4a43')))
  g.add(hoop(2.05, 0.06, au, 0.13), hoop(2.48, 0.045, au, 0.12))
  for (let i = 0; i < 12; i++) { const a = ((i + 0.5) / 12) * Math.PI * 2; g.add(mesh(new THREE.SphereGeometry(0.085, 32, 20).scale(1, 1, 0.6), au, Math.cos(a) * 2.27, Math.sin(a) * 2.27, 0.16)) }
  return g
}
