/**
 * The live pictures inside the four round instruments. Each is 520 x 520, middle at 0,0.
 * "aim" is where the visitor points, or null when nobody is.
 */
export type Aim = { x: number; y: number } | null
export type Screen = (g: CanvasRenderingContext2D, t: number, dt: number, aim: Aim) => void

const TAU = Math.PI * 2
const R = 260
const PALE = '#d7ffe6', GOLD = '#f4b544', CREAM = '#f1e4c4'
const clamp = (n: number, a = 0, b = 1) => Math.min(b, Math.max(a, n))
const FONT = '"Barlow Condensed", "Sarabun", sans-serif'
const MONO = 'ui-monospace, "Cascadia Mono", Consolas, Menlo, monospace'
const write = (g: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, colour: string, align: CanvasTextAlign = 'center', font = FONT) => {
  g.font = `${font === FONT ? 700 : 400} ${size}px ${font}`
  g.textAlign = align
  g.textBaseline = 'middle'
  g.fillStyle = colour
  g.fillText(s, x, y)
}
const dot = (g: CanvasRenderingContext2D, x: number, y: number, r: number) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill() }

/* ---------- radar: the sweep finds targets, and they fade until it comes round again ---------- */

export function radar(): Screen {
  type Target = { x: number; y: number; vx: number; vy: number; glow: number; sx: number; sy: number; trail: [number, number][] }
  const make = (x: number, y: number, vx: number, vy: number): Target => ({ x, y, vx, vy, glow: 0, sx: x, sy: y, trail: [] })
  const targets = [make(-120, -70, 9, 5), make(90, -130, -5, 8), make(140, 60, -9, -3), make(-60, 130, 6, -6)]
  let mine: Target | undefined
  let sweep = 0
  return (g, _t, dt, aim) => {
    const last = sweep
    sweep = (sweep + dt * (TAU / 4.2)) % TAU
    if (aim && Math.hypot(aim.x, aim.y) < 235) {
      mine ??= make(aim.x, aim.y, 0, 0)
      mine.x = aim.x
      mine.y = aim.y
    }
    g.fillStyle = '#03211d'
    g.fillRect(-R, -R, R * 2, R * 2)
    const fan = g.createConicGradient(sweep, 0, 0)
    fan.addColorStop(0, 'rgba(67,211,138,0)'); fan.addColorStop(0.72, 'rgba(67,211,138,0)'); fan.addColorStop(1, 'rgba(67,211,138,.62)')
    g.fillStyle = fan
    dot(g, 0, 0, R)
    g.strokeStyle = 'rgba(67,211,138,.42)'
    g.lineWidth = 2
    for (const r of [62, 124, 186, 245]) { g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke() }
    g.beginPath(); g.moveTo(-R, 0); g.lineTo(R, 0); g.moveTo(0, -R); g.lineTo(0, R); g.stroke()
    g.strokeStyle = PALE
    g.lineWidth = 3.5
    g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(sweep) * R, Math.sin(sweep) * R); g.stroke()

    for (const p of mine ? [...targets, mine] : targets) {
      p.x += p.vx * dt
      p.y += p.vy * dt
      if (Math.hypot(p.x, p.y) > 205 && p.x * p.vx + p.y * p.vy > 0) { p.vx *= -1; p.vy *= -1 }
      const a = (Math.atan2(p.y, p.x) + TAU) % TAU
      if (last <= sweep ? a >= last && a < sweep : a >= last || a < sweep) {
        p.glow = 1
        p.sx = p.x
        p.sy = p.y
        p.trail = [...p.trail, [p.x, p.y] as [number, number]].slice(-5)
      }
      p.glow *= Math.pow(0.62, dt)
      const own = p === mine
      g.fillStyle = own ? GOLD : PALE
      p.trail.forEach(([x, y], i) => { g.globalAlpha = p.glow * 0.1 * (i + 1); dot(g, x, y, 4) })
      g.globalAlpha = clamp(p.glow * 1.3)
      dot(g, p.sx, p.sy, 8)
      g.strokeStyle = g.fillStyle
      g.lineWidth = 2.5
      g.strokeRect(p.sx - 17, p.sy - 17, 34, 34)
      const bearing = Math.round((Math.atan2(p.sx, -p.sy) * 180) / Math.PI + 360) % 360
      const flip = p.sx > 90
      write(g, `${String(bearing).padStart(3, '0')}° · ${(Math.hypot(p.sx, p.sy) / 25).toFixed(1)} km`, p.sx + (flip ? -26 : 26), p.sy, 21, own ? GOLD : PALE, flip ? 'right' : 'left')
      g.globalAlpha = 1
    }
    if (aim && mine) { g.strokeStyle = GOLD; g.lineWidth = 2; g.beginPath(); g.arc(aim.x, aim.y, 24, 0, TAU); g.stroke() }
  }
}

