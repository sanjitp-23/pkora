import { ScrollTrigger, calm, gsap } from './setup'

/** The scrolling words. They speed up with the page and lean into the direction of travel. */
export function footerMotion(root: HTMLElement) {
  if (calm()) return () => {}
  const row = root.querySelector<HTMLElement>('.ticker-row')!
  let x = 0, push = 0, half = 1, on = false
  const measure = () => { half = row.scrollWidth / 2 }
  const ro = new ResizeObserver(measure)
  ro.observe(row)
  measure()
  const tick = (_: number, ms: number) => {
    const dt = Math.min(ms, 60) / 1000
    push *= Math.pow(0.06, dt)
    x = (x + (half / 26) * (1 + push) * dt) % half
    row.style.transform = `translate3d(${-x.toFixed(1)}px,0,0)`
  }
  const st = ScrollTrigger.create({
    trigger: root, start: 'top bottom', end: 'max',
    onToggle: (self) => {
      if (self.isActive === on) return
      on = self.isActive
      if (on) gsap.ticker.add(tick); else gsap.ticker.remove(tick)
    },
    onUpdate: (self) => { push = Math.max(push, Math.min(5, Math.abs(self.getVelocity()) / 420)) },
  })
  return () => { gsap.ticker.remove(tick); ro.disconnect(); st.kill(); row.style.transform = '' }
}
