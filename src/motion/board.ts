import { ScrollTrigger, calm, glideInto, gsap, hasMouse } from './setup'
import { sparks } from './sparks'

/* Where everything sits, in design pixels: centre x, centre y, scale.
   The parts are listed in the order of content.projects.parts. */
type Spot = [number, number, number]
type Plan = { height: number; board: Spot; coil: number; button: number; parts: Spot[]; labels: number[] }

const SHUT: Plan = {
  height: 680, board: [720, 506, 0.94], coil: 1.1, button: 610, labels: [320, 320, 620, 620],
  parts: [[478, 364, 0.72], [962, 367, 0.7], [592, 492, 0.52], [858, 470, 0.48]],
}
const OPEN: { wide: Plan; tall: Plan } = {
  wide: {
    height: 898, board: [720, 720, 0.74], coil: 1, button: 810, labels: [440, 440, 754, 754],
    parts: [[250, 250, 0.88], [1190, 250, 0.88], [214, 660, 0.64], [1212, 644, 0.6]],
  },
  tall: {
    height: 1810, board: [720, 1610, 0.92], coil: 0.98, button: 1720, labels: [440, 440, 936, 936],
    parts: [[466, 220, 1], [974, 220, 1], [466, 786, 0.86], [974, 782, 0.82]],
  },
}
const BASE = 204 // from the middle of the coil picture down to its foot
const TOP = 160 // and up to its metal ring

