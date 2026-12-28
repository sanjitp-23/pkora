import { useEffect, useRef, useState } from 'react'
import { place } from '../place'
import { calm, gsap } from '../motion/setup'
import { MAX_ANGLE, MODES, nearestMode, onSignal, redraw, signal } from '../motion/signal'
import frames from '../assets/dial.webp'

const COLS = 8, ROWS = 4, STEP = 5

/** The tuning dial. Drag it round, click it, or use the arrow keys. */
export function Dial({ inviting, onTurn }: { inviting: boolean; onTurn: () => void }) {
  const hit = useRef<HTMLDivElement>(null)
  const face = useRef<HTMLDivElement>(null)
  const [mode, setMode] = useState(0)

  // Shows the picture nearest to the current angle, and turns it by the few degrees left over.
  useEffect(() => onSignal(() => {
    const i = gsap.utils.clamp(0, 30, Math.round((signal.angle + MAX_ANGLE) / STEP))
    const el = face.current!
    el.style.backgroundPosition = `${((i % COLS) / (COLS - 1)) * 100}% ${(Math.floor(i / COLS) / (ROWS - 1)) * 100}%`
    el.style.transform = `rotate(${signal.angle - (i * STEP - MAX_ANGLE)}deg)`
    setMode(nearestMode())
  }), [])

  const tuneTo = (i: number, turned = true) => {
    const angle = MODES[gsap.utils.clamp(0, 2, i)].angle
    if (turned) {
      onTurn()
      signal.energy = 1
    }
    gsap.to(signal, { angle, duration: calm() ? 0 : 0.9, ease: 'back.out(1.6)', overwrite: true, onUpdate: redraw, onComplete: redraw })
  }

  const drag = useRef<{ last: number; moved: number } | null>(null)
  const pointerAngle = (e: React.PointerEvent) => {
    const r = hit.current!.getBoundingClientRect()
    return (Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2) * 180) / Math.PI
  }

  const down = (e: React.PointerEvent) => {
    if (e.button) return
    hit.current!.setPointerCapture(e.pointerId)
    gsap.killTweensOf(signal)
    drag.current = { last: pointerAngle(e), moved: 0 }
  }
  const move = (e: React.PointerEvent) => {
    const d = drag.current
    if (!d) return
    const a = pointerAngle(e)
    const delta = ((a - d.last + 540) % 360) - 180
    d.last = a
    d.moved += Math.abs(delta)
    signal.angle = gsap.utils.clamp(-MAX_ANGLE, MAX_ANGLE, signal.angle + delta)
    signal.energy = Math.min(1, signal.energy + Math.abs(delta) / 60)
    if (d.moved > 4) onTurn()
    redraw()
  }
  const up = () => {
    const d = drag.current
    drag.current = null
    if (!d) return
    tuneTo(d.moved > 4 ? nearestMode() : (nearestMode() + 1) % MODES.length, true)
  }
  const cancel = () => {
    if (drag.current) tuneTo(nearestMode(), false)
    drag.current = null
  }
  const key = (e: React.KeyboardEvent) => {
    const now = nearestMode()
    const to = { ArrowRight: now + 1, ArrowUp: now + 1, ArrowLeft: now - 1, ArrowDown: now - 1, Home: 0, End: 2 }[e.key]
    if (to === undefined) return
    e.preventDefault()
    tuneTo(to)
  }

  return (
    <div className="dial" style={place(323, 291, 142, 142)}>
      <div ref={face} className="dial-face" style={{ backgroundImage: `url(${frames})` }} />
      <div
        ref={hit}
        className={`dial-hit${inviting ? ' is-inviting' : ''}`}
        role="slider"
        tabIndex={0}
        aria-label="Tuning dial. Changes how the title moves."
        aria-valuemin={0}
        aria-valuemax={2}
        aria-valuenow={mode}
        aria-valuetext={MODES[mode].name}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={cancel}
        onKeyDown={key}
      />
    </div>
  )
}
