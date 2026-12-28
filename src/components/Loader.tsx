import { useEffect, useRef, useState } from 'react'
import { content } from '../content'
import lettering from '../lettering.json'
import { calm, gsap, markReady } from '../motion/setup'
import { MODES, mix, signal, wave } from '../motion/signal'
import { warmUp } from '../motion/warm'

const { pkora } = lettering
const TICKS = 41

/**
 * The page tunes itself in like a radio: static clears, the name is traced like a circuit and fills.
 * Then the name flies to its place in the menu and the wave carries on into the home page.
 */
export function Loader() {
  const root = useRef<HTMLDivElement>(null)
  const [locked, setLocked] = useState(false)
  const [gone, setGone] = useState(false)

  useEffect(() => {
    const el = root.current!
    const one = <T extends Element>(s: string) => el.querySelector<T>(s)!
    const c = one<HTMLCanvasElement>('canvas'), g = c.getContext('2d')!
    const word = one<SVGSVGElement>('.loader-word'), needle = one<HTMLElement>('.loader-scale b'), count = one<HTMLElement>('.loader-count')
    const lines = [...el.querySelectorAll<SVGPathElement>('[data-line]')]
    const quiet = calm()
    const p = { v: 0, travel: 0, fade: 1 }
    let alive = true, W = 0, H = 0, middle = 0, home = 0, tall = 0

    const measure = () => {
      const dpr = Math.min(devicePixelRatio || 1, 2)
      W = c.clientWidth; H = c.clientHeight
      c.width = Math.round(W * dpr); c.height = Math.round(H * dpr)
      g.setTransform(dpr, 0, 0, dpr, 0, 0)
      const r = word.getBoundingClientRect()
      middle = r.top + r.height * 0.5
    }

    // The same wave as the one on the home page, so one can take over from the other. See WaveField.tsx.
    const draw = () => {
      const { w, noise } = mix(), clear = Math.pow(p.v / 100, 1.5)
      const unit = document.querySelector('.hero-stage')!.clientWidth / 1440
      const title = 987 * unit, left = (W - title) / 2, hiss = Math.max(noise * 0.8, 1 - clear)
      const y0 = middle + (home - middle) * p.travel
      const amp = 0.4 * (tall || 360 * unit) * (0.72 + signal.energy * 0.28) * (0.3 + 0.35 * clear + 0.35 * p.travel)
      g.clearRect(0, 0, W, H)
      g.globalAlpha = p.fade
      const dots = quiet ? 0 : hiss * (1 - p.travel) * Math.min(620, W * 0.55)
      for (let i = 0; i < dots; i++) {
        g.fillStyle = `rgba(255,255,255,${0.06 + Math.random() * 0.26})`
        g.fillRect(Math.random() * W, y0 + (Math.random() + Math.random() - 1) * H * 0.3, 1 + Math.random() * 3, 1.4)
      }
      const ink = g.createLinearGradient(0, 0, W, 0)
      for (const [at, a] of [[0, 0], [0.16, 0.75], [0.3, 0.3], [0.7, 0.3], [0.84, 0.75], [1, 0]]) ink.addColorStop(at, `rgba(244,181,68,${a})`)
      g.strokeStyle = ink
      g.lineWidth = Math.max(1, 2.4 * Math.max(unit, 0.6))
      g.lineJoin = 'round'
      g.beginPath()
      const step = W < 700 ? 2 : 3
      for (let x = 0; x <= W; x += step) {
        const y = wave((x - left) / title, signal.time, w) * (1 - hiss * 0.5) + (Math.random() - 0.5) * hiss * (quiet ? 0 : 1.3)
        if (x) g.lineTo(x, y0 - y * amp); else g.moveTo(x, y0 - y * amp)
      }
      g.stroke()
      count.textContent = String(Math.round(p.v))
      needle.style.left = `${p.v}%`
      // The letters are traced one after another.
      lines.forEach((l, i) => {
        const k = gsap.utils.clamp(0, 1, (p.v / 100) * 1.5 - i * 0.12)
        l.style.strokeDashoffset = String(1 - k)
      })
    }

    measure()
    window.addEventListener('resize', measure)
    if (!quiet) {
      signal.angle = 70
      gsap.set('.loader-dot', { scale: 0, transformOrigin: '50% 50%' })
    }
    const climb = gsap.timeline()
      .to(p, { v: 86, duration: quiet ? 0.2 : 2.2, ease: 'power2.out' })
    // The dial passes digital and FM on its way to AM, where the home page starts.
    if (!quiet) climb.to(signal, { angle: MODES[0].angle + 14, duration: 2.2, ease: 'power1.inOut' }, 0)
    gsap.ticker.add(draw)

    let out: gsap.core.Timeline | undefined
    const finish = () => {
      if (!alive || out) return
      climb.kill()
      warm.end()
      // With animations off this is the end of it. Otherwise the hand-over removes the loader.
      out = gsap.timeline({ onComplete: () => { if (quiet) setGone(true) } })
        .to(p, { v: 100, duration: 0.5, ease: 'power2.inOut', onComplete: () => setLocked(true) })
        .to(signal, { angle: MODES[0].angle, duration: quiet ? 0 : 0.5, ease: 'power2.out' }, 0)
        .to('[data-fill]', { opacity: 1, duration: 0.35, stagger: 0.06, ease: 'power2.out' }, 0.25)
      if (quiet) out.to(el, { opacity: 0, duration: 0.3, onStart: markReady })
      else out
        .to('.loader-dot', { scale: 1, duration: 0.45, ease: 'back.out(3)' }, 0.5)
        .add(() => handOver(), '+=0.25')
    }

    const handOver = () => {
      const nav = document.querySelector<HTMLElement>('.nav')!, pill = nav.querySelector<HTMLElement>('.nav-pill')!, box = document.querySelector<HTMLElement>('.hero-waves')!
      const logo = [...nav.querySelectorAll<SVGSVGElement>('.nav-logo svg')].find((s) => s.clientWidth > 0)!
      // The menu fades in where it belongs, so the name has a fixed place to land.
      nav.style.transition = 'none'
      nav.classList.remove('is-away')
      const from = word.querySelector('[data-line]')!.getBoundingClientRect(), to = logo.querySelector('path')!.getBoundingClientRect()
      const all = word.getBoundingClientRect(), k = to.width / from.width
      const wave = box.getBoundingClientRect(), top = scrollY < 40
      home = wave.top + wave.height / 2
      tall = wave.height
      const short = logo.classList.contains('logo-short')
      el.style.background = 'none' // the home page behind it has the same ground
      el.style.pointerEvents = 'none'
      logo.style.visibility = 'hidden'
      markReady()
      const done = () => { logo.style.visibility = ''; nav.style.transition = ''; setGone(true) }
      out = gsap.timeline({ onComplete: done })
        .to('.loader-tune', { y: 30, opacity: 0, duration: 0.4, ease: 'power2.in' }, 0)
        .to('.loader-word .trace, .loader-word .via, [data-line]', { opacity: 0, duration: 0.4 }, 0.1)
        .to(word, {
          x: to.left - all.left - (from.left - all.left) * k, y: to.top - all.top - (from.top - all.top) * k, scale: k,
          transformOrigin: '0 0', duration: 1.05, ease: 'expo.inOut',
        }, 0)
        .to(p, { travel: top ? 1 : 0, duration: 0.95, ease: 'power3.inOut' }, 0)
        .to(p, { fade: 0, duration: 0.5, ease: 'none' }, top ? 0.85 : 0)
        .fromTo(pill, { opacity: 0 }, { opacity: 1, duration: 0.6, ease: 'power1.inOut', clearProps: 'opacity' }, 0.45)
        .from(nav.querySelectorAll('li'), { y: -16, opacity: 0, duration: 0.6, stagger: 0.06, ease: 'power3.out', clearProps: 'all' }, 0.6)
      if (short) out.to('.loader-word [data-rest]', { opacity: 0, duration: 0.45 }, 0.25)
    }

    const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
    const warm = warmUp()
    // Pictures marked lazy only load near the screen, so waiting for them would never end.
    const pictures = [...document.images].filter((i) => i.loading !== 'lazy' && !i.complete).map((i) =>
      new Promise((r) => { i.addEventListener('load', r, { once: true }); i.addEventListener('error', r, { once: true }) }))
    Promise.race([
      Promise.all([Promise.all([...pictures, document.fonts?.ready]).then(warm.run), wait(quiet ? 200 : 1900)]),
      wait(7000), // never keep a visitor waiting on a slow connection
    ]).then(finish)

    return () => {
      alive = false
      warm.end()
      climb.kill()
      out?.kill()
      window.removeEventListener('resize', measure)
      gsap.ticker.remove(draw)
    }
  }, [])

  if (gone) return null
  return (
    <div ref={root} className="loader" role="status">
      <canvas aria-hidden="true" />
      <svg className="loader-word" viewBox={`-4 -8 ${pkora.w + 40} 146`} aria-hidden="true">
        {pkora.letters.map((l, i) => (
          <g key={i} data-rest={i ? '' : undefined}>
            <path className="loader-line" data-line d={l.d} pathLength={1} />
            <g data-fill>
              <path d={l.d} />
              {l.t.map((t, k) => (
                <g key={k}><path className="trace" d={t.p} /><circle className="via" cx={t.v[0]} cy={t.v[1]} r={t.v[2]} /></g>
              ))}
            </g>
          </g>
        ))}
        <g data-rest="" data-fill><circle className="loader-dot" cx={pkora.w + 22} cy="91" r="9.5" /></g>
      </svg>
      <div className="loader-tune">
        <div className="loader-scale" aria-hidden="true">
          {Array.from({ length: TICKS }, (_, i) => <i key={i} className={i % 10 ? '' : 'is-long'} />)}
          <b />
        </div>
        <p><span>{locked ? content.loader.done : content.loader.busy}</span><span className="loader-count" aria-hidden="true">0</span></p>
        <p className="loader-by">{content.loader.by}</p>
      </div>
    </div>
  )
}
