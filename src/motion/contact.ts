import { ScrollTrigger, calm, gsap, hasMouse } from './setup'

const TAU = Math.PI * 2
const clamp = gsap.utils.clamp(0, 1)
/** How far the key has to be pushed before letting go sends the message. */
const ENOUGH = 0.75
const SW = 696, SH = 312, FONT = '"Barlow Condensed", "Sarabun", sans-serif'
const COLS = 8, ROWS = 4

/**
 * One number, "p", runs the whole scene: 0 is resting, 1 is the key pushed all the way.
 * It moves the key, fills the track, turns the dial, lights the display and drives the lines.
 */
export function contactMotion(root: HTMLElement, onSend: () => void) {
  const q = gsap.utils.selector(root)
  const one = <T extends Element>(s: string) => root.querySelector<T>(s)!
  const still = calm()
  const track = one<HTMLElement>('.slide'), key = one<HTMLElement>('.slide-key'), fill = one<HTMLElement>('.slide-fill')
  const dial = one<HTMLElement>('.dial-face'), lamp = one<HTMLElement>('.radio-lamp')
  const lines = one<HTMLCanvasElement>('.contact-waves'), screen = one<HTMLCanvasElement>('.radio-screen')
  const lg = lines.getContext('2d')!, sg = screen.getContext('2d')!
  const s = { p: 0, power: 0 }
  let time = 0, sentAt = -99, sent = false, held = false, W = 0, H = 0, u = 1, travel = 1

  /* ---------- drawing ---------- */

  const measure = () => {
    const dpr = Math.min(devicePixelRatio || 1, 1.5)
    W = lines.clientWidth; H = lines.clientHeight
    u = H / 520
    lines.width = Math.round(W * dpr); lines.height = Math.round(H * dpr)
    lg.setTransform(dpr, 0, 0, dpr, 0, 0)
    travel = Math.max(1, track.clientWidth - key.offsetWidth)
    place()
    drawLines()
  }

  function drawLines() {
    if (!W) return
    lg.clearRect(0, 0, W, H)
    lg.lineWidth = Math.max(1, 1.3 * u)
    lg.lineJoin = 'round'
    const c = W / 2, blue = Math.round(255 - 187 * s.power), green = Math.round(255 - 74 * s.power)
    const age = time - sentAt, step = W < 700 ? 2 : 3
    for (let i = 0; i < 7; i++) {
      lg.strokeStyle = `rgba(${255 - Math.round(11 * s.power)},${green},${blue},${0.62 + 0.2 * s.power})`
      lg.beginPath()
      const base = H * (0.17 + i * 0.11)
      for (let x = 0; x <= W + step; x += step) {
        const d = Math.abs(x - c) / u
        let y = 44 * Math.sin((x / u / 1440) * TAU * 0.97 + time * 0.28 + 0.5) + 10 * Math.sin((x / u / 610) * TAU - time * 0.4 + i * 0.35)
        // Talking: ripples spread out from the radio.
        if (s.power > 0.01) y += s.power * 20 * Math.exp(-d / 620) * Math.sin(d * 0.075 - time * 11)
        // Sent: three bursts travel off both sides of the screen.
        if (age < 3) for (let k = 0; k < 3; k++) {
          const off = (d - (age - k * 0.32) * 950) / 90
          if (Math.abs(off) < 3) y += 34 * Math.exp(-off * off) * Math.sin(d * 0.12)
        }
        if (x) lg.lineTo(x, base + y * u); else lg.moveTo(x, base + y * u)
      }
      lg.stroke()
    }
  }

  function drawScreen() {
    const g = sg
    g.fillStyle = '#120a03'; g.fillRect(0, 0, SW, SH)
    g.strokeStyle = 'rgba(255,170,60,.09)'; g.lineWidth = 1.5; g.beginPath()
    for (let x = 27; x < SW; x += 27) { g.moveTo(x, 0); g.lineTo(x, SH) }
    for (let y = 27; y < SH; y += 27) { g.moveTo(0, y); g.lineTo(SW, y) }
    g.stroke()
    g.fillStyle = g.strokeStyle = '#ffd27a'
    g.textBaseline = 'alphabetic'
    g.font = `700 34px ${FONT}`; g.textAlign = 'left'; g.fillText('CH 01', 32, 54)
    g.textAlign = 'right'
    const live = sent || s.p > 0.02
    g.fillText(sent ? 'ON AIR' : live ? 'KEEP GOING' : 'STANDING BY', SW - 62, 54)
    g.globalAlpha = live || Math.sin(time * 5) > 0 ? 1 : 0.25
    g.beginPath(); g.arc(SW - 42, 43, 9, 0, 7); g.fill(); g.globalAlpha = 1
    g.textAlign = 'left'; g.font = `700 112px ${FONT}`
    g.fillText(sent ? 'OVER!' : live ? `${Math.round(s.p * 100)}%` : 'GO AHEAD', 28, 162)
    const bars = Math.round(6 * s.power)
    for (let i = 0; i < 6; i++) { g.globalAlpha = i < bars ? 1 : 0.16; g.fillRect(SW - 170 + i * 23, 162 - 14 * (i + 1), 15, 14 * (i + 1)) }
    g.globalAlpha = 1
    g.lineWidth = 6; g.lineJoin = 'round'; g.beginPath()
    for (let x = 28; x <= SW - 28; x += 3) {
      const a = 3 + 42 * s.power * (0.55 + 0.45 * Math.sin(x / 46 - time * 4))
      const y = 240 - a * Math.sin(x / 7.5 - time * 9)
      if (x === 28) g.moveTo(x, y); else g.lineTo(x, y)
    }
    g.stroke()
  }

  /** Puts the key, the track, the dial and the lamp where "p" says. */
  function place() {
    key.style.transform = `translate3d(${(s.p * travel).toFixed(1)}px,0,0) rotate(${(s.p * 360).toFixed(1)}deg)`
    const edge = s.p * travel + key.offsetWidth / 2 - track.offsetHeight * 0.1
    fill.style.clipPath = `inset(0 calc(100% - ${edge.toFixed(1)}px) 0 0 round 999px)`
    const angle = -75 + 150 * s.p, i = Math.round((angle + 75) / 5)
    dial.style.backgroundPosition = `${((i % COLS) / (COLS - 1)) * 100}% ${(Math.floor(i / COLS) / (ROWS - 1)) * 100}%`
    dial.style.transform = `rotate(${angle - (i * 5 - 75)}deg)`
    lamp.style.opacity = String(0.25 + 0.75 * s.power)
  }
  const paint = () => { drawLines(); drawScreen(); lamp.style.opacity = String(0.25 + 0.75 * s.power) }
  const tick = (_: number, ms: number) => {
    const dt = Math.min(ms, 60) / 1000
    time += dt
    s.power += ((sent ? 1 : s.p) - s.power) * Math.min(1, dt * 7)
    paint()
  }
  const refresh = () => { place(); if (still) { s.power = sent ? 1 : s.p; paint() } }

  /* ---------- the key ---------- */

  const to = (p: number, vars: gsap.TweenVars = {}) =>
    gsap.to(s, { p, duration: still ? 0 : 0.7, ease: 'power3.out', overwrite: true, onUpdate: refresh, ...vars })
  let wait: gsap.core.Tween | undefined

  const send = () => {
    if (sent) return
    to(1, {
      duration: still ? 0 : 0.45 * (1 - s.p) + 0.1,
      onComplete: () => {
        sent = true; sentAt = time
        track.classList.add('is-sent')
        refresh()
        // A moment for the signal to leave the radio, then the mail app opens.
        wait = gsap.delayedCall(still ? 0 : 0.7, onSend)
      },
    })
  }
  const reset = () => { sent = false; track.classList.remove('is-sent'); to(0, { duration: still ? 0 : 1, ease: 'power3.inOut' }) }

  let from = 0, at = 0, moved = 0
  const down = (e: PointerEvent) => {
    if (e.button || sent) return
    key.setPointerCapture(e.pointerId)
    gsap.killTweensOf(s)
    held = true; moved = 0; from = e.clientX; at = s.p
    track.classList.add('is-held')
  }
  const move = (e: PointerEvent) => {
    if (!held) return
    moved = Math.max(moved, Math.abs(e.clientX - from))
    s.p = clamp(at + (e.clientX - from) / travel)
    refresh()
  }
  const up = (e: PointerEvent) => {
    if (!held) return
    held = false
    track.classList.remove('is-held')
    if (e.type === 'pointerup' && s.p >= ENOUGH) send()
    // A tap only shows which way the key goes.
    else if (moved < 5 && !still) to(0.22, { duration: 0.3, onComplete: () => { to(0, { duration: 0.9, ease: 'elastic.out(1, 0.5)' }) } })
    else to(0, { duration: still ? 0 : 0.9, ease: 'elastic.out(1, 0.6)' })
  }
  // Keyboards and screen readers press the key instead of sliding it.
  const click = (e: MouseEvent) => { if (e.detail === 0) send() }
  key.addEventListener('pointerdown', down)
  key.addEventListener('pointermove', move)
  key.addEventListener('pointerup', up)
  key.addEventListener('pointercancel', up)
  key.addEventListener('click', click)

  const ro = new ResizeObserver(measure)
  ro.observe(lines); ro.observe(track)
  measure(); paint()
  document.fonts?.load(`700 34px ${FONT}`).then(drawScreen, () => {})

  /* ---------- entrance and scrolling ---------- */

  let on = false
  const run = (next: boolean) => {
    if (next === on || still) return
    on = next
    root.classList.toggle('is-live', on)
    if (on) gsap.ticker.add(tick); else gsap.ticker.remove(tick)
  }
  const offs: (() => void)[] = []
  const ctx = gsap.context(() => {
    if (still) return
    ScrollTrigger.create({ trigger: root, start: 'top bottom', end: 'bottom top', onToggle: (self) => run(self.isActive) })
    gsap.timeline({ scrollTrigger: { trigger: q('.section-title')[0], start: 'top 84%' } })
      .from(q('.section-title [data-letter]'), { yPercent: 90, opacity: 0, rotation: () => gsap.utils.random(-16, 16), transformOrigin: '50% 100%', duration: 0.9, stagger: 0.045, ease: 'back.out(1.7)' })
      .from(q('.section-title i'), { scaleX: 0, duration: 1.2, ease: 'expo.out' }, 0.15)
      .from(q('.contact-ask'), { y: 24, opacity: 0, duration: 0.8, ease: 'power3.out' }, 0.35)

    // The gold words are typed.
    const chars = q('[data-type]')
    gsap.set(chars, { opacity: 0 })
    const typed = gsap.timeline({ scrollTrigger: { trigger: q('.contact-text')[0], start: 'top 74%' }, delay: 0.7 })
    chars.forEach((c, i) => typed.call(() => {
      gsap.set(c, { opacity: 1 })
      chars[i - 1]?.classList.remove('is-tip')
      c.classList.add('is-tip')
    }, [], i * 0.11))

    const stage = q('.contact-stage')[0]
    gsap.fromTo(q('[data-rise]'), { y: () => 260 * u, rotation: 9 }, {
      y: 0, rotation: 0, ease: 'none',
      scrollTrigger: { trigger: stage, start: 'top bottom', end: 'top 30%', scrub: 1, invalidateOnRefresh: true },
    })
    const bob = gsap.to(q('[data-float]'), { y: () => -12 * u, rotation: 1.6, duration: 3, ease: 'sine.inOut', yoyo: true, repeat: -1, paused: true })
    ScrollTrigger.create({ trigger: stage, start: 'top bottom', end: 'bottom top', onToggle: (self) => { if (self.isActive) bob.play(); else bob.pause() } })
    gsap.from(q('.contact-ways > *'), { y: 30, opacity: 0, duration: 0.8, stagger: 0.1, ease: 'power3.out', scrollTrigger: { trigger: q('.contact-ways')[0], start: 'top 92%' } })

    if (hasMouse()) {
      const soft = { duration: 1.2, ease: 'power3' }
      const el = q('[data-depth]')[0]
      const x = gsap.quickTo(el, 'x', soft), y = gsap.quickTo(el, 'y', soft), r = gsap.quickTo(el, 'rotation', soft)
      const aim = (e: PointerEvent) => {
        if (!on || e.pointerType === 'touch') return
        const a = (e.clientX / innerWidth) * 2 - 1
        x(a * 22 * u); y(((e.clientY / innerHeight) * 2 - 1) * 12 * u); r(a * 2.2)
      }
      window.addEventListener('pointermove', aim, { passive: true })
      offs.push(() => window.removeEventListener('pointermove', aim))
    }
  }, root)

  return {
    reset,
    stop: () => {
      run(false); ro.disconnect(); wait?.kill(); gsap.killTweensOf(s)
      key.removeEventListener('pointerdown', down); key.removeEventListener('pointermove', move)
      key.removeEventListener('pointerup', up); key.removeEventListener('pointercancel', up); key.removeEventListener('click', click)
      offs.forEach((f) => f())
      q('.is-tip').forEach((c) => c.classList.remove('is-tip'))
      ctx.revert()
    },
  }
}
