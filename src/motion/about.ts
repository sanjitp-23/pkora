import { ScrollTrigger, calm, gsap, hasMouse } from './setup'

export function aboutMotion(root: HTMLElement) {
  const q = gsap.utils.selector(root)
  const swaps = q('[data-swap]') as HTMLElement[]
  if (calm()) {
    gsap.set(swaps.slice(1), { display: 'none' })
    return () => { gsap.set(swaps, { clearProps: 'all' }) }
  }
  const cleanups: (() => void)[] = []
  const unit = () => (q('.about-scene')[0] as HTMLElement).clientWidth / 1440
  const rnd = gsap.utils.random

  const ctx = gsap.context(() => {
    /* ---------- heading ---------- */
    gsap.timeline({ scrollTrigger: { trigger: q('.section-title')[0], start: 'top 82%' } })
      .from(q('[data-letter]'), { yPercent: 90, opacity: 0, rotation: () => rnd(-16, 16), transformOrigin: '50% 100%', duration: 0.9, stagger: 0.045, ease: 'back.out(1.7)' })
      .from(q('.section-title i'), { scaleX: 0, duration: 1.2, ease: 'expo.out' }, 0.15)

    /* ---------- words light up with the scroll ---------- */
    gsap.fromTo(q('[data-word]'), { opacity: 0.12 }, {
      opacity: 1, ease: 'none', stagger: 0.5,
      scrollTrigger: { trigger: q('.about-text')[0], start: 'top 80%', end: 'bottom 62%', scrub: 0.6 },
    })

    /* ---------- the changing word ---------- */
    const chars = swaps.map((s) => [...s.children])
    gsap.set(chars.slice(1).flat(), { yPercent: 110 })
    const swap = gsap.timeline({ repeat: -1, paused: true })
    swaps.forEach((_, i) => {
      const next = chars[(i + 1) % chars.length]
      swap
        .to(chars[i], { yPercent: -110, duration: 0.5, stagger: 0.03, ease: 'power3.in' }, '+=1.9')
        .fromTo(next, { yPercent: 110 }, { yPercent: 0, duration: 0.6, stagger: 0.03, ease: 'power3.out', immediateRender: false }, '-=0.3')
    })

    /* ---------- photo and floating parts ---------- */
    const scene = q('.about-scene')[0]
    const rise = { trigger: scene, start: 'top bottom', end: 'top 22%', scrub: 1, invalidateOnRefresh: true }
    gsap.from(q('[data-photo]'), { y: () => 300 * unit(), ease: 'none', scrollTrigger: rise })
    q('[data-part]').forEach((p: HTMLElement, i: number) => {
      gsap.fromTo(p, { y: () => Number(p.dataset.part) * unit(), rotation: i % 2 ? 50 : -50 }, {
        y: () => -Number(p.dataset.part) * 0.55 * unit(), rotation: i % 2 ? -22 : 22, ease: 'none',
        scrollTrigger: { trigger: scene, start: 'top bottom', end: 'bottom top', scrub: 1, invalidateOnRefresh: true },
      })
    })
    const floats = q('[data-float]').map((el: HTMLElement, i: number) => gsap.to(el, {
      y: rnd(8, 14) * (i % 2 ? 1 : -1), rotation: rnd(4, 8) * (i % 2 ? -1 : 1), duration: rnd(2.2, 3.4),
      ease: 'sine.inOut', yoyo: true, repeat: -1, paused: true,
    }))

    // Nothing here moves while it is off screen.
    let seen = false
    ScrollTrigger.create({
      trigger: root, start: 'top bottom', end: 'bottom top',
      onToggle: (self) => {
        seen = self.isActive
        for (const t of [swap, ...floats]) if (seen) t.play(); else t.pause()
      },
    })

    if (hasMouse()) {
      const layers = q('[data-depth]').map((el: HTMLElement) => ({
        depth: Number(el.dataset.depth),
        x: gsap.quickTo(el, 'x', { duration: 1, ease: 'power3' }),
        y: gsap.quickTo(el, 'y', { duration: 1, ease: 'power3' }),
      }))
      const move = (e: PointerEvent) => {
        if (!seen || e.pointerType === 'touch') return
        const x = (e.clientX / innerWidth) * 2 - 1, y = (e.clientY / innerHeight) * 2 - 1, u = unit()
        for (const l of layers) { l.x(x * l.depth * u); l.y(y * l.depth * 0.6 * u) }
      }
      window.addEventListener('pointermove', move, { passive: true })
      cleanups.push(() => window.removeEventListener('pointermove', move))
    }
  }, root)

  return () => { cleanups.forEach((fn) => fn()); ctx.revert() }
}
