import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { content } from '../content'
import { place } from '../place'
import { contactMotion } from '../motion/contact'
import { Lettering } from './Lettering'
import radio from '../assets/radio.webp'
import dial from '../assets/dial.webp'
import talkKey from '../assets/talk-key.webp'
import linkedin from '../assets/skill-linkedin.webp'
import github from '../assets/skill-github.webp'

const text = content.contact
const ART = { linkedin, github }

export function Contact() {
  const root = useRef<HTMLElement>(null)
  const mail = useRef<HTMLAnchorElement>(null)
  const [sent, setSent] = useState(false)
  const [copied, setCopied] = useState(false)

  useLayoutEffect(() => {
    let back: number | undefined
    const m = contactMotion(root.current!, () => {
      setSent(true)
      mail.current!.click()
      back = window.setTimeout(() => { setSent(false); m.reset() }, 6000)
    })
    return () => { clearTimeout(back); m.stop() }
  }, [])

  useEffect(() => {
    if (!copied) return
    const t = setTimeout(() => setCopied(false), 2600)
    return () => clearTimeout(t)
  }, [copied])

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text.email)
      setCopied(true)
    } catch {
      // Copying is not allowed here, so select the address instead.
      getSelection()?.selectAllChildren(mail.current!)
    }
  }

  return (
    <section id="contact" ref={root} className="contact" aria-labelledby="contact-title">
      <div className="section-title">
        <h2 id="contact-title" className="sr-only">{text.title}</h2>
        <Lettering word="contact" />
        <i />
      </div>
      <p className="contact-text">
        <span className="contact-ask">{text.ask}</span>{' '}
        <span className="contact-ask">
          {text.reply}{' '}
          <strong>
            <span className="sr-only">{text.typed}</span>
            <span aria-hidden="true">{[...text.typed].map((c, i) => <span key={i} data-type>{c}</span>)}</span>
          </strong>
        </span>
      </p>

      <div className="contact-stage" aria-hidden="true">
        <canvas className="contact-waves" />
        <div className="contact-radio">
          <div className="fill" data-rise><div className="fill" data-depth><div className="fill" data-float>
            <div className="radio-shade" />
            <div className="radio-aerial"><i /><i /><i /></div>
            <img src={radio} alt="" />
            <div className="radio-lamp" />
            <canvas className="radio-screen" width={696} height={312} style={place(85, 303, 233, 105)} />
            <div className="dial" style={place(323, 291, 142, 142)}><div className="dial-face" style={{ backgroundImage: `url(${dial})` }} /></div>
          </div></div></div>
        </div>
      </div>

      <div className="slide">
        <div className="slide-track" aria-hidden="true"><span>{text.slide}</span><b><i /><i /><i /></b></div>
        <div className="slide-fill" aria-hidden="true"><span>{sent ? text.sent : text.slide}</span></div>
        <button type="button" className="slide-key" aria-label={text.send}><img src={talkKey} alt="" draggable={false} /></button>
      </div>
      <p className="contact-help" role="status">{sent ? text.help : ''}</p>

      <div className="contact-ways">
        <p className="contact-or">{text.or}</p>
        <p className="contact-mail">
          <a ref={mail} href={`mailto:${text.email}?subject=${encodeURIComponent(text.subject)}`}>{text.email}</a>
          <button type="button" onClick={copy}>{copied ? text.copied : text.copy}</button>
        </p>
        <p className="contact-more">{text.more[0]} <strong>{text.more[1]}</strong> {text.more[2]}</p>
        <ul className="contact-links">
          {text.links.map((l) => (
            <li key={l.art}>
              <a href={l.href} target="_blank" rel="noopener noreferrer" aria-label={`${l.name}, opens in a new tab`}>
                <img src={ART[l.art as keyof typeof ART]} alt="" loading="lazy" />
                <span>{l.name}</span>
              </a>
            </li>
          ))}
        </ul>
        <span className="sr-only" role="status">{copied ? text.copiedNote : ''}</span>
      </div>
    </section>
  )
}
