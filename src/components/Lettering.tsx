import lettering from '../lettering.json'

/** Drawn title: each letter is its own group so it can be animated later. */
export function Lettering({ word }: { word: 'making' | 'waves' | 'operator' | 'projects' | 'skills' | 'focus' | 'contact' | 'making-waves' | 'over-out' }) {
  const { w, h, letters } = lettering[word]
  return (
    <svg className="lettering" viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
      {letters.map((l, i) => (
        <g key={i} data-letter>
          {/* One layer each for the entrance, the scroll and the signal, so they never fight each other. */}
          <g data-spread><g data-ride>
            <path d={l.d} />
            {l.t.map((t, k) => (
              <g key={k}>
                <path className="trace" d={t.p} />
                <circle className="via" cx={t.v[0]} cy={t.v[1]} r={t.v[2]} />
              </g>
            ))}
          </g></g>
        </g>
      ))}
    </svg>
  )
}
