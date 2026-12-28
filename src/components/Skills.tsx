import { useLayoutEffect, useRef, useState } from 'react'
import { content } from '../content'
import type { Skill } from '../content'
import { orbitMotion } from '../motion/orbit'
import { ScrollTrigger } from '../motion/setup'
import { Lettering } from './Lettering'
import man from '../assets/prem-window.webp'
import ring from '../assets/porthole.webp'
import python from '../assets/skill-python.webp'
import java from '../assets/skill-java.webp'
import c from '../assets/skill-c.webp'
import sql from '../assets/skill-sql.webp'
import git from '../assets/skill-git.webp'
import github from '../assets/skill-github.webp'
import figma from '../assets/skill-figma.webp'
import excel from '../assets/skill-excel.webp'

const ART = { python, java, c, sql, git, github, figma, excel }
const text = content.skills
const orbit: Skill[] = text.orbit

export function Skills() {
  const root = useRef<HTMLElement>(null)
  const control = useRef<ReturnType<typeof orbitMotion>>(null)
  const [open, setOpen] = useState<number | null>(0)

  useLayoutEffect(() => {
    const o = (control.current = orbitMotion(root.current!))
    return o.stop
  }, [])

  const toggle = (i: number) => {
    const next = open === i ? null : i
    setOpen(next)
    control.current?.light(next === null ? [] : text.groups[next].items)
  }

  return (
    <section id="skills" ref={root} className="skills" aria-labelledby="skills-title">
      <div className="section-title on-white">
        <h2 id="skills-title" className="sr-only">{text.title}</h2>
        <Lettering word="skills" />
      </div>
      <p className="section-lead">{text.lead}</p>

      <div className="orbit">
        <div className="porthole">
          <div className="porthole-glass" />
          <img className="porthole-ring" src={ring} alt="" draggable={false} />
        </div>
        <img className="porthole-man" src={man} alt={text.portrait} draggable={false} />
        <div className="orbit-middle">
          {/* The far half of the ring passes behind him, the near half in front. */}
          {['M-500 0A500 158 0 0 1 500 0', 'M-500 0A500 158 0 0 0 500 0'].map((d, i) => (
            <svg key={d} className={`orbit-ring ${i ? 'is-near' : 'is-far'}`} viewBox="-500 -158 1000 316" aria-hidden="true"><path d={d} /></svg>
          ))}
          <ul>
            {orbit.map((s) => (
              <li key={s.name} data-chip={s.name}><div><img src={ART[s.art]} alt="" draggable={false} /><span>{s.name}</span></div></li>
            ))}
          </ul>
        </div>
      </div>

      <div className="groups">
        {text.groups.map((g, i) => (
          <div key={g.name} className={`group${open === i ? ' is-open' : ''}`}>
            <h3>
              <button type="button" id={`group-${i}`} aria-expanded={open === i} aria-controls={`group-${i}-list`} onClick={() => toggle(i)}>
                {g.name}<i aria-hidden="true" />
              </button>
            </h3>
            <div className="group-fold" onTransitionEnd={(e) => e.target === e.currentTarget && ScrollTrigger.refresh()}>
              <ul id={`group-${i}-list`} aria-labelledby={`group-${i}`} inert={open !== i}>{g.items.map((t) => <li key={t}>{t}</li>)}</ul>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}
