import { calm, gsap } from './setup'

/** Grows the pop-up out of the part that was pressed, and puts it back again afterwards. */
export function popup(dialog: HTMLElement, piece: () => HTMLElement | null) {
  const back = dialog.querySelector('.pop-back')!, art = dialog.querySelector('.pop-art')!
  const cross = dialog.querySelector('.pop-close')!
  const lines = () => dialog.querySelectorAll('[data-line]')
  let tl: gsap.core.Timeline | undefined

  // How to lay the large picture exactly over the small one on the board.
  const over = () => {
    gsap.set(art, { x: 0, y: 0, scale: 1 })
    const a = art.getBoundingClientRect(), b = piece()?.getBoundingClientRect()
    if (!b) return { x: 0, y: 40, scale: 0.8, at: '50% 50%' }
    const cx = b.left + b.width / 2, cy = b.top + b.height / 2
    return { x: cx - (a.left + a.width / 2), y: cy - (a.top + a.height / 2), scale: b.width / a.width, at: `${cx}px ${cy}px` }
  }
  const hide = (on: boolean) => { const p = piece(); if (p) p.style.visibility = on ? 'hidden' : '' }

  const enter = () => {
    tl?.kill()
    if (calm()) return
    const o = over()
    hide(true)
    tl = gsap.timeline()
      .fromTo(cross, { opacity: 0 }, { opacity: 1, duration: 0.4 }, 0.5)
      .fromTo(back, { clipPath: `circle(0px at ${o.at})` }, { clipPath: `circle(150vmax at ${o.at})`, duration: 0.9, ease: 'power3.inOut' }, 0)
      .fromTo(art, { x: o.x, y: o.y, scale: o.scale, rotation: 0 }, { x: 0, y: 0, scale: 1, duration: 1.05, ease: 'expo.inOut' }, 0)
      .fromTo(lines(), { y: 46, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, stagger: 0.07, ease: 'power3.out' }, 0.5)
  }
  const leave = (done: () => void) => {
    tl?.kill()
    if (calm()) return done()
    const from = { x: gsap.getProperty(art, 'x') as number, y: gsap.getProperty(art, 'y') as number, scale: gsap.getProperty(art, 'scale') as number }
    const o = over()
    gsap.set(art, from)
    tl = gsap.timeline({ onComplete: () => { hide(false); done(); gsap.set([back, art, ...lines()], { clearProps: 'all' }) } })
      .to(cross, { opacity: 0, duration: 0.2 }, 0)
      .to(lines(), { y: 20, opacity: 0, duration: 0.25, stagger: 0.02, ease: 'power2.in' }, 0)
      .to(art, { x: o.x, y: o.y, scale: o.scale, duration: 0.75, ease: 'power3.inOut' }, 0.05)
      .to(back, { clipPath: `circle(0px at ${o.at})`, duration: 0.75, ease: 'power3.inOut' }, 0.05)
  }
  /** After "Next part": the new part swings in where the last one was. */
  const swap = () => {
    tl?.kill()
    if (calm()) return
    hide(true)
    gsap.set(back, { clearProps: 'clipPath' })
    tl = gsap.timeline()
      .fromTo(art, { x: () => -innerWidth * 0.3, y: 0, scale: 0.7, rotation: -20, opacity: 0 }, { x: 0, scale: 1, rotation: 0, opacity: 1, duration: 0.9, ease: 'expo.out' }, 0)
      .fromTo(lines(), { y: 36, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, stagger: 0.05, ease: 'power3.out' }, 0.05)
  }
  return { enter, leave, swap, show: () => hide(false), stop: () => { tl?.kill(); hide(false) } }
}