/* ---------- oscilloscope: a few lines of code, and the shape they draw ---------- */

export function scope(): Screen {
  let a = 3, b = 2, fa = 3, fb = 2, phase = 0, flash = 0
  return (g, t, dt, aim) => {
    // With nobody there it moves on by itself.
    const step = Math.floor(t / 4)
    const na = aim ? Math.round(clamp((aim.x + 220) / 440) * 4) + 1 : [3, 5, 1, 4][step % 4]
    const nb = aim ? Math.round(clamp((aim.y + 220) / 440) * 4) + 1 : [2, 4, 2, 3][step % 4]
    if (na !== a || nb !== b) { a = na; b = nb; flash = 1 }
    flash *= Math.pow(0.1, dt)
    fa += (a - fa) * Math.min(1, dt * 7)
    fb += (b - fb) * Math.min(1, dt * 7)
    phase += dt * 0.7
    g.fillStyle = '#04211f'
    g.fillRect(-R, -R, R * 2, R * 2)
    g.strokeStyle = 'rgba(160,226,205,.17)'
    g.lineWidth = 1.5
    g.beginPath()
    for (let i = -5; i <= 5; i++) { g.moveTo(i * 48, -R); g.lineTo(i * 48, R); g.moveTo(-R, i * 48); g.lineTo(R, i * 48) }
    g.stroke()
    const line = new Path2D()
    for (let i = 0; i <= 420; i++) {
      const k = (i / 420) * TAU, x = Math.sin(fa * k + phase) * 172, y = Math.sin(fb * k) * 112 - 40
      if (i) line.lineTo(x, y); else line.moveTo(x, y)
    }
    g.lineJoin = 'round'
    for (const [w, c] of [[13, 'rgba(67,211,138,.14)'], [6, 'rgba(67,211,138,.42)'], [2.6, PALE]] as const) { g.lineWidth = w; g.strokeStyle = c; g.stroke(line) }
    const code = [['x', a, ' + p'], ['y', b, '']] as const
    code.forEach(([name, n, more], i) => {
      const y = 126 + i * 33
      g.font = `400 24px ${MONO}`
      const parts: [string, string][] = [[`${name} = `, CREAM], ['sin', '#8fd8ff'], ['(', CREAM], [String(n), flash > 0.15 ? '#fff' : GOLD], [` * t${more})`, CREAM]]
      let x = -parts.reduce((s, [p]) => s + g.measureText(p).width, 0) / 2
      for (const [p, c] of parts) { write(g, p, x, y, 24, c, 'left', MONO); x += g.measureText(p).width }
    })
  }
}

/* ---------- network: packets find their way to a node ---------- */

