import { Fragment, useLayoutEffect, useRef } from 'react'
import type { CSSProperties } from 'react'
import { content } from '../content'
import { aboutMotion } from '../motion/about'
import { Lettering } from './Lettering'
import photo from '../assets/prem.webp'
import resistor from '../assets/part-resistor.webp'
import led from '../assets/part-led.webp'
import capacitor from '../assets/part-capacitor.webp'
import coil from '../assets/part-coil.webp'
import disc from '../assets/part-disc.webp'

// [centre x, centre y, size] in design pixels from the top of the photo. "drift" is how far it travels while scrolling.
const PARTS = [
  { src: disc, at: [66, 400, 118], drift: 130, depth: 26 },
  { src: resistor, at: [262, 316, 212], drift: 230, depth: 40 },
  { src: led, at: [968, 150, 124], drift: 300, depth: 54 },
  { src: capacitor, at: [1172, 344, 206], drift: 190, depth: 44 },
  { src: coil, at: [1384, 236, 214], drift: 270, depth: 60 },
]

/** Turns "plain **bold** [A|B]" into words that can light up one at a time. */
function Rich({ text }: { text: string }) {
  const word = (t: string, i: number) =>
    t.startsWith('[') ? (
      <span key={i} data-word className="swap">
        <span className="sr-only">{t.slice(1, -1).split('|')[0]}</span>
        {t.slice(1, -1).split('|').map((w) => (
          <span key={w} data-swap aria-hidden="true">{[...w].map((c, k) => <span key={k}>{c}</span>)}</span>
        ))}
      </span>
    ) : <span key={i} data-word>{t}</span>
  const run = (t: string) => t.split(/(\s+)/).map((w, i) => (/\S/.test(w) ? word(w, i) : w))
  return <>{text.split('**').map((t, i) => (i % 2 ? <strong key={i}>{run(t)}</strong> : <Fragment key={i}>{run(t)}</Fragment>))}</>
}

export function About() {
  const root = useRef<HTMLElement>(null)
  useLayoutEffect(() => aboutMotion(root.current!), [])

  return (
    <section id="about" ref={root} className="about" aria-labelledby="about-title">
      <div className="section-title on-white">
        <h2 id="about-title" className="sr-only">{content.about.title}</h2>
        <Lettering word="operator" />
        <i />
      </div>
      <div className="about-text">
        {content.about.text.map((t) => <p key={t}><Rich text={t} /></p>)}
      </div>
      <div className="about-scene">
        <div className="about-disc" />
        <div className="about-photo" data-photo>
          <div className="fill" data-depth={14}><img src={photo} alt={content.about.photo} /></div>
        </div>
        {PARTS.map((p) => (
          <div key={p.src} className="about-part" data-part={p.drift} style={{ '--x': p.at[0], '--y': p.at[1], '--s': p.at[2] } as CSSProperties}>
            <div className="fill" data-depth={p.depth}><div className="fill" data-float><img src={p.src} alt="" /></div></div>
          </div>
        ))}
      </div>
    </section>
  )
}
