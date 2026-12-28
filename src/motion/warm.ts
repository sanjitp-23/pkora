const frame = () => new Promise((r) => requestAnimationFrame(r))
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

const SCALE = 0.2 // five screens at a time
const HOLD = 260
const LIMIT = 2200 // ms, so a slow computer is not kept waiting
const KEY = 'drawn-before'

/** Browsers keep the result, so this is only worth doing on a first visit. */
const seen = () => { try { return localStorage.getItem(KEY) === '1' } catch { return false } }
const remember = () => { try { localStorage.setItem(KEY, '1') } catch { /* private window */ } }

/**
 * Draws every section once, unseen, while the loader covers the page. The first draw of a
 * section is slow on some graphics chips and would otherwise interrupt the first scroll.
 * The page is shrunk and moved, not scrolled, so no entrance animation is set off.
 */
export function warmUp() {
  const main = document.querySelector<HTMLElement>('main')
  let live = true
  const end = () => {
    live = false
    if (!main) return
    main.style.transform = main.style.transformOrigin = ''
    main.classList.remove('is-warming')
  }
  const run = async () => {
    if (!main || !live || seen()) return
    const height = main.offsetHeight, view = innerHeight / SCALE, until = performance.now() + LIMIT
    main.style.transformOrigin = '50% 0'
    // Shows what is still waiting for its entrance, so that gets drawn too.
    main.classList.add('is-warming')
    // From the bottom up: the later sections have the most to draw, and the top is on screen anyway.
    for (let i = Math.ceil(height / view) - 1; i >= 0 && live && performance.now() < until; i--) {
      main.style.transform = `scale(${SCALE}) translate3d(0,${-Math.round(i * view)}px,0)`
      await frame()
      await frame()
      await wait(HOLD)
    }
    if (!live) return
    end()
    remember()
    // The top of the page again, at its real size, ready to be uncovered.
    await frame()
    await wait(80)
  }
  return { run, end }
}
