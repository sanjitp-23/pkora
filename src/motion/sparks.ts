import { gsap } from './setup'

export type Point = { x: number; y: number }
type Bolt = { from: () => Point; to: () => Point; until: number; size: number; seed: Point[][]; drawn: number }

/** A jagged line between two points, made by bending the middle again and again. */
function jagged(a: Point, b: Point, bend: number): Point[] {
  let pts = [a, b]
  for (let i = 0; i < 6; i++) {
    const next = [pts[0]]
    for (let k = 1; k < pts.length; k++) {
      const p = pts[k - 1], q = pts[k], o = (Math.random() - 0.5) * bend
      const len = Math.hypot(q.x - p.x, q.y - p.y) || 1
      next.push({ x: (p.x + q.x) / 2 - ((q.y - p.y) / len) * o, y: (p.y + q.y) / 2 + ((q.x - p.x) / len) * o }, q)
    }
    pts = next
    bend *= 0.54
  }
  return pts
}

/** Draws electric arcs in design pixels. Does no work at all while nothing is sparking. */
export function sparks(canvas: HTMLCanvasElement, unit: () => number) {
  const g = canvas.getContext('2d')!
  let bolts: Bolt[] = []
  let running = false

  const tick = () => {
    const now = performance.now()
    const dpr = Math.min(devicePixelRatio, 1.5)
    const w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr)
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h }
    g.setTransform(1, 0, 0, 1, 0, 0)
    g.clearRect(0, 0, w, h)
    bolts = bolts.filter((b) => b.until > now)
    if (!bolts.length) { gsap.ticker.remove(tick); running = false; return }
    const k = unit() * dpr
    g.setTransform(k, 0, 0, k, 0, 0)
    g.lineJoin = g.lineCap = 'round'
    for (const b of bolts) {
      if (now - b.drawn > 55) { // a new shape about 18 times a second
        b.drawn = now
        const a = b.from(), z = b.to(), d = Math.hypot(z.x - a.x, z.y - a.y)
        const main = jagged(a, z, d * 0.34)
        b.seed = [main]
        if (d > 160) for (let i = 0; i < 2; i++) {
          const p = main[Math.floor((0.2 + Math.random() * 0.6) * main.length)]
          b.seed.push(jagged(p, { x: p.x + (Math.random() - 0.5) * d * 0.4, y: p.y + (Math.random() - 0.3) * d * 0.3 }, d * 0.12))
        }
      }
      const life = Math.min(1, (b.until - now) / 160)
      b.seed.forEach((line, i) => {
        const s = b.size * (i ? 0.45 : 1)
        for (const [width, colour] of [[15, `rgb(244 181 68 / ${0.13 * life})`], [6, `rgb(255 205 110 / ${0.4 * life})`], [2.1, `rgb(255 250 235 / ${life})`]] as const) {
          g.beginPath()
          line.forEach((p, n) => (n ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)))
          g.lineWidth = width * s
          g.strokeStyle = colour
          g.stroke()
        }
      })
    }
  }
  const strike = (from: () => Point, to: () => Point, seconds: number, size = 1) => {
    const b: Bolt = { from, to, until: performance.now() + seconds * 1000, size, seed: [], drawn: 0 }
    bolts.push(b)
    if (!running) { running = true; gsap.ticker.add(tick) }
    return () => { b.until = Math.min(b.until, performance.now() + 120) }
  }
  const clear = () => { bolts = [] }
  const stop = () => { bolts = []; gsap.ticker.remove(tick) }
  return { strike, clear, stop }
}
