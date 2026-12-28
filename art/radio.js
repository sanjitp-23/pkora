import * as THREE from 'three/webgpu'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { M, mat, roundedRect, slab, mesh, disc, knurl, paint, dome } from './lib.js'

const FRONT = 0.85
export const KNOB = { x: 1.2, y: 1.86, r: 0.5 }

function screenTexture() {
  return paint(1024, 480, (g, w, h) => {
    g.fillStyle = '#150b02'
    g.fillRect(0, 0, w, h)
    g.strokeStyle = 'rgba(255,170,60,.10)'
    g.lineWidth = 2
    for (let x = 0; x < w; x += 40) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke() }
    for (let y = 0; y < h; y += 40) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke() }
    g.fillStyle = g.strokeStyle = '#ffb545'
    g.font = '700 46px "Barlow Condensed"'
    g.fillText('CH 01', 48, 78)
    g.textAlign = 'right'
    g.fillText('ON AIR', w - 118, 78)
    g.beginPath(); g.arc(w - 78, 62, 17, 0, 7); g.fill()
    g.textAlign = 'left'
    g.font = '700 168px "Barlow Condensed"'
    g.fillText('433.92', 44, 246)
    g.font = '700 60px "Barlow Condensed"'
    g.fillText('MHz', 480, 246)
    for (let i = 0; i < 6; i++) g.fillRect(w - 250 + i * 34, 246 - 22 * (i + 1), 22, 22 * (i + 1))
    g.lineWidth = 9
    g.lineJoin = 'round'
    g.beginPath()
    for (let x = 40; x <= w - 40; x += 2) {
      const t = (x - 40) / (w - 80)
      const y = 366 + Math.sin(t * Math.PI * 44) * 66 * (0.28 + 0.72 * Math.pow(Math.sin(t * Math.PI * 3), 2))
      g[x === 40 ? 'moveTo' : 'lineTo'](x, y)
    }
    g.stroke()
  })
}

function screw(x, y) {
  const g = new THREE.Group()
  g.add(disc(0.09, 0.1, 0.05, M.gold(), 0, 0, 0, 32))
  g.add(mesh(new THREE.BoxGeometry(0.13, 0.022, 0.02), M.black(), 0, 0, 0.024))
  g.position.set(x, y, FRONT + 0.05)
  g.rotation.z = x * 2 + y
  return g
}

export function knob() {
  const g = new THREE.Group()
  const { r } = KNOB
  g.add(mesh(slab(knurl(r, 56, 0.028), 0.3, 0.025, 3), M.gold()))
  g.add(disc(r * 0.8, r * 0.84, 0.05, M.goldBrushed(), 0, 0, 0.345))
  const rings = M.gold()
  for (const k of [0.34, 0.52, 0.7]) g.add(mesh(new THREE.TorusGeometry(r * k, 0.006, 8, 72), rings, 0, 0, 0.37))
  g.add(mesh(slab(roundedRect(0.06, 0.24, 0.03), 0.01, 0.006), mat({ color: '#04302f', roughness: 0.4 }), 0, r * 0.52, 0.365))
  g.position.set(KNOB.x, KNOB.y, FRONT + 0.06)
  return g
}

