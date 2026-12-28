import { ScrollTrigger, calm, gsap, hasMouse } from './setup'

type Options = {
  start: number
  /** Seconds each item stays still, and seconds it takes to move on by itself. */
  rest: number
  move: number
  /** Distance between neighbours, and the width of one item, in design pixels. */
  gap: number
  width: number
  /** Puts one item in place. d is how far it is from the middle, k the size of a design pixel. */
  place: (item: HTMLElement, d: number, k: number, fan: number) => void
  onMove?: (pos: number, count: number) => void
  onChange: (i: number) => void
}

/** Experience cards: each step back is deeper and more turned. */
export const placeCard: Options['place'] = (c, d, k, fan) => {
  const far = Math.abs(d)
  c.style.transform = `translate3d(${d * 573 * k * fan}px,0,${-far * 170 * k}px) rotateY(${-d * 18 * fan}deg) scale(${1 - 0.174 * Math.min(far, 1)})`
}
/** Round instruments: they roll along like wheels. */
export const placeWheel: Options['place'] = (c, d, k, fan) => {
  c.style.transform = `translate3d(${d * 680 * k * fan}px,0,0)`
  c.style.setProperty('--roll', `${d * 45}deg`)
}

/**
 * Items on a ring. "pos" is which one is in the middle, and may be between two.
 * It moves on by itself until the visitor takes over.
 */
