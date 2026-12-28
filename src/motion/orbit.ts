import { ScrollTrigger, calm, gsap, hasMouse } from './setup'

const TURN = 27 // seconds for one trip round
const TAU = Math.PI * 2

/**
 * Chips circling the porthole on a tilted ring. Everything is worked out from one angle.
 * Scrolling and dragging give it a push, pointing at a chip slows it down.
 */
export function orbitMotion(root: HTMLElement) {
  const orbit = root.querySelector<HTMLElement>('.orbit')!
  const rings = gsap.utils.toArray<SVGElement>('.orbit-ring', orbit)
  const chips = gsap.utils.toArray<HTMLElement>('[data-chip]', orbit)
  const still = calm()
  const phone = matchMedia('(max-width: 600px)')
  const S = { angle: 0.5, tilt: 0, lean: 0, open: 1, slow: 1, push: 0 }
  const lit = chips.map(() => ({ k: 0 })) // 1 = picked out, -1 = held back
  let u = 1, lay = '', wide = 500

  const draw = () => {
    // Phones: narrower and steeper, so the chips stay on the screen and clear of his face.
    const rx = wide * S.open, ry = (phone.matches ? 235 : 158) + S.tilt * 60
    const roll = S.lean * 0.12
    chips.forEach((c, i) => {
      const a = S.angle + (i / chips.length) * TAU
      const near = Math.sin(a) // 1 = in front, -1 = behind
      const x0 = Math.cos(a) * rx * (1 + near * 0.06), y0 = near * ry
      const x = x0 * Math.cos(roll) - y0 * Math.sin(roll), y = x0 * Math.sin(roll) + y0 * Math.cos(roll)
      const up = lit[i].k
      const s = (0.86 + near * 0.3) * (1 + up * (up > 0 ? 0.22 : 0.1))
      c.style.transform = `translate3d(${x * u}px,${y * u}px,0) translate(-50%,-50%) scale(${s})`
      // Changing the stacking order is slow, so only when it really changes.
      const z = String(near > 0 ? 30 + Math.round(near * 5) : 10 + Math.round(near * 5))
      if (c.style.zIndex !== z) c.style.zIndex = z
      c.style.opacity = String(gsap.utils.clamp(0, 1, (0.8 + near * 0.32 + Math.max(up, 0)) * (1 + Math.min(up, 0) * 0.72)))
    })
    const lie = `rotate(${roll.toFixed(4)}rad) scale(${(rx / 500).toFixed(3)},${(ry / 158).toFixed(3)})`
    if (lie !== lay) for (const r of rings) r.style.transform = lie
    lay = lie
  }
  const measure = () => { u = orbit.clientWidth / 1440; wide = Math.min(500, root.clientWidth / u / 2 - 115); draw() }
  const ro = new ResizeObserver(measure)
  ro.observe(orbit)
  measure()

  /** Picks out the chips of one group for a few seconds. */
  let back: gsap.core.Tween | undefined
  const light = (names: string[]) => {
    back?.kill()
    const on = chips.map((c) => names.includes(c.dataset.chip!))
    const set = (k: (i: number) => number) => lit.forEach((l, i) => gsap.to(l, { k: k(i), duration: still ? 0 : 0.6, ease: 'power3.out', overwrite: true, onUpdate: draw }))
    set((i) => (on.some(Boolean) ? (on[i] ? 1 : -1) : 0))
    back = gsap.delayedCall(4, () => set(() => 0))
  }

  let seen = false
  const tick = (_: number, ms: number) => {
    const dt = Math.min(ms, 50) / 1000
    S.angle += (TAU / TURN) * dt * S.slow + S.push * dt
    S.push *= Math.pow(0.12, dt)
    draw()
  }
  const run = (on: boolean) => {
    if (on === seen) return
    seen = on
    if (still) return
    if (on) gsap.ticker.add(tick); else gsap.ticker.remove(tick)
  }

  /* ---------- drag to spin ---------- */

  let grip: { x: number; t: number; v: number } | undefined
  const per = () => 1 / (wide * u) // turning per pixel, as if the front chip is held
  const down = (e: PointerEvent) => { if (!e.button) grip = { x: e.clientX, t: e.timeStamp, v: 0 } }
  const move = (e: PointerEvent) => {
    if (!grip) return
    const dx = e.clientX - grip.x, dt = Math.max(1, e.timeStamp - grip.t)
    grip.v = 0.6 * (dx / dt) + 0.4 * grip.v
    grip.x = e.clientX
    grip.t = e.timeStamp
    S.angle -= dx * per()
    S.push = 0
    if (still) draw()
  }
  const up = (e: PointerEvent) => {
    if (grip && !still && e.timeStamp - grip.t < 80) S.push = gsap.utils.clamp(-7, 7, -grip.v * 1000 * per())
    grip = undefined
  }
  orbit.addEventListener('pointerdown', down)
  window.addEventListener('pointermove', move)
  window.addEventListener('pointerup', up)
  window.addEventListener('pointercancel', up)
  const slow = () => gsap.to(S, { slow: 0.12, duration: 0.5, overwrite: 'auto' }), go = () => gsap.to(S, { slow: 1, duration: 0.9, overwrite: 'auto' })
  if (!still && hasMouse()) chips.forEach((c) => { c.addEventListener('pointerenter', slow); c.addEventListener('pointerleave', go) })

  const lean = (e: PointerEvent) => {
    if (!seen || e.pointerType === 'touch') return
    gsap.to(S, { lean: (e.clientX / innerWidth) * 2 - 1, tilt: (e.clientY / innerHeight) * 2 - 1, duration: 1.2, ease: 'power3', overwrite: 'auto' })
  }
  if (!still && hasMouse()) window.addEventListener('pointermove', lean, { passive: true })

  const ctx = gsap.context(() => {
    ScrollTrigger.create({
      trigger: orbit, start: 'top bottom', end: 'bottom top', onToggle: (self) => run(self.isActive),
      onUpdate: (self) => { if (!still && !grip) S.push = gsap.utils.clamp(-2.4, 2.4, S.push + self.getVelocity() / 9000) },
    })
    if (still) return
    const q = gsap.utils.selector(root)
    gsap.timeline({ scrollTrigger: { trigger: q('.section-title')[0], start: 'top 84%' } })
      .from(q('.section-title [data-letter]'), { yPercent: 90, opacity: 0, rotation: () => gsap.utils.random(-16, 16), transformOrigin: '50% 100%', duration: 0.9, stagger: 0.05, ease: 'back.out(1.7)' })
      .from(q('.section-lead'), { y: 24, opacity: 0, duration: 0.8, ease: 'power3.out' }, 0.3)
    // The window opens, he leans out, and the chips fly out from behind it into orbit.
    gsap.timeline({ scrollTrigger: { trigger: orbit, start: 'top 70%' } })
      .from(q('.porthole'), { scale: 0.4, opacity: 0, rotation: -50, duration: 1.1, ease: 'back.out(1.5)' })
      .from(q('.porthole-man'), { yPercent: 46, opacity: 0, duration: 1, ease: 'back.out(1.4)' }, 0.45)
      .from(S, { open: 0.1, duration: 1.6, ease: 'expo.out' }, 0.35)
      .from(S, { push: 5, duration: 0.01 }, 0.35)
      .from(q('.orbit-ring'), { opacity: 0, duration: 0.9 }, 0.9)
      .from(q('[data-chip] > *'), { scale: 0, duration: 0.8, stagger: 0.04, ease: 'back.out(1.8)' }, 0.35)
  }, root)

  const stop = () => {
    run(false)
    back?.kill()
    gsap.killTweensOf([S, ...lit])
    ro.disconnect()
    ctx.revert()
    orbit.removeEventListener('pointerdown', down)
    window.removeEventListener('pointermove', move)
    window.removeEventListener('pointerup', up)
    window.removeEventListener('pointercancel', up)
    window.removeEventListener('pointermove', lean)
    chips.forEach((c) => { c.removeEventListener('pointerenter', slow); c.removeEventListener('pointerleave', go) })
  }
  return { light, stop }
}
