import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { content } from '../content'
import type { Card } from '../content'
import { carousel, placeCard } from '../motion/carousel'
import school from '../assets/card-school.webp'
import design from '../assets/card-design.webp'
import telecom from '../assets/card-telecom.webp'
import degree from '../assets/card-degree.webp'

const ART = { school, design, telecom, degree }
const cards: Card[] = content.experience
const TICKS = 36

export function Experience() {
  const deck = useRef<HTMLDivElement>(null)
  const needle = useRef<HTMLElement>(null)
  const control = useRef<ReturnType<typeof carousel>>(null)
  const [now, setNow] = useState(content.start)

  useLayoutEffect(() => {
    const c = (control.current = carousel(deck.current!, {
      start: content.start, rest: 5, move: 1.3, gap: 573, width: 551, place: placeCard, onChange: setNow,
      // Past the last year the needle runs back to the first.
      onMove: (p, n) => { needle.current!.style.left = `${((p <= n - 1 ? p : (n - 1) * (n - p)) / (n - 1)) * 100}%` },
    }))
    return c.stop
  }, [])

  // Read out the new card only when the visitor asked for it.
  const [said, setSaid] = useState('')
  const asked = useRef(false)
  useEffect(() => {
    if (asked.current) setSaid(`${cards[now].title}, ${cards[now].place}`)
  }, [now])
  const go = (step: number) => { asked.current = true; control.current?.by(step) }
  const pick = (i: number) => { asked.current = true; control.current?.to(i) }

  return (
    <section id="experience" className="experience" aria-labelledby="experience-title">
      <h2 id="experience-title" className="sr-only">{content.experienceTitle}</h2>
      <div ref={deck} className="deck">
        <ul data-tilt>
          {cards.map((c) => (
            <li key={c.short} data-card>
              <article className="card">
                <div className={`card-art ${c.art}`}>
                  <span className="card-kind">{c.kind}</span>
                  <img src={ART[c.art]} alt="" draggable={false} />
                </div>
                <div className="card-body">
                  <h3>{c.title}</h3>
                  <p className="card-place">{c.place}</p>
                  <p className="card-dates">{c.dates}</p>
                  {c.text && <p className="card-text">{c.text}</p>}
                </div>
              </article>
            </li>
          ))}
        </ul>
      </div>

      <div className="tuner" role="group" aria-label="Choose a card">
        <button type="button" aria-label="Previous card" onClick={() => go(-1)}><svg viewBox="0 0 24 24"><path d="M15 4 7 12l8 8" /></svg></button>
        <div className="scale">
          <div className="scale-ticks" aria-hidden="true">
            <svg viewBox="0 0 360 34" preserveAspectRatio="none">
              {Array.from({ length: TICKS + 1 }, (_, i) => (
                <line key={i} x1={i * 10} x2={i * 10} y1={i % 12 ? (i % 6 ? 20 : 12) : 0} y2="34" stroke="#fff" strokeOpacity={i % 12 ? 0.45 : 1} strokeWidth="2" vectorEffect="non-scaling-stroke" />
              ))}
            </svg>
          </div>
          <div className="scale-needle" aria-hidden="true"><i ref={needle} /></div>
          <ol>
            {cards.map((c, i) => (
              <li key={c.short}>
                <button type="button" aria-label={`${c.year}, ${c.short}`} aria-current={i === now || undefined} onClick={() => pick(i)}>
                  <b>{c.year}</b><span>{c.short}</span>
                </button>
              </li>
            ))}
          </ol>
        </div>
        <button type="button" aria-label="Next card" onClick={() => go(1)}><svg viewBox="0 0 24 24"><path d="m9 4 8 8-8 8" /></svg></button>
      </div>
      <p className="sr-only" role="status">{said}</p>
    </section>
  )
}
