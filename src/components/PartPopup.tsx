import { useLayoutEffect, useRef } from 'react'
import { content } from '../content'
import type { Part } from '../content'
import { popup } from '../motion/popup'
import { freeze } from '../motion/setup'
import { PART_ART } from './Projects'

const text = content.projects

type Props = { parts: Part[]; index: number; onNext: () => void; onClosed: () => void; piece: (i: number) => HTMLElement | null }

export function PartPopup({ parts, index, onNext, onClosed, piece }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const motion = useRef<ReturnType<typeof popup>>(null)
  const now = useRef(index)
  const closing = useRef(false)
  const p = parts[index]

  useLayoutEffect(() => {
    const d = ref.current!
    const m = (motion.current = popup(d, () => piece(now.current)))
    d.showModal()
    freeze(true)
    m.enter()
    return () => { m.stop(); freeze(false); if (d.open) d.close() }
  }, [])

  useLayoutEffect(() => {
    if (now.current === index) return
    motion.current!.show()
    now.current = index
    ref.current!.scrollTop = 0
    motion.current!.swap()
  }, [index])

  const close = () => {
    if (closing.current) return
    closing.current = true
    motion.current!.leave(onClosed)
  }

  return (
    <dialog ref={ref} className="pop" aria-labelledby="pop-title" data-lenis-prevent onCancel={(e) => { e.preventDefault(); close() }}>
      <div className="pop-back" />
      <button type="button" className="pop-close" aria-label={text.close} onClick={close}><svg viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18" /></svg></button>
      <div className="pop-in">
        <img className="pop-art" src={PART_ART[p.art]} alt="" draggable={false} />
        <div className="pop-text" aria-live="polite">
          <p className="pop-kind" data-line>{p.kind}</p>
          <h3 id="pop-title" data-line>{p.name}</h3>
          {p.note && <p className="pop-note" data-line>{p.note}</p>}
          <p className="pop-lead" data-line>{p.text}</p>
          {p.points && <ul className="pop-points" data-line>{p.points.map((t) => <li key={t}>{t}</li>)}</ul>}
          <ul className="pop-tools" data-line>{p.tools.map((t) => <li key={t}>{t}</li>)}</ul>
          <div className="pop-buttons" data-line>
            {p.link && <a className="pill is-gold" href={p.link.href} target="_blank" rel="noreferrer">{p.link.label}</a>}
            <button type="button" className={`pill${p.link ? '' : ' is-gold'}`} onClick={onNext}>{text.next}</button>
            <button type="button" className="pill" onClick={close}>{text.back}</button>
          </div>
        </div>
      </div>
    </dialog>
  )
}
