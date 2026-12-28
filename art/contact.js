import * as THREE from 'three/webgpu'
import { M, mat, roundedRect, slab, mesh } from './lib.js'

/** The push-to-talk key that slides along the "transmit" track. */
export function talkKey() {
  const g = new THREE.Group(), t = new THREE.Group()
  const au = M.gold(), dark = mat({ color: '#0e5f5b', roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.15 })
  // A gear-edged gold collar round a lacquered button.
  const edge = new THREE.Shape()
  for (let i = 0; i <= 480; i++) {
    const a = (i / 480) * Math.PI * 2, r = 0.8 + 0.022 * Math.sign(Math.sin(a * 48)) * Math.abs(Math.sin(a * 48)) ** 0.4
    if (i) edge.lineTo(Math.cos(a) * r, Math.sin(a) * r); else edge.moveTo(r, 0)
  }
  t.add(mesh(slab(edge, 0.26, 0.03, 4), au, 0, 0, -0.3))
  t.add(mesh(new THREE.TorusGeometry(0.69, 0.055, 24, 140), au, 0, 0, 0.02))
  const cap = [[0, 0.2], [0.2, 0.195], [0.4, 0.17], [0.54, 0.12], [0.62, 0.05], [0.65, -0.05]].map(([r, z]) => new THREE.Vector2(r, z))
  t.add(mesh(new THREE.LatheGeometry(new THREE.SplineCurve(cap).getPoints(40).reverse(), 140).rotateX(Math.PI / 2), dark))
  // Microphone sign, standing proud of the button.
  const z = 0.15
  t.add(mesh(slab(roundedRect(0.24, 0.42, 0.119), 0.09, 0.025, 4), au, 0, 0.12, z))
  const cup = mesh(new THREE.TorusGeometry(0.235, 0.032, 18, 60, Math.PI), au, 0, 0.04, z + 0.06)
  cup.rotation.z = Math.PI
  t.add(cup)
  t.add(mesh(slab(roundedRect(0.062, 0.16, 0.03), 0.07, 0.012), au, 0, -0.27, z))
  t.add(mesh(slab(roundedRect(0.27, 0.062, 0.03), 0.07, 0.012), au, 0, -0.36, z))
  t.rotation.set(0.16, -0.26, 0)
  g.add(t)
  return g
}
