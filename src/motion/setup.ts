import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'

gsap.registerPlugin(ScrollTrigger)

export { gsap, ScrollTrigger }

export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches
export const hasMouse = () => matchMedia('(hover: hover) and (pointer: fine)').matches

/* ---------- smooth scrolling ---------- */

let lenis: Lenis | undefined

export function startScroll() {
  if (calm()) return () => {}
  const l = (lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 0.95 }))
  if (!isReady) l.stop()
  l.on('scroll', ScrollTrigger.update)
  const raf = (time: number) => l.raf(time * 1000)
  gsap.ticker.add(raf)
  gsap.ticker.lagSmoothing(0)
  return () => {
    gsap.ticker.remove(raf)
    l.destroy()
    if (lenis === l) lenis = undefined
  }
}

/** Glides to a section. Returns false if that section does not exist (yet). */
export function glideTo(hash: string) {
  const el = document.querySelector<HTMLElement>(hash)
  if (!el) return false
  if (lenis) lenis.scrollTo(hash === '#top' ? 0 : el, { duration: 1.4, easing: (t) => 1 - Math.pow(1 - t, 4) })
  else el.scrollIntoView()
  return true
}

let gliding = false
/** True while the page moves by itself to keep the board in view, so the menu stays out of the way. */
export const isGliding = () => gliding

/**
 * Follows an element that is changing height: its bottom ends at the bottom of the screen,
 * or its top at the top if it is taller. Any scroll by the visitor takes over.
 */
export function glideInto(el: HTMLElement, height: number, duration = 1.3) {
  const top = el.getBoundingClientRect().top + scrollY
  const y = Math.max(0, height > innerHeight ? top - 24 : top + height - innerHeight)
  const l = lenis
  if (!l) { scrollTo(0, y); return () => {} }
  const at = { y: scrollY }
  const inputs = ['wheel', 'touchstart', 'keydown'] as const
  gliding = true
  const stop = () => { gliding = false; tween.kill(); inputs.forEach((n) => window.removeEventListener(n, stop)) }
  const tween = gsap.to(at, { y, duration, ease: 'power3.inOut', onUpdate: () => { l.resize(); l.scrollTo(at.y, { immediate: true }) }, onComplete: () => stop() })
  inputs.forEach((n) => window.addEventListener(n, stop, { passive: true }))
  return stop
}

/** Holds the page still while a pop-up is open. */
export function freeze(on: boolean) {
  if (lenis) { if (on) lenis.stop(); else lenis.start() }
  else document.documentElement.style.overflow = on ? 'hidden' : ''
}

/* ---------- "the loader has finished" ---------- */

let isReady = false
const waiting = new Set<() => void>()

export function markReady() {
  if (isReady) return
  isReady = true
  ScrollTrigger.refresh() // fonts are in, so heights are final
  lenis?.start()
  waiting.forEach((fn) => fn())
  waiting.clear()
}

export function whenReady(fn: () => void) {
  if (isReady) {
    fn()
    return () => {}
  }
  waiting.add(fn)
  return () => { waiting.delete(fn) }
}
