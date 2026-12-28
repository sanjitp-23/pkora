/**
 * The radio signal shared by the dial, the display, the waves and the title.
 * Everything is worked out from one number: the angle of the dial.
 */
export const MODES = [
  { key: 'AM', name: 'AM', angle: -60, freq: 1080, unit: 'kHz', digits: 0 },
  { key: 'FM', name: 'FM', angle: 0, freq: 98.4, unit: 'MHz', digits: 1 },
  { key: 'DIGITAL', name: 'Digital', angle: 60, freq: 433.92, unit: 'MHz', digits: 2 },
] as const

export const MAX_ANGLE = 75
const STEP = 60

export const signal = {
  angle: MODES[0].angle as number,
  /** 0 = calm, 1 = just been turned. Fades by itself. */
  energy: 0,
  time: 0,
}

const clamp = (n: number, a = 0, b = 1) => Math.min(b, Math.max(a, n))
const smooth = (t: number) => t * t * (3 - 2 * t)
const TAU = Math.PI * 2

export function nearestMode(angle = signal.angle) {
  return Math.round((clamp(angle, -STEP, STEP) + STEP) / STEP)
}

/** How strongly each of the three modes is heard, plus the static between stations. */
export function mix() {
  const w = MODES.map((m) => smooth(clamp(1 - Math.abs(clamp(signal.angle, -STEP, STEP) - m.angle) / STEP)))
  return { w, noise: clamp((1 - Math.max(...w)) * 2) }
}

const message = (x: number, t: number) => Math.sin(TAU * (1.5 * x - 0.13 * t))

function bit(i: number) {
  const s = Math.sin(i * 127.1) * 43758.5453
  return s - Math.floor(s) > 0.5 ? 1 : -1
}
function bits(x: number, t: number) {
  const cell = x * 11 - t * 0.8
  const i = Math.floor(cell)
  return bit(i - 1) + (bit(i) - bit(i - 1)) * smooth(clamp((cell - i) / 0.1))
}

/** Height of the wave (-1 to 1) at x, where 0 to 1 is the width of the title. */
export function wave(x: number, t: number, w: number[]) {
  let y = 0
  if (w[0]) y += w[0] * (0.62 + 0.38 * message(x, t)) * Math.sin(TAU * (22 * x - 0.6 * t))
  if (w[1]) y += w[1] * 0.7 * Math.sin(TAU * (15 * x - 0.6 * t) + 6.5 * message(x, t))
  if (w[2]) y += w[2] * 0.62 * bits(x, t)
  return y
}

/**
 * How the signal moves one letter, matching what each mode really does:
 * AM varies height, FM varies spacing, digital jumps between two levels.
 */
export function ride(x: number, t: number, w: number[]) {
  const k = 0.6 + signal.energy * 0.9
  return {
    stretch: 1 + w[0] * 0.15 * k * message(x, t),
    dx: w[1] * 10 * k * Math.cos(TAU * (1.5 * x - 0.13 * t)),
    dy: -w[2] * 12 * k * bits(x, t),
  }
}

/* ---------- one clock for everything that draws the signal ---------- */

type Draw = () => void
const draws = new Set<Draw>()

export function onSignal(fn: Draw) {
  draws.add(fn)
  fn()
  return () => { draws.delete(fn) }
}

export function tick(seconds: number) {
  signal.time += seconds * (1 + signal.energy * 1.5)
  signal.energy *= Math.pow(0.35, seconds)
  redraw()
}

export function redraw() {
  draws.forEach((fn) => fn())
}