export function network(): Screen {
  const nodes = [[0, -18, 26], [-128, -112, 19], [112, -138, 19], [168, 8, 19], [92, 134, 19], [-72, 148, 19], [-172, 34, 19]] as const
  const links = [[0, 1], [0, 2], [0, 3], [0, 6], [1, 2], [3, 4], [4, 5], [5, 6], [0, 5]] as const
  const next = (from: number, to: number): number[] => { // shortest way, step by step
    const seen = new Map<number, number>([[from, -1]]), queue = [from]
    for (const n of queue) for (const [p, q] of links) for (const [x, y] of [[p, q], [q, p]]) if (x === n && !seen.has(y)) { seen.set(y, n); queue.push(y) }
    const way = [to]
    while (way[0] !== from) way.unshift(seen.get(way[0])!)
    return way
  }
  let goal = 3, from = 1, way = next(1, 3), at = 0, ping = nodes.map(() => 0)
  const noise = links.map((_, i) => (i * 0.37) % 1)
  return (g, _t, dt, aim) => {
    let hover = -1
    if (aim) nodes.forEach(([x, y], i) => { if (Math.hypot(aim.x - x, aim.y - y) < 58) hover = i })
    if (hover >= 0 && hover !== goal) {
      const here = way[Math.min(Math.floor(at), way.length - 1)]
      if (here !== hover) { from = here; goal = hover; way = next(from, goal); at = 0 }
    }
    at += dt * 1.5
    if (at >= way.length - 1 + 0.6) {
      from = goal
      if (hover < 0 || hover === goal) { goal = (goal * 3 + 2) % nodes.length; if (goal === from) goal = (goal + 1) % nodes.length }
      way = next(from, goal)
      at = 0
    }
    g.fillStyle = '#071a24'
    g.fillRect(-R, -R, R * 2, R * 2)
    g.fillStyle = 'rgba(160,210,226,.13)'
    for (let x = -240; x <= 240; x += 40) for (let y = -240; y <= 240; y += 40) dot(g, x, y, 2)
    links.forEach(([p, q], i) => {
      const [x1, y1] = nodes[p], [x2, y2] = nodes[q]
      const used = way.some((n, k) => k && ((way[k - 1] === p && n === q) || (way[k - 1] === q && n === p)))
      g.strokeStyle = used ? GOLD : 'rgba(143,201,187,.5)'
      g.lineWidth = used ? 5 : 2.5
      g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke()
      noise[i] = (noise[i] + dt * 0.28) % 1 // everyday traffic
      g.fillStyle = '#8fc9bb'
      dot(g, x1 + (x2 - x1) * noise[i], y1 + (y2 - y1) * noise[i], 4)
    })
    const k = Math.min(Math.floor(at), way.length - 2), f = clamp(at - k)
    if (way.length > 1) {
      const [x1, y1] = nodes[way[k]], [x2, y2] = nodes[way[k + 1]], e = f * f * (3 - 2 * f)
      g.fillStyle = 'rgba(244,181,68,.3)'
      dot(g, x1 + (x2 - x1) * e, y1 + (y2 - y1) * e, 17)
      g.fillStyle = '#fff'
      dot(g, x1 + (x2 - x1) * e, y1 + (y2 - y1) * e, 8)
      if (f > 0.95) ping[way[k + 1]] = 1
    }
    nodes.forEach(([x, y, r], i) => {
      ping[i] *= Math.pow(0.12, dt)
      g.strokeStyle = GOLD
      g.globalAlpha = ping[i]
      g.lineWidth = 3
      g.beginPath(); g.arc(x, y, r + (1 - ping[i]) * 30, 0, TAU); g.stroke()
      g.globalAlpha = 1
      g.fillStyle = i === goal ? GOLD : i ? '#0e7168' : CREAM
      dot(g, x, y, r)
      g.strokeStyle = CREAM
      g.lineWidth = 3
      g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke()
      write(g, i ? String(i) : 'R', x, y + 1, i ? 21 : 27, i === goal || !i ? '#071a24' : CREAM)
      write(g, i ? `10.0.0.${i + 1}` : '10.0.0.1', x, y + r + 17, 20, i === goal ? GOLD : '#bfe0d8')
    })
  }
}

