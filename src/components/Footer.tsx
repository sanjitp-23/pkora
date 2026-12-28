import { useLayoutEffect, useRef } from 'react'
import { content } from '../content'
import { footerMotion } from '../motion/footer'
import { glideTo } from '../motion/setup'
import { Lettering } from './Lettering'
import chip from '../assets/chip-gold.webp'
import resistor from '../assets/part-resistor.webp'
import led from '../assets/part-led.webp'

const text = content.footer

export function Footer() {
  const root = useRef<HTMLElement>(null)
  useLayoutEffect(() => footerMotion(root.current!), [])
  return (
    <footer ref={root} className="footer">
      <div className="ticker" aria-hidden="true">
        <div className="ticker-row">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="ticker-set">
              <Lettering word="making-waves" /><img src={chip} alt="" loading="lazy" />
              <Lettering word="over-out" /><img src={resistor} alt="" loading="lazy" />
            </div>
          ))}
        </div>
      </div>
      <div className="footer-line">
        <p>© {new Date().getFullYear()} {content.brand} · {content.name}</p>
        <a href="#top" onClick={(e) => { if (glideTo('#top')) e.preventDefault() }}><img src={led} alt="" loading="lazy" /><span>{text.top}</span></a>
        <p>{text.place}</p>
      </div>
    </footer>
  )
}
