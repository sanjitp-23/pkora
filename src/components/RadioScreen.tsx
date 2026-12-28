import { useEffect, useRef } from 'react'
import { place } from '../place'
import { MODES, mix, nearestMode, onSignal, redraw, signal, wave } from '../motion/signal'

const W = 696, H = 312
const FONT = '"Barlow Condensed", "Sarabun", sans-serif'

/** The lit display on the radio, drawn live over the rendered one. */
export function RadioScreen({ hint }: { hint: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const showHint = useRef(hint)
  showHint.current = hint
  useEffect(redraw, [hint])

  useEffect(() => {
    const g = ref.current!.getContext('2d')!
    const draw = () => {
      const { w, noise } = mix()
      const mode = MODES[nearestMode()]
      g.fillStyle = '#120a03'
      g.fillRect(0, 0, W, H)
      g.strokeStyle = 'rgba(255,170,60,.09)'
      g.lineWidth = 1.5
      g.beginPath()
      for (let x = 27; x < W; x += 27) { g.moveTo(x, 0); g.lineTo(x, H) }
      for (let y = 27; y < H; y += 27) { g.moveTo(0, y); g.lineTo(W, y) }
      g.stroke()

      g.fillStyle = g.strokeStyle = '#ffd27a'
      g.textBaseline = 'alphabetic'
      g.textAlign = 'left'
      g.font = `700 34px ${FONT}`
      g.fillText(mode.key, 32, 54)
      g.textAlign = 'right'
      const blink = Math.floor(signal.time * 1.6) % 2 === 0
      if (showHint.current) {
        g.globalAlpha = blink ? 1 : 0.45
        g.fillText('TURN THE DIAL', W - 32, 54)
        g.globalAlpha = 1
      } else {
        g.fillText(noise > 0.35 ? 'TUNING' : 'ON AIR', W - 62, 54)
        g.globalAlpha = noise > 0.35 ? 0.3 : 1
        g.beginPath(); g.arc(W - 42, 43, 9, 0, 7); g.fill()
        g.globalAlpha = 1
      }

      // The number drifts as the dial moves off the station, and lands exactly on it.
      const off = (signal.angle - mode.angle) / 60
      const freq = (mode.freq * (1 + off * 0.14)).toFixed(mode.digits)
      g.textAlign = 'left'
      g.font = `700 112px ${FONT}`
      g.fillText(freq, 28, 162)
      const end = 28 + g.measureText(freq).width
      g.font = `700 40px ${FONT}`
      g.fillText(mode.unit, end + 14, 162)
      const bars = Math.round(6 * (1 - noise * 0.85))
      for (let i = 0; i < 6; i++) {
        g.globalAlpha = i < bars ? 1 : 0.16
        g.fillRect(W - 170 + i * 23, 162 - 14 * (i + 1), 15, 14 * (i + 1))
      }
      g.globalAlpha = 1

      g.lineWidth = 6
      g.lineJoin = 'round'
      g.beginPath()
      for (let x = 28; x <= W - 28; x += 2) {
        const y = 240 - (wave((x - 28) / 1050, signal.time, w) * (1 - noise * 0.5) + (Math.random() - 0.5) * noise) * 46
        if (x === 28) g.moveTo(x, y)
        else g.lineTo(x, y)
      }
      g.stroke()
    }
    document.fonts?.load(`700 34px ${FONT}`).then(draw, () => {})
    return onSignal(draw)
  }, [])

  return <canvas ref={ref} width={W} height={H} className="radio-screen" style={place(85, 303, 233, 105)} aria-hidden="true" />
}