/* ---------- design viewer: one screen, before and after ---------- */

export function design(): Screen {
  let split = 0
  const box = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => { g.beginPath(); g.roundRect(x, y, w, h, r) }
  const wire = (g: CanvasRenderingContext2D) => {
    g.fillStyle = '#f3ecdc'; g.fillRect(-R, -R, R * 2, R * 2)
    g.strokeStyle = '#6d7f7d'; g.lineWidth = 3; g.setLineDash([9, 7])
    box(g, -112, -196, 224, 392, 30); g.stroke()
    box(g, -88, -140, 176, 130, 12); g.stroke()
    g.beginPath(); g.moveTo(-88, -140); g.lineTo(88, -10); g.moveTo(88, -140); g.lineTo(-88, -10); g.stroke()
    box(g, -88, 112, 176, 48, 24); g.stroke()
    g.setLineDash([])
    g.fillStyle = '#b9c3bf'
    for (const [y, w] of [[16, 150], [40, 176], [58, 120]] as const) { box(g, -88, y, w, 11, 5); g.fill() }
    box(g, -88, -172, 60, 12, 6); g.fill()
    write(g, 'BUTTON', 0, 137, 20, '#6d7f7d')
  }
  const done = (g: CanvasRenderingContext2D, t: number) => {
    g.fillStyle = '#d8734a'; g.fillRect(-R, -R, R * 2, R * 2)
    g.fillStyle = 'rgba(0,0,0,.2)'; box(g, -104, -184, 224, 392, 30); g.fill()
    g.fillStyle = '#fff'; box(g, -112, -196, 224, 392, 30); g.fill()
    g.fillStyle = '#04302f'; box(g, -88, -140, 176, 130, 12); g.fill()
    g.fillStyle = GOLD
    for (let i = 0; i < 13; i++) { const h = 16 + 68 * Math.abs(Math.sin(i * 0.8 + t * 2.1) * Math.cos(i * 0.33 - t)); box(g, -75 + i * 11.8, -75 - h / 2, 7, h, 3.5); g.fill() }
    write(g, 'On air', -88, -166, 25, '#04302f', 'left')
    g.fillStyle = '#e0452a'; dot(g, 80, -166, 7)
    write(g, 'Making Waves', -88, 20, 28, '#04302f', 'left')
    write(g, 'Live from Chennai', -88, 48, 20, '#5c7370', 'left')
    g.fillStyle = '#e4e9e6'; box(g, -88, 74, 176, 8, 4); g.fill()
    const k = (t * 0.06) % 1
    g.fillStyle = '#0e7168'; box(g, -88, 74, 20 + 156 * k, 8, 4); g.fill(); dot(g, -68 + 156 * k, 78, 9)
    g.fillStyle = GOLD; box(g, -88, 112, 176, 48, 24); g.fill()
    write(g, 'Listen', 0, 137, 23, '#04302f')
  }
  return (g, t, dt, aim) => {
    const to = aim ? clamp(aim.x, -215, 215) : Math.sin(t * 0.75) * 125
    split += (to - split) * Math.min(1, dt * (aim ? 14 : 4))
    done(g, t)
    g.save()
    g.beginPath(); g.rect(-R, -R, split + R, R * 2); g.clip()
    wire(g)
    g.restore()
    g.fillStyle = '#fff'; g.fillRect(split - 2.5, -R, 5, R * 2)
    g.fillStyle = '#fff'; dot(g, split, 0, 25)
    g.strokeStyle = '#04302f'; g.lineWidth = 4; g.lineCap = g.lineJoin = 'round'
    g.beginPath(); g.moveTo(split - 7, -8); g.lineTo(split - 14, 0); g.lineTo(split - 7, 8); g.moveTo(split + 7, -8); g.lineTo(split + 14, 0); g.lineTo(split + 7, 8); g.stroke()
  }
}