export function carousel(deck: HTMLElement, { start, rest, move: moveTime, gap, width, place, onMove, onChange }: Options) {
  const cards = gsap.utils.toArray<HTMLElement>('[data-card]', deck)
  const n = cards.length
  const still = calm()
  const s = { pos: start, fan: 1 }
  const mod = (v: number) => ((v % n) + n) % n
  let current = start
  let k = 1

  const draw = () => {
    cards.forEach((c, i) => {
      const d = mod(i - s.pos + n / 2) - n / 2 // -2 to 2, 0 is the middle
      const far = Math.abs(d)
      place(c, d, k, s.fan)
      // The card at the back swaps sides, so it is faded out by then.
      c.style.opacity = String(gsap.utils.clamp(0, 1, (1.95 - far) / 0.4))
      c.style.zIndex = String(100 - Math.round(far * 10))
      c.style.pointerEvents = far > 1.6 ? 'none' : ''
    })
    const p = mod(s.pos)
    onMove?.(p, n)
    const i = Math.round(p) % n
    if (i !== current) onChange((current = i))
  }
  const measure = () => { k = cards[0].offsetWidth / width; draw() }

  /* ---------- moving ---------- */

  let tween: gsap.core.Tween | undefined
  const glide = (pos: number, duration = moveTime, ease = 'power3.inOut') => {
    tween?.kill()
    tween = gsap.to(s, { pos, duration: still ? 0 : duration, ease, onUpdate: draw, onComplete: () => { s.pos = mod(Math.round(s.pos)); draw() } })
  }
  const aim = () => Math.round(tween?.isActive() ? (tween.vars.pos as number) : s.pos)
  const by = (step: number) => { mine(); glide(aim() + step, 0.9, 'power3.out') }
  const to = (i: number) => {
    mine()
    const d = mod(i - s.pos + n / 2) - n / 2
    if (Math.abs(d) > 0.01) glide(s.pos + d, 0.9 + Math.abs(d) * 0.15, 'power3.out')
  }

  /* ---------- moving by itself ---------- */

  let auto = !still, seen = false, over = false
  let timer: gsap.core.Tween | undefined
  const wait = () => {
    timer?.kill()
    if (auto && seen && !over) timer = gsap.delayedCall(rest, () => { glide(aim() + 1); timer = gsap.delayedCall(moveTime, wait) })
  }
  // Once the visitor has used it, it stays where they put it.
  const mine = () => { auto = false; timer?.kill() }

  const hold = (on: boolean) => () => { over = on; wait() }
  const enter = hold(true), leave = hold(false)
  deck.addEventListener('mouseenter', enter)
  deck.addEventListener('mouseleave', leave)

  /* ---------- dragging ---------- */

  let grip: { x: number; pos: number; last: number; t: number; v: number; moved: boolean; card: number } | undefined
  const down = (e: PointerEvent) => {
    if (e.button) return
    const card = cards.findIndex((c) => c.contains(e.target as Node))
    grip = { x: e.clientX, pos: s.pos, last: e.clientX, t: e.timeStamp, v: 0, moved: false, card }
  }
  const move = (e: PointerEvent) => {
    if (!grip) return
    if (!grip.moved) {
      if (Math.abs(e.clientX - grip.x) < 6) return
      grip.moved = true
      grip.x = e.clientX
      tween?.kill()
      grip.pos = s.pos
      mine()
      deck.setPointerCapture(e.pointerId)
      deck.classList.add('is-held')
    }
    const dt = Math.max(1, e.timeStamp - grip.t)
    grip.v = 0.6 * ((e.clientX - grip.last) / dt) + 0.4 * grip.v
    grip.last = e.clientX
    grip.t = e.timeStamp
    s.pos = grip.pos - (e.clientX - grip.x) / (gap * k)
    draw()
  }
  const up = (e: PointerEvent) => {
    const g = grip
    grip = undefined
    deck.classList.remove('is-held')
    if (!g) return
    if (!g.moved) {
      if (e.type === 'pointerup' && g.card >= 0 && g.card !== current) to(g.card)
      return
    }
    const v = e.timeStamp - g.t > 80 ? 0 : g.v
    const throwBy = gsap.utils.clamp(-0.9, 0.9, (-v * 260) / (gap * k))
    glide(Math.round(s.pos + throwBy), 0.9, 'power3.out')
  }
  deck.addEventListener('pointerdown', down)
  window.addEventListener('pointermove', move)
  window.addEventListener('pointerup', up)
  window.addEventListener('pointercancel', up)

  const ro = new ResizeObserver(measure)
  ro.observe(deck)
  measure()

  /* ---------- scroll and mouse ---------- */

  const ctx = gsap.context(() => {
    ScrollTrigger.create({ trigger: deck, start: 'top 75%', end: 'bottom 25%', onToggle: (self) => { seen = self.isActive; wait() } })
    if (still) return
    // The cards start stacked and fan out as they come up.
    gsap.fromTo(s, { fan: 0.35 }, { fan: 1, ease: 'none', onUpdate: draw, scrollTrigger: { trigger: deck, start: 'top bottom', end: 'top 45%', scrub: 0.8 } })
    gsap.from(deck, { y: () => 150 * k, ease: 'none', scrollTrigger: { trigger: deck.parentElement!, start: 'top bottom', end: 'top 45%', scrub: 0.8 } })
  })
  let off = () => {}
  const tilt = deck.querySelector('[data-tilt]')
  if (tilt && !still && hasMouse()) {
    const rx = gsap.quickTo(tilt, 'rotationX', { duration: 1.2, ease: 'power3' }), ry = gsap.quickTo(tilt, 'rotationY', { duration: 1.2, ease: 'power3' })
    const lean = (e: PointerEvent) => {
      if (!seen || e.pointerType === 'touch') return
      ry(((e.clientX / innerWidth) * 2 - 1) * 4)
      rx(((e.clientY / innerHeight) * 2 - 1) * -3)
    }
    window.addEventListener('pointermove', lean, { passive: true })
    off = () => { window.removeEventListener('pointermove', lean); gsap.killTweensOf(tilt); gsap.set(tilt, { clearProps: 'transform' }) }
  }

  const stop = () => {
    tween?.kill()
    timer?.kill()
    ro.disconnect()
    ctx.revert()
    off()
    deck.removeEventListener('mouseenter', enter)
    deck.removeEventListener('mouseleave', leave)
    deck.removeEventListener('pointerdown', down)
    window.removeEventListener('pointermove', move)
    window.removeEventListener('pointerup', up)
    window.removeEventListener('pointercancel', up)
  }
  return { by, to, stop }
}
