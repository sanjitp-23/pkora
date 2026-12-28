import { ScrollTrigger, calm, gsap } from './setup'
import { design, network, radar, scope } from './screens'
import type { Aim, Screen } from './screens'

const MAKE = { radar, scope, network, design }

/** Runs the live screens. Only those that can be seen are drawn, and side ones less often. */
export function focusMotion(root: HTMLElement, where: () => number) {
  const canvases = gsap.utils.toArray<HTMLCanvasElement>('canvas', root)
  const still = calm()
  const n = canvases.length
  const live = canvases.map((el) => ({ el, g: el.getContext('2d')!, draw: MAKE[el.dataset.screen as keyof typeof MAKE]() as Screen, aim: null as Aim, wait: 0 }))
  let time = 1.4, frame = 0

  const paint = (s: (typeof live)[number], dt: number) => {
    const size = Math.max(200, Math.min(900, Math.round(s.el.clientWidth * Math.min(devicePixelRatio, 2))))
    if (s.el.width !== size) s.el.width = s.el.height = size
    s.g.setTransform(size / 520, 0, 0, size / 520, size / 2, size / 2)
    s.draw(s.g, time, dt, s.aim)
  }
  const tick = (_: number, ms: number) => {
    const dt = Math.min(ms, 60) / 1000
    time += dt
    frame++
    live.forEach((s, i) => {
      s.wait += dt
      const d = Math.abs(((i - where() + n * 1.5) % n) - n / 2)
      if (d > 1.7 || (d > 0.5 && frame % 3)) return
      paint(s, Math.min(s.wait, 0.1))
      s.wait = 0
    })
  }

  const offs = live.map((s) => {
    const at = (e: PointerEvent) => {
      const r = s.el.getBoundingClientRect()
      s.aim = { x: ((e.clientX - r.left) / r.width - 0.5) * 520, y: ((e.clientY - r.top) / r.height - 0.5) * 520 }
      if (still) paint(s, 0.4)
    }
    const off = (e: PointerEvent) => { if (e.pointerType === 'mouse') s.aim = null }
    s.el.addEventListener('pointermove', at)
    s.el.addEventListener('pointerdown', at)
    s.el.addEventListener('pointerleave', off)
    return () => { s.el.removeEventListener('pointermove', at); s.el.removeEventListener('pointerdown', at); s.el.removeEventListener('pointerleave', off) }
  })
  /** A touch stays put until the next instrument comes round. */
  const letGo = () => live.forEach((s) => { s.aim = null })

  const first = () => { live.forEach((s) => { for (let i = 0; i < 45; i++) paint(s, 0.1) }) }
  first()
  document.fonts?.load('700 20px "Barlow Condensed"').then(() => live.forEach((s) => paint(s, 0)), () => {})

  let on = false
  const run = (next: boolean) => {
    if (next === on || still) return
    on = next
    if (on) gsap.ticker.add(tick); else gsap.ticker.remove(tick)
  }
  const ctx = gsap.context(() => {
    ScrollTrigger.create({ trigger: root.querySelector('.wheel'), start: 'top bottom', end: 'bottom top', onToggle: (self) => run(self.isActive) })
    if (still) return
    const q = gsap.utils.selector(root)
    gsap.timeline({ scrollTrigger: { trigger: q('.section-title')[0], start: 'top 84%' } })
      .from(q('.section-title [data-letter]'), { yPercent: 90, opacity: 0, rotation: () => gsap.utils.random(-16, 16), transformOrigin: '50% 100%', duration: 0.9, stagger: 0.045, ease: 'back.out(1.7)' })
      .from(q('.section-lead'), { y: 24, opacity: 0, duration: 0.8, ease: 'power3.out' }, 0.3)
  }, root)
  return { letGo, stop: () => { run(false); offs.forEach((f) => f()); ctx.revert() } }
}
