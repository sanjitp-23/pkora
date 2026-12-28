import * as THREE from 'three/webgpu'

/** Repeatable random numbers, so every render of a scene comes out the same. */
export function seeded(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** A photo-studio surrounding: soft boxes that give metal and lacquer something to reflect. */
export function studioLight() {
  const W = 512, H = 256
  const data = new Float32Array(W * H * 4)
  const boxes = [
    // direction, half width, half height, warm-to-cool colour, strength
    { d: [-0.75, 0.75, 0.75], w: 0.55, h: 0.46, c: [1, 0.95, 0.87], s: 12 },
    { d: [1, 0.15, 0.35], w: 0.16, h: 0.85, c: [0.92, 0.97, 1], s: 9 },
    { d: [-1, 0.05, -0.1], w: 0.14, h: 0.8, c: [1, 0.93, 0.82], s: 5 },
    { d: [0.15, 1, -0.35], w: 0.8, h: 0.3, c: [1, 1, 1], s: 7 },
    { d: [0.55, -0.1, 1], w: 0.3, h: 0.5, c: [1, 0.93, 0.84], s: 0.8 },
  ].map((b) => {
    const n = new THREE.Vector3(...b.d).normalize()
    const up = Math.abs(n.y) > 0.95 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0)
    const r = new THREE.Vector3().crossVectors(up, n).normalize()
    return { ...b, n, r, u: new THREE.Vector3().crossVectors(n, r) }
  })
  const edge = (x, half) => THREE.MathUtils.smoothstep(half - Math.abs(x), 0, 0.09)
  const dir = new THREE.Vector3()
  for (let y = 0; y < H; y++) {
    const lat = ((y + 0.5) / H - 0.5) * Math.PI
    for (let x = 0; x < W; x++) {
      const lon = ((x + 0.5) / W - 0.5) * Math.PI * 2
      dir.set(Math.cos(lat) * Math.cos(lon), Math.sin(lat), Math.cos(lat) * Math.sin(lon))
      const g = 0.07 + 0.2 * (dir.y * 0.5 + 0.5) ** 2
      const px = [g, g * 1.0, g * 1.02]
      for (const b of boxes) {
        const f = dir.dot(b.n)
        if (f <= 0.05) continue
        const k = edge(dir.dot(b.r) / f, b.w) * edge(dir.dot(b.u) / f, b.h) * b.s
        if (k > 0) for (let i = 0; i < 3; i++) px[i] += b.c[i] * k
      }
      data.set([...px, 1], (y * W + x) * 4)
    }
  }
  const t = new THREE.DataTexture(data, W, H, THREE.RGBAFormat, THREE.FloatType)
  t.mapping = THREE.EquirectangularReflectionMapping
  t.minFilter = t.magFilter = THREE.LinearFilter
  t.wrapS = THREE.RepeatWrapping
  t.needsUpdate = true
  return t
}

export const mat = (o) => new THREE.MeshPhysicalMaterial(o)

/** Faint smudges and handling marks, so lacquer does not look computer-perfect. */
export function wear() {
  const rnd = seeded(7)
  const t = paint(512, 512, (g, w, h) => {
    g.fillStyle = '#e0e0e0'
    g.fillRect(0, 0, w, h)
    for (let i = 0; i < 260; i++) {
      const v = 150 + rnd() * 105
      g.fillStyle = `rgba(${v},${v},${v},.10)`
      g.beginPath()
      g.ellipse(rnd() * w, rnd() * h, 10 + rnd() * 60, 4 + rnd() * 22, rnd() * 3, 0, 7)
      g.fill()
    }
  })
  t.colorSpace = THREE.NoColorSpace
  return t
}

/** Bows a flat front panel outwards, so metal picks up a sweep of light. */
export function dome(geo, w, h, k) {
  const p = geo.attributes.position, n = geo.attributes.normal
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) / (w / 2), y = p.getY(i) / (h / 2)
    p.setZ(i, p.getZ(i) + k * (1 - x * x) * (1 - y * y))
    if (n.getZ(i) > 0.9) {
      const v = new THREE.Vector3(k * 2 * x * (1 - y * y) / (w / 2), k * 2 * y * (1 - x * x) / (h / 2), 1).normalize()
      n.setXYZ(i, v.x, v.y, v.z)
    }
  }
  return geo
}

export const M = {
  gold: () => mat({ color: '#efa844', metalness: 1, roughness: 0.2 }),
  goldBrushed: () => mat({ color: '#d28b3a', metalness: 1, roughness: 0.34 }),
  copper: () => mat({ color: '#e0763a', metalness: 1, roughness: 0.2 }),
  steel: () => mat({ color: '#d9d6cf', metalness: 1, roughness: 0.2 }),
  tin: () => mat({ color: '#c9cbc9', metalness: 1, roughness: 0.32 }),
  cream: () => mat({ color: '#e8cf9c', roughness: 0.46, roughnessMap: wear(), clearcoat: 0.55, clearcoatRoughness: 0.22 }),
  black: () => mat({ color: '#0b0d0e', roughness: 0.42, clearcoat: 0.25, clearcoatRoughness: 0.4 }),
  ceramic: () => mat({ color: '#e2d8c4', roughness: 0.38, clearcoat: 0.3 }),
}

export function roundedRect(w, h, r, x = 0, y = 0, Type = THREE.Shape) {
  const s = new Type()
  const l = x - w / 2, b = y - h / 2
  s.moveTo(l + r, b)
  s.lineTo(l + w - r, b).absarc(l + w - r, b + r, r, -Math.PI / 2, 0)
  s.lineTo(l + w, b + h - r).absarc(l + w - r, b + h - r, r, 0, Math.PI / 2)
  s.lineTo(l + r, b + h).absarc(l + r, b + h - r, r, Math.PI / 2, Math.PI)
  s.lineTo(l, b + r).absarc(l + r, b + r, r, Math.PI, Math.PI * 1.5)
  return s
}

export function slab(shape, depth, bevel = 0.03, segs = 4, curve = 24) {
  return new THREE.ExtrudeGeometry(shape, {
    depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: segs, curveSegments: curve,
  })
}

export function mesh(geo, material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, material)
  m.position.set(x, y, z)
  return m
}

/** Cylinder standing along Z (facing the camera). */
export function disc(r1, r2, h, material, x, y, z, seg = 64) {
  const m = mesh(new THREE.CylinderGeometry(r1, r2, h, seg), material, x, y, z)
  m.rotation.x = Math.PI / 2
  return m
}

/** Knurled ring profile for knobs. */
export function knurl(r, teeth, depth) {
  const s = new THREE.Shape()
  const n = teeth * 4
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2
    const k = [0, depth, depth, 0][i % 4]
    s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * (r - k), Math.sin(a) * (r - k))
  }
  return s
}

export function paint(w, h, draw) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d'), w, h)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}

export function tube(points, radius, material, seg = 90, radial = 10) {
  return new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points, false, 'centripetal'), seg, radius, radial), material)
}