export function radio({ withKnob = false } = {}) {
  const g = new THREE.Group()
  const cream = M.cream(), gold = M.gold(), black = M.black()

  // Shell: two halves with a gold seam between them.
  const shell = mesh(new RoundedBoxGeometry(4.3, 7.1, 1.7, 10, 0.42), cream, 0, -0.65, 0)
  g.add(shell)
  g.add(mesh(slab(roundedRect(4.33, 7.13, 0.44), 0.05, 0.015), gold, 0, -0.65, -0.12))

  // Raised front plate with a gold edge.
  g.add(mesh(slab(roundedRect(3.92, 6.66, 0.3), 0.02, 0.025), gold, 0, -0.65, FRONT - 0.03))
  g.add(mesh(slab(roundedRect(3.84, 6.58, 0.27), 0.04, 0.03), cream, 0, -0.65, FRONT - 0.02))

  // Display.
  const dx = -0.62, dy = 1.86
  g.add(mesh(slab(roundedRect(2.42, 1.2, 0.14), 0.05, 0.03), gold, dx, dy, FRONT + 0.01))
  g.add(mesh(slab(roundedRect(2.32, 1.1, 0.1), 0.05, 0.02), black, dx, dy, FRONT + 0.03))
  const tex = screenTexture()
  const screen = mat({ color: '#050302', emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 1.5, roughness: 0.07, clearcoat: 1, clearcoatRoughness: 0.03 })
  g.add(mesh(new THREE.PlaneGeometry(2.2, 1.0), screen, dx, dy, FRONT + 0.103))

  // Tuning dial: printed scale, socket and (separately) the knob.
  g.add(disc(0.585, 0.6, 0.05, black, KNOB.x, KNOB.y, FRONT + 0.04))
  const ink = mat({ color: '#04302f', roughness: 0.6 })
  for (let i = 0; i <= 24; i++) {
    const a = THREE.MathUtils.degToRad(225 - i * 11.25)
    const long = i % 6 === 0
    const t = mesh(new THREE.BoxGeometry(long ? 0.09 : 0.05, long ? 0.024 : 0.014, 0.006), ink,
      KNOB.x + Math.cos(a) * 0.665, KNOB.y + Math.sin(a) * 0.665, FRONT + 0.052)
    t.rotation.z = a
    g.add(t)
  }
  if (withKnob) g.add(knob())

  // Speaker grille: a real perforated plate over a dark cavity.
  const gw = 3.44, gh = 2.86, gy = -0.36
  const plate = roundedRect(gw, gh, 0.2)
  const pitch = 0.142
  for (let row = 0; row * pitch * 0.87 < gh - 0.3; row++) {
    for (let x = -gw / 2 + 0.17 + (row % 2) * pitch / 2; x < gw / 2 - 0.13; x += pitch) {
      const y = -gh / 2 + 0.17 + row * pitch * 0.87
      const hole = new THREE.Path()
      hole.absarc(x, y, 0.05, 0, Math.PI * 2, true)
      plate.holes.push(hole)
    }
  }
  g.add(mesh(slab(roundedRect(gw + 0.12, gh + 0.12, 0.24), 0.02, 0.03), gold, 0, gy, FRONT + 0.02))
  g.add(mesh(new THREE.PlaneGeometry(gw - 0.1, gh - 0.1), mat({ color: '#0a0603', roughness: 1 }), 0, gy, FRONT + 0.073))
  g.add(mesh(dome(new THREE.ExtrudeGeometry(plate, { depth: 0.05, bevelEnabled: false, curveSegments: 7 }), gw, gh, 0.3), M.goldBrushed(), 0, gy, FRONT + 0.085))

  // Lower keys and name plate (seen in the contact section).
  for (let i = 0; i < 3; i++) {
    g.add(mesh(slab(roundedRect(0.92, 0.42, 0.14), 0.1, 0.04), i === 1 ? gold : black, (i - 1) * 1.16, -2.36, FRONT + 0.02))
  }
  const label = paint(1024, 200, (c, w, h) => {
    c.fillStyle = '#e8cf9c'; c.fillRect(0, 0, w, h)
    c.fillStyle = '#04302f'; c.font = '700 120px "Barlow Condensed"'; c.textAlign = 'center'
    c.letterSpacing = '26px'; c.fillText('PK · 2027', w / 2, 142)
  })
  g.add(mesh(new THREE.PlaneGeometry(2.2, 0.43), mat({ map: label, roughness: 0.42, clearcoat: 0.55 }), 0, -3.2, FRONT + 0.0515))

  for (const x of [-1.72, 1.72]) g.add(screw(x, -3.7))

  // Push-to-talk key on the side.
  const ptt = mesh(new RoundedBoxGeometry(0.22, 1.5, 0.7, 6, 0.1), gold, -2.2, 1.1, 0)
  g.add(ptt)

  // Top: volume knob, channel knob, light.
  const top = 2.9
  const upright = (r, h, teeth, m, x) => {
    const k = mesh(slab(knurl(r, teeth, 0.022), h, 0.03, 3), m, x, top, 0.1)
    k.rotation.x = -Math.PI / 2
    g.add(mesh(new THREE.CylinderGeometry(r * 0.8, r * 0.8, 0.1, 40), black, x, top, 0.1), k)
    k.position.y = top + 0.04
    const cap = mesh(new THREE.CylinderGeometry(r * 0.78, r * 0.8, 0.03, 48), M.goldBrushed(), x, top + 0.04 + h + 0.04, 0.1)
    g.add(cap)
  }
  upright(0.42, 0.46, 44, gold, 1.3)
  upright(0.3, 0.3, 32, black, 0.3)
  g.add(mesh(new THREE.CylinderGeometry(0.14, 0.15, 0.1, 32), gold, -0.5, top + 0.03, 0.1))
  g.add(mesh(new THREE.SphereGeometry(0.105, 32, 20), mat({ color: '#e02a08', emissive: '#ff2a00', emissiveIntensity: 0.7, roughness: 0.15, clearcoat: 1 }), -0.5, top + 0.08, 0.1))

  // Telescopic antenna, leaning like the straw.
  const ant = new THREE.Group()
  const steel = M.steel()
  const piece = (r1, r2, y, h, m) => ant.add(mesh(new THREE.CylinderGeometry(r1, r2, h, 40), m, 0, y + h / 2, 0))
  piece(0.24, 0.27, 0, 0.12, gold)
  for (let i = 0; i < 4; i++) piece(0.2, 0.2, 0.13 + i * 0.07, 0.05, black)
  piece(0.17, 0.2, 0.4, 0.08, gold)
  piece(0.125, 0.125, 0.46, 0.5, steel)
  piece(0.14, 0.14, 0.94, 0.05, gold)
  piece(0.095, 0.095, 0.98, 0.45, steel)
  piece(0.11, 0.11, 1.41, 0.045, gold)
  piece(0.066, 0.066, 1.45, 0.4, steel)
  ant.add(mesh(new THREE.SphereGeometry(0.115, 32, 24), gold, 0, 1.92, 0))
  ant.position.set(-1.52, top - 0.05, 0.1)
  ant.rotation.z = THREE.MathUtils.degToRad(22)
  g.add(ant)
  return g
}
