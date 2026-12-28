import { useEffect, useRef } from 'react'
import { content } from '../content'
import lettering from '../lettering.json'
import { ScrollTrigger, glideTo, isGliding, whenReady } from '../motion/setup'

const { p, pkora } = lettering

export function Nav() {
  const ref = useRef<HTMLElement>(null)

  // Slides away when scrolling down, comes back when scrolling up.
  useEffect(() => {
    const el = ref.current!
    let last = 0
    const show = (on: boolean) => el.classList.toggle('is-away', !on)
    const off = whenReady(() => show(true))
    const st = ScrollTrigger.create({
      start: 0,
      end: 'max',
      onUpdate: (self) => {
        const y = self.scroll()
        // While the page is being measured the position briefly reads 0.
        if (y === last || (ScrollTrigger as unknown as { isRefreshing?: boolean }).isRefreshing) return
        show(y < 240 || (y < last && !isGliding()))
        el.classList.toggle('is-scrolled', y > 80)
        last = y
      },
    })
    return () => { off(); st.kill() }
  }, [])

  const go = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return
    e.preventDefault()
    glideTo(e.currentTarget.hash)
  }

  return (
    <header ref={ref} className="nav is-away">
      <nav className="nav-pill" aria-label="Main">
        <a className="nav-logo" href="#top" onClick={go} aria-label={`${content.brand}, back to top`}>
          <svg className="logo-full" viewBox={`-4 -8 ${pkora.w + 40} 146`} aria-hidden="true">
            {pkora.letters.map((l, i) => <path key={i} d={l.d} />)}
            <circle cx={pkora.w + 22} cy="91" r="9.5" />
          </svg>
          {/* Phones have room for the first letter only. */}
          <svg className="logo-short" viewBox="-4 18 104 116" aria-hidden="true">
            <path d={p.letters[0].d} />
            <circle cx="86" cy="91" r="9.5" />
          </svg>
        </a>
        <ul>
          {content.nav.map((l) => (
            <li key={l.href}>
              {/* Sections glide into view. A file, like the resume, opens in a new tab. */}
              <a className="roll" href={l.href} {...(l.href.startsWith('#') ? { onClick: go } : { target: '_blank', rel: 'noopener', 'aria-label': `${l.label}, opens in a new tab` })}>
                <span>{l.label}</span>
                <span aria-hidden="true">{l.label}</span>
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  )
}
