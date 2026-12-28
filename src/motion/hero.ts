import { ScrollTrigger, calm, gsap, hasMouse, whenReady } from './setup'
import { MODES, mix, onSignal, redraw, ride, signal, tick } from './signal'

export function heroMotion(root: HTMLElement) {
  const q = gsap.utils.selector(root)
  const stage = q('[data-stage]')[0] as HTMLElement
  const letters = q('[data-letter]') as unknown as SVGGElement[]
  const spreads = q('[data-spread]') as unknown as SVGGElement[]
  const riders = q('[data-ride]') as unknown as SVGGElement[]
  const unit = () => stage.clientWidth / 1440
  const phone = matchMedia('(max-width: 600px)').matches
  const cleanups: (() => void)[] = []

  /* ---------- the title rides the signal ---------- */

  // Where each letter sits along the whole title, 0 to 1. Phones stack two words, so both start at 0.
  const box = riders.map((r) => r.getBBox())
  const words = q('.lettering') as unknown as SVGSVGElement[]
  const width = words.map((s) => s.viewBox.baseVal.width)
  const at = riders.map((r, i) => {
    const second = r.ownerSVGElement === words[1]
    const mid = box[i].x + box[i].width / 2
    return phone ? mid / 987 : (mid + (second ? width[0] + 50 : 0)) / 987
  })
  if (!calm()) {
    cleanups.push(onSignal(() => {
      const { w } = mix()
      riders.forEach((r, i) => {
        const { stretch, dx, dy } = ride(at[i], signal.time, w)
        const cy = box[i].y + box[i].height / 2
        r.setAttribute('transform', `translate(${dx.toFixed(2)} ${(cy + dy).toFixed(2)}) scale(1 ${stretch.toFixed(4)}) translate(0 ${-cy})`)
      })
    }))
  }

  // Only runs while the hero is on screen.
  const beat = (_: number, delta: number) => tick(Math.min(delta, 60) / 1000)
  let running = false
  const run = (on: boolean) => {
    if (calm() || on === running) return
    running = on
    if (on) gsap.ticker.add(beat)
    else gsap.ticker.remove(beat)
  }
  const onScreen = ScrollTrigger.create({
    trigger: root, start: 'top bottom', end: 'bottom top',
    onToggle: (self) => run(self.isActive),
  })
  run(onScreen.isActive)
  cleanups.push(() => run(false))

  if (calm()) {
    signal.angle = MODES[0].angle
    redraw()
    return () => { cleanups.forEach((fn) => fn()); onScreen.kill() }
  }

  const ctx = gsap.context(() => {
    /* ---------- entrance ---------- */
    const rnd = gsap.utils.random
    const intro = gsap.timeline({ paused: true, defaults: { ease: 'expo.out' } })
      .from(letters, {
        y: 172, opacity: 0, scale: 0.5, rotation: () => rnd(-30, 30), transformOrigin: '50% 100%',
        duration: 1.4, stagger: 0.06, ease: 'back.out(1.5)',
      }, 0.45)
      // The white floor slides up into place under everything.
      .from(q('.hero-band'), { y: () => 760 * unit(), duration: 1.5 }, 0.05)
      .from(q('[data-intro="radio"]'), { yPercent: 30, scale: 0.55, opacity: 0, transformOrigin: '50% 60%', duration: 1.6 }, 0.25)
      .from(q('[data-intro="tin"]'), { xPercent: 60, rotation: 14, opacity: 0, duration: 1.5 }, 0.35)
      .from(q('[data-intro="wires"]'), { xPercent: -60, rotation: -18, opacity: 0, duration: 1.5 }, 0.35)
      .from(q('[data-intro="chip"]'), {
        // They pop up out of the radio, so nothing crosses the title.
        y: () => 300 * unit(), scale: 0.2, rotation: () => rnd(-120, 120), opacity: 0, duration: 1.3, stagger: 0.12, ease: 'back.out(1.3)',
      }, 0.8)
      // Takes over from the loader's wave, which has just arrived in the same place. See Loader.tsx.
      .from(q('.hero-waves'), { opacity: 0, duration: 0.5, ease: 'none' }, 0.85)
      .from(q('[data-intro="button"]'), { y: 40, scale: 0.7, opacity: 0, duration: 1 }, 0.9)
      .to(signal, { energy: 1, duration: 0.5, ease: 'none' }, 1.1)
    cleanups.push(whenReady(() => intro.play()))

    /* ---------- idle floating ---------- */
    const floats = [...q('[data-float="chip"]'), ...q('[data-float="wires"]')].map((el, i) =>
      gsap.to(el, {
        y: () => rnd(9, 14) * (i % 2 ? 1 : -1) * unit(), rotation: rnd(3, 7) * (i % 2 ? -1 : 1),
        duration: rnd(2.2, 3.4), ease: 'sine.inOut', yoyo: true, repeat: -1, delay: 0.25 * i,
      }))
    ScrollTrigger.create({
      trigger: root, start: 'top bottom', end: 'bottom top',
      onToggle: (self) => floats.forEach((f) => (self.isActive ? f.resume() : f.pause())),
    })

    /* ---------- scrolling ---------- */
    const spread = phone ? 5 : 14
    const s = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: root, start: 'top top', end: 'bottom top', scrub: 1, invalidateOnRefresh: true },
    })
      .to(q('[data-scroll="title"]'), { yPercent: phone ? -30 : -70, opacity: 0.25, scale: 0.92 }, 0)
      .to(q('[data-scroll="waves"]'), { yPercent: -30, opacity: 0 }, 0)
      .to(spreads, { x: (i) => (i < 6 ? i - 5.5 : i - 4.5) * spread }, 0)
      .to(q('[data-scroll="radio"]'), { scale: 1.14, transformOrigin: '50% 61%' }, 0)
      .to(q('[data-scroll="tin"]'), { xPercent: 22, yPercent: 20, rotation: 9 }, 0)
      .to(q('[data-scroll="wires"]'), { xPercent: -24, yPercent: 26, rotation: -10 }, 0)
    q('.hero-chip').forEach((c: HTMLElement) => {
      s.to(c.querySelector('[data-scroll]'), { y: () => -Number(c.dataset.rise) * unit(), rotation: 28 }, 0)
    })

    /* ---------- mouse ---------- */
    if (hasMouse()) {
      const soft = { duration: 1.2, ease: 'power3' }
      const tiltX = gsap.quickTo(stage, 'rotationX', soft)
      const tiltY = gsap.quickTo(stage, 'rotationY', soft)
      const layers = q('[data-depth]').map((el: HTMLElement) => ({
        depth: Number(el.dataset.depth),
        x: gsap.quickTo(el, 'x', { duration: 1, ease: 'power3' }),
        y: gsap.quickTo(el, 'y', { duration: 1, ease: 'power3' }),
      }))
      const move = (e: PointerEvent) => {
        if (!onScreen.isActive || e.pointerType === 'touch') return
        const x = (e.clientX / innerWidth) * 2 - 1
        const y = (e.clientY / innerHeight) * 2 - 1
        tiltY(x * 4)
        tiltX(y * -3)
        const u = unit()
        for (const l of layers) { l.x(x * l.depth * u); l.y(y * l.depth * u) }
      }
      window.addEventListener('pointermove', move, { passive: true })
      cleanups.push(() => window.removeEventListener('pointermove', move))
    }
  }, root)

  return () => {
    cleanups.forEach((fn) => fn())
    onScreen.kill()
    ctx.revert()
  }
}
