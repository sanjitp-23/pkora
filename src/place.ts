import type { CSSProperties } from 'react'

/** Position a box using design pixels of the 1440-wide layout. */
export function place(x: number, y: number, w: number, h: number, extra?: CSSProperties): CSSProperties {
  const u = (n: number) => `calc(${n} * var(--u))`
  return { position: 'absolute', left: u(x), top: u(y), width: u(w), height: u(h), ...extra }
}
