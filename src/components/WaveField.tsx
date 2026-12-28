import { useEffect, useRef } from 'react'
import { mix, onSignal, signal, wave } from '../motion/signal'

const LINES = [
  { delay: 0.0, size: 1, color: '244,181,68', alpha: 0.75, width: 2.4 },
  { delay: 0.35, size: 0.86, color: '255,255,255', alpha: 0.2, width: 1.4 },
  { delay: 0.7, size: 0.72, color: '255,255,255', alpha: 0.16, width: 1.4 },
  { delay: 1.05, size: 0.58, color: '255,255,255', alpha: 0.12, width: 1.4 },
  { delay: 1.4, size: 0.44, color: '255,255,255', alpha: 0.09, width: 1.4 },
]

/** The transmission running behind the title, edge to edge. */
export function WaveField() {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const c = ref.current!
    const g = c.getContext('2d')!
    let W = 0, H = 0, unit = 1
    const fit = () => {
      const dpr = Math.min(devicePixelRatio || 1, 2)
      W = c.clientWidth
      H = c.clientHeight
      c.width = Math.round(W * dpr)
      c.height = Math.round(H * dpr)
      g.setTransform(dpr, 0, 0, dpr, 0, 0)
      unit = c.parentElement!.clientWidth / 1440
    }
    const draw = () => {
      if (!W) return
      const { w, noise } = mix()
      const title = 987 * unit
      const left = (W - title) / 2
      const step = W < 700 ? 2 : 3
      g.clearRect(0, 0, W, H)
      g.lineJoin = 'round'
      for (const l of LINES) {
        const fade = g.createLinearGradient(0, 0, W, 0)
        fade.addColorStop(0, `rgba(${l.color},0)`)
        fade.addColorStop(0.16, `rgba(${l.color},${l.alpha})`)
        // Quieter behind the title, so the words stay easy to read.
        fade.addColorStop(0.3, `rgba(${l.color},${l.alpha * 0.4})`)
        fade.addColorStop(0.7, `rgba(${l.color},${l.alpha * 0.4})`)
        fade.addColorStop(0.84, `rgba(${l.color},${l.alpha})`)
        fade.addColorStop(1, `rgba(${l.color},0)`)
        g.strokeStyle = fade
        g.lineWidth = Math.max(1, l.width * Math.max(unit, 0.6))
        g.beginPath()
        const amp = H * 0.4 * l.size * (0.72 + signal.energy * 0.28)
        for (let x = 0; x <= W; x += step) {
          const y = wave((x - left) / title, signal.time - l.delay, w) * (1 - noise * 0.5) + (Math.random() - 0.5) * noise * 1.1
          if (x) g.lineTo(x, H / 2 - y * amp)
          else g.moveTo(x, H / 2 - y * amp)
        }
        g.stroke()
      }
    }
    fit()
    const ro = new ResizeObserver(() => { fit(); draw() })
    ro.observe(c)
    const off = onSignal(draw)
    return () => { ro.disconnect(); off() }
  }, [])

  return <canvas ref={ref} className="hero-waves" aria-hidden="true" />
}
