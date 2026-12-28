import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { content } from '../content'
import type { Area } from '../content'
import { carousel, placeWheel } from '../motion/carousel'
import { focusMotion } from '../motion/focus'
import { Lettering } from './Lettering'
import radar from '../assets/dial-radar.webp'
import scope from '../assets/dial-scope.webp'
import network from '../assets/dial-network.webp'
import design from '../assets/dial-design.webp'

const HOUSING = { radar, scope, network, design }
const text = content.focus
const areas: Area[] = text.areas

export function Focus() {
  const root = useRef<HTMLElement>(null)
  const wheel = useRef<HTMLDivElement>(null)
  const control = useRef<ReturnType<typeof carousel>>(null)
  const screens = useRef<ReturnType<typeof focusMotion>>(null)
  const [now, setNow] = useState(text.start)

  useLayoutEffect(() => {
    let pos: number = text.start
    const s = (screens.current = focusMotion(root.current!, () => pos))
    const c = (control.current = carousel(wheel.current!, {
      start: text.start, rest: 4.5, move: 2, gap: 680, width: 600, place: placeWheel, onChange: setNow, onMove: (p) => { pos = p },
    }))
    return () => { c.stop(); s.stop() }
  }, [])

  const [said, setSaid] = useState('')
  const asked = useRef(false)
  useEffect(() => {
    screens.current?.letGo()
    if (asked.current) setSaid(`${areas[now].name}. ${areas[now].text}`)
  }, [now])
  const go = (step: number) => { asked.current = true; control.current?.by(step) }

  return (
    <section id="focus" ref={root} className="focus" aria-labelledby="focus-title">
      <div className="section-title on-white">
        <h2 id="focus-title" className="sr-only">{text.title}</h2>
        <Lettering word="focus" />
      </div>
      <p className="section-lead">{text.lead}</p>

      <div ref={wheel} className="wheel" aria-hidden="true">
        {areas.map((a) => (
          <div key={a.art} className="instrument" data-card>
            <div className="instrument-roll">
              <canvas data-screen={a.art} />
              <div className="instrument-glass" />
              <img src={HOUSING[a.art]} alt="" draggable={false} />
            </div>
          </div>
        ))}
      </div>

      <div className="caption">
        <button type="button" className="round" aria-label={text.previous} onClick={() => go(-1)}><svg viewBox="0 0 24 24"><path d="M15 4 7 12l8 8" /></svg></button>
        <ul>
          {areas.map((a, i) => (
            <li key={a.art} className={i === now ? 'is-now' : ''}>
              <h3>{a.name}</h3>
              <p>{a.text}</p>
              <p className="caption-hint" aria-hidden="true">{a.hint}</p>
            </li>
          ))}
        </ul>
        <button type="button" className="round" aria-label={text.next} onClick={() => go(1)}><svg viewBox="0 0 24 24"><path d="m9 4 8 8-8 8" /></svg></button>
      </div>
      <p className="sr-only" role="status">{said}</p>
    </section>
  )
}
