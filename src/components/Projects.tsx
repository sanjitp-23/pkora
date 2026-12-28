import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { content } from '../content'
import type { Part } from '../content'
import { boardMotion } from '../motion/board'
import { Lettering } from './Lettering'
import { PartPopup } from './PartPopup'
import board from '../assets/board.webp'
import live from '../assets/board-live.webp'
import coil from '../assets/coil.webp'
import radar from '../assets/project-radar.webp'
import app from '../assets/project-app.webp'
import network from '../assets/project-network.webp'
import iot from '../assets/project-iot.webp'

export const PART_ART = { radar, app, network, iot }
const text = content.projects
const parts: Part[] = text.parts

export function Projects() {
  const root = useRef<HTMLElement>(null)
  const control = useRef<ReturnType<typeof boardMotion>>(null)
  const pieces = useRef<(HTMLElement | null)[]>([])
  const [on, setOn] = useState(false)
  const [shown, setShown] = useState<number | null>(null)

  useLayoutEffect(() => {
    const c = (control.current = boardMotion(root.current!))
    return c.stop
  }, [])
  useEffect(() => { control.current?.power(on) }, [on])

  return (
    <section id="projects" ref={root} className="projects" aria-labelledby="projects-title">
      <div className="section-title">
        <h2 id="projects-title" className="sr-only">{text.title}</h2>
        <Lettering word="projects" />
        <i />
      </div>
      <p className="projects-lead"><span>{text.lead.split('**').map((t, i) => (i % 2 ? <strong key={t}>{t}</strong> : t))}</span></p>

      <div className="stage">
        <div className="stage-board" aria-hidden="true">
          <img src={board} alt="" draggable={false} />
          <div className="stage-live fill"><img src={live} alt="" draggable={false} /></div>
        </div>
        <img className="stage-coil" src={coil} alt="" draggable={false} />
        <svg className="stage-hint" viewBox="0 0 320 150" aria-hidden="true">
          <path id="hint-arc" d="M20 146A140 140 0 0 1 300 146" fill="none" />
          <text><textPath href="#hint-arc" startOffset="50%" textAnchor="middle">{text.hint}</textPath></text>
        </svg>

        <button type="button" className="stage-power" aria-expanded={on} aria-controls="parts" onClick={() => setOn(!on)}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v8M6.5 6.8a8 8 0 1 0 11 0" /></svg>
          {on ? text.off : text.on}
        </button>

        <ul id="parts" inert={!on}>
          {parts.map((p, i) => (
            <li key={p.name}>
              <button
                type="button" className="piece" data-piece aria-haspopup="dialog" aria-label={`${p.kind}: ${p.name}`}
                ref={(el) => { pieces.current[i] = el }}
                onClick={() => setShown(i)}
                onPointerEnter={(e) => e.pointerType === 'mouse' && control.current?.reach(i)}
                onPointerLeave={() => control.current?.reach(null)}
                onFocus={(e) => e.currentTarget.matches(':focus-visible') && control.current?.reach(i)}
                onBlur={() => control.current?.reach(null)}
              >
                <span className="fill" data-tilt><span className="fill" data-float><img src={PART_ART[p.art]} alt="" draggable={false} /></span></span>
              </button>
              <p className="piece-label" data-label aria-hidden="true"><b>{p.kind}</b>{p.name}</p>
            </li>
          ))}
        </ul>
        {/* While the board is off, pressing anywhere on it switches it on. */}
        {!on && <div className="stage-opener" onClick={() => setOn(true)} onPointerEnter={() => control.current?.hop()} />}
        <canvas className="stage-sparks" aria-hidden="true" />
      </div>

      {shown !== null && (
        <PartPopup parts={parts} index={shown} onNext={() => setShown((shown + 1) % parts.length)} piece={(i) => pieces.current[i]?.querySelector('img') ?? null} onClosed={() => setShown(null)} />
      )}
    </section>
  )
}