export function boardMotion(root: HTMLElement) {
  const stage = root.querySelector<HTMLElement>('.stage')!
  const pick = <T extends HTMLElement>(s: string) => stage.querySelector<T>(s)!
  const all = (s: string) => gsap.utils.toArray<HTMLElement>(s, stage)
  const boardEl = pick('.stage-board'), liveEl = pick('.stage-live'), coilEl = pick('.stage-coil'), buttonEl = pick('.stage-power'), hintEl = pick('.stage-hint')
  const partEls = all('[data-piece]'), labelEls = all('[data-label]')
  const still = calm()
  const tall = matchMedia('(max-width: 1000px) and (orientation: portrait), (max-width: 600px)')
  const open = () => (tall.matches ? OPEN.tall : OPEN.wide)
  let on = false
  let u = 1

  /* ---------- one place that puts everything on screen ---------- */

  const S = { bx: 0, by: 0, bs: 1, cs: 1, by2: 0, h: 0, live: 0, hint: 0, rise: 0 }
  const P = partEls.map(() => ({ x: 0, y: 0, s: 1, r: 0, hop: 0, drop: 0, label: 0 }))
  const ring = () => ({ x: S.bx, y: S.by + S.rise - 10 * S.bs - (BASE + TOP) * S.cs })
  const put = (el: HTMLElement, x: number, y: number, s = 1, r = 0) => { el.style.transform = `translate3d(${x * u}px,${y * u}px,0) translate(-50%,-50%) scale(${s}) rotate(${r}deg)` }
  const draw = () => {
    stage.style.height = `${S.h * u}px`
    put(boardEl, S.bx, S.by + S.rise, S.bs)
    put(coilEl, S.bx, S.by + S.rise - 10 * S.bs - BASE * S.cs + P[0].drop * 0.6, S.cs)
    put(buttonEl, S.bx, S.by2 + S.rise)
    const c = ring()
    put(hintEl, c.x, c.y - 74, 0.9 + 0.1 * S.hint)
    hintEl.style.opacity = String(S.hint)
    liveEl.style.opacity = S.live ? '1' : '0'
    liveEl.style.clipPath = `circle(${S.live * 62}% at 50% 48%)`
    P.forEach((p, i) => {
      put(partEls[i], p.x, p.y + p.hop + p.drop + S.rise, p.s, p.r)
      labelEls[i].style.opacity = String(p.label)
      labelEls[i].style.transform = `translate3d(${p.x * u}px,${(open().labels[i] + 16 * (1 - p.label)) * u}px,0) translateX(-50%)`
    })
  }
  const settle = () => {
    const plan = on ? open() : SHUT
    Object.assign(S, { bx: plan.board[0], by: plan.board[1], bs: plan.board[2], cs: plan.coil, by2: plan.button, h: plan.height, live: +on, hint: +on })
    P.forEach((p, i) => Object.assign(p, { x: plan.parts[i][0], y: plan.parts[i][1], s: plan.parts[i][2], r: 0, hop: 0, label: +on }))
  }

  /* ---------- sparks ---------- */

  const zap = sparks(pick<HTMLCanvasElement>('.stage-sparks'), () => u)
  const from = () => { const c = ring(), a = Math.random() * Math.PI * 2; return { x: c.x + Math.cos(a) * 74 * S.cs, y: c.y + Math.sin(a) * 16 * S.cs } }
  const at = (i: number) => () => ({ x: P[i].x + (Math.random() - 0.5) * 60 * P[i].s, y: P[i].y + (Math.random() - 0.5) * 60 * P[i].s })
  let seen = false
  let stray: gsap.core.Tween | undefined
  // Now and then a small spark jumps off the ring into the air.
  const crackle = () => {
    stray?.kill()
    if (!on || !seen || still) return
    stray = gsap.delayedCall(gsap.utils.random(0.5, 1.5), () => {
      const s = from(), side = Math.sign(s.x - ring().x) || 1
      const end = { x: s.x + side * gsap.utils.random(40, 130), y: s.y + gsap.utils.random(-70, 60) }
      zap.strike(() => s, () => end, gsap.utils.random(0.14, 0.3), 0.6)
      crackle()
    })
  }

  /* ---------- on and off ---------- */

  let tl: gsap.core.Timeline | undefined
  let glide = () => {}
  const floats = all('[data-float]').map((el, i) => gsap.to(el, { y: i % 2 ? 9 : -9, rotation: i % 2 ? -2.5 : 2.5, duration: 2.3 + i * 0.35, ease: 'sine.inOut', yoyo: true, repeat: -1, paused: true }))
  const breathe = () => floats.forEach((f) => { if (on && seen && !still) f.play(); else f.pause() })

  const power = (next: boolean) => {
    if (next === on) return
    on = next
    entrance?.progress(1)
    tl?.kill()
    glide()
    release()
    root.classList.toggle('is-on', on)
    const plan = on ? open() : SHUT
    const done = () => { ScrollTrigger.refresh(); breathe() }
    if (still) { settle(); draw(); done(); glideInto(stage, plan.height * u); return }

    const speed = on ? 1 : 1.4
    const D = 1.3, ease = on ? 'expo.out' : 'power3.inOut'
    const wait = on ? 0.3 : 0 // the traces light up first, then the parts lift off
    tl = gsap.timeline({ onUpdate: draw, onComplete: done })
    tl.timeScale(speed)
    tl.to(S, { live: +on, duration: on ? 0.9 : 0.5, ease: 'power2.out' }, 0)
      .to(S, { h: plan.height, duration: D, ease: 'power3.inOut' }, 0)
      .to(S, { bx: plan.board[0], by: plan.board[1], bs: plan.board[2], cs: plan.coil, by2: plan.button, duration: D, ease: 'power3.inOut' }, 0)
      .to(S, { hint: +on, duration: 0.6, ease: on ? 'back.out(2)' : 'power2.out' }, on ? 1.2 : 0)
    P.forEach((p, i) => {
      const [x, y, s] = plan.parts[i], t = wait + i * 0.04
      const spin = (i % 2 ? 1 : -1) * (14 + i * 2.6)
      tl!.to(p, { x, y, s, hop: 0, drop: 0, duration: D, ease }, t)
        .to(p, { r: spin, duration: D * 0.28, ease: 'power2.out' }, t)
        .to(p, { r: 0, duration: D * 0.72, ease: on ? 'back.out(1.6)' : 'power2.inOut' }, t + D * 0.28)
        .to(p, { label: +on, duration: on ? 0.6 : 0.25, ease: 'power2.out' }, on ? wait + 0.75 + i * 0.07 : 0)
      if (on) tl!.call(() => { zap.strike(from, at(i), 0.5) }, undefined, t - 0.05)
    })
    if (!on) { zap.clear(); floats.forEach((f) => { f.pause(); gsap.to(f.targets(), { y: 0, rotation: 0, duration: 0.4 }) }) }
    if (on) floats.forEach((f) => f.restart().pause())
    crackle()
    glide = glideInto(stage, plan.height * u, D / speed)
  }

  /* ---------- mouse ---------- */

  let release = () => {}
  /** The coil reaches for a part while it is pointed at or has the keyboard. */
  const reach = (i: number | null) => {
    release()
    release = () => {}
    if (i === null || !on || still) return
    release = zap.strike(from, at(i), 0.9, 0.9)
  }
  let hops: gsap.core.Timeline | undefined
  const hop = () => {
    if (on || still || hops?.isActive() || entrance?.isActive()) return
    hops = gsap.timeline({ onUpdate: draw })
    P.forEach((p, i) => hops!.to(p, { hop: -18, duration: 0.22, ease: 'power2.out' }, i * 0.06).to(p, { hop: 0, duration: 0.5, ease: 'bounce.out' }, i * 0.06 + 0.22))
  }
  const offs: (() => void)[] = []
  if (!still && hasMouse()) all('[data-tilt]').forEach((el, i) => {
    const area = partEls[i]
    const rx = gsap.quickTo(el, 'rotationX', { duration: 0.6, ease: 'power3' }), ry = gsap.quickTo(el, 'rotationY', { duration: 0.6, ease: 'power3' })
    const move = (e: PointerEvent) => {
      if (!on) return
      const r = area.getBoundingClientRect()
      ry(((e.clientX - r.left) / r.width - 0.5) * 24)
      rx(((e.clientY - r.top) / r.height - 0.5) * -24)
    }
    const leave = () => { rx(0); ry(0) }
    area.addEventListener('pointermove', move)
    area.addEventListener('pointerleave', leave)
    offs.push(() => { area.removeEventListener('pointermove', move); area.removeEventListener('pointerleave', leave); gsap.killTweensOf(el); gsap.set(el, { clearProps: 'transform' }) })
  })

  /* ---------- size, and coming into view ---------- */

  let entrance: gsap.core.Timeline | undefined
  let width = 0
  const measure = () => {
    if (stage.clientWidth === width) return
    width = stage.clientWidth
    u = width / 1440
    tl?.progress(1)
    settle()
    draw()
  }
  const ro = new ResizeObserver(measure)
  ro.observe(stage)
  measure()

  const ctx = gsap.context(() => {
    ScrollTrigger.create({ trigger: stage, start: 'top bottom', end: 'bottom top', onToggle: (self) => { seen = self.isActive; breathe(); crackle(); if (!seen) zap.clear() } })
    if (still) return
    const q = gsap.utils.selector(root)
    gsap.timeline({ scrollTrigger: { trigger: q('.section-title')[0], start: 'top 84%' } })
      .from(q('[data-letter]'), { yPercent: 90, opacity: 0, rotation: () => gsap.utils.random(-16, 16), transformOrigin: '50% 100%', duration: 0.9, stagger: 0.05, ease: 'back.out(1.7)' })
      .from(q('.section-title i'), { scaleX: 0, duration: 1.2, ease: 'expo.out' }, 0.15)
      .from(q('.projects-lead span'), { y: 24, opacity: 0, duration: 0.8, ease: 'power3.out' }, 0.3)
    // The board slides up, then the parts drop onto it.
    entrance = gsap.timeline({ onUpdate: draw, scrollTrigger: { trigger: stage, start: 'top 72%' } })
      .from(S, { rise: 320, duration: 1.1, ease: 'power3.out' })
      .from(stage, { opacity: 0, duration: 0.4 }, 0)
    P.forEach((p, i) => entrance!.from(p, { drop: -420, duration: 1, ease: 'bounce.out' }, 0.35 + i * 0.1))
    draw()
  })

  const stop = () => {
    tl?.kill(); glide(); hops?.kill(); stray?.kill()
    ro.disconnect()
    ctx.revert()
    floats.forEach((f) => f.revert())
    offs.forEach((fn) => fn())
    zap.stop()
  }
  return { power, reach, hop, stop }
}
