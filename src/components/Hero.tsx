import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { content } from '../content'
import { place } from '../place'
import { heroMotion } from '../motion/hero'
import { glideTo } from '../motion/setup'
import { onSignal, signal, wave, mix } from '../motion/signal'
import { Lettering } from './Lettering'
import { WaveField } from './WaveField'
import { RadioScreen } from './RadioScreen'
import { Dial } from './Dial'
import radio from '../assets/radio.webp'
import wires from '../assets/wires.webp'
import tin from '../assets/tin.webp'
import chipCeramic from '../assets/chip-ceramic.webp'
import chipBlack from '../assets/chip-black.webp'
import chipGold from '../assets/chip-gold.webp'

// [centre x, centre y, size] in design pixels, for wide screens and for phones. Kept clear of the title.
const CHIPS = [
  { src: chipCeramic, wide: [345, 446, 168], phone: [1010, 590, 270], depth: 46, rise: 330 },
  { src: chipBlack, wide: [1030, 468, 138], phone: [735, 560, 200], depth: 64, rise: 470 },
  { src: chipGold, wide: [424, 590, 88], phone: [545, 520, 120], depth: 78, rise: 560 },
]

const spot = ({ wide, phone }: { wide: number[]; phone: number[] }) =>
  ({ '--x': wide[0], '--y': wide[1], '--s': wide[2], '--px': phone[0], '--py': phone[1], '--ps': phone[2] }) as CSSProperties

/**
 * One object can be moved by scrolling, by the mouse, by its entrance and by idle
 * floating all at once. Each gets its own layer so they never fight each other.
 */
function Moving({ name, depth, children }: { name: string; depth: number; children: ReactNode }) {
  return (
    <div className="fill" data-scroll={name}>
      <div className="fill" data-depth={depth}>
        <div className="fill" data-intro={name}>
          <div className="fill" data-float={name}>{children}</div>
        </div>
      </div>
    </div>
  )
}

export function Hero() {
  const root = useRef<HTMLElement>(null)
  const lamp = useRef<HTMLDivElement>(null)
  const [turned, setTurned] = useState(false)

  useLayoutEffect(() => heroMotion(root.current!), [])

  // The red lamp glows with the signal.
  useEffect(() => onSignal(() => {
    lamp.current!.style.opacity = String(0.3 + 0.7 * Math.abs(wave(0.02, signal.time * 0.35, mix().w)))
  }), [])

  return (
    <section id="top" ref={root} className="hero">
      <h1 className="sr-only">{`${content.name}. ${content.headline}. ${content.hero.title}.`}</h1>
      <div className="hero-band" />
      <div className="hero-stage" data-stage>
        <div className="hero-waves-box" data-scroll="waves"><WaveField /></div>

        <div className="hero-title" data-scroll="title">
          <Lettering word="making" />
          <Lettering word="waves" />
        </div>

        <div className="hero-crop">
          <div style={place(452.7, 345, 533, 960)}>
            <Moving name="radio" depth={22}>
              <div className="radio-aerial" aria-hidden="true"><i /><i /><i /></div>
              <img src={radio} alt="Cream and gold two-way radio" fetchPriority="high" />
              <div ref={lamp} className="radio-lamp" aria-hidden="true" />
              <RadioScreen hint={!turned} />
              <Dial inviting={!turned} onTurn={() => setTurned(true)} />
            </Moving>
          </div>
        </div>

        <div className="hero-tin" style={place(1040, 408, 620, 336)}>
          <Moving name="tin" depth={30}><img src={tin} alt="" fetchPriority="high" /></Moving>
        </div>
        <div className="hero-wires" style={place(-318, 462, 700, 480)}>
          <Moving name="wires" depth={36}><img src={wires} alt="" fetchPriority="high" /></Moving>
        </div>

        {CHIPS.map((c) => (
          <div key={c.src} className="hero-chip" style={spot(c)} data-rise={c.rise}>
            <Moving name="chip" depth={c.depth}><img src={c.src} alt="" fetchPriority="high" /></Moving>
          </div>
        ))}

        <div style={place(569, 796, 302, 64)} data-depth={22}>
          <a
            className="glass-button"
            href="#about"
            data-intro="button"
            onClick={(e) => { if (glideTo('#about')) e.preventDefault() }}
          >
            {content.hero.button}
          </a>
        </div>
      </div>
    </section>
  )
}
