import { StrictMode, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/sarabun/latin-400.css'
import '@fontsource/sarabun/latin-700.css'
import '@fontsource/barlow-condensed/latin-700.css'
import '@fontsource/dosis/latin-700.css'
import '@fontsource/dosis/latin-800.css'
import './styles.css'
import { content } from './content'
import { glideTo, startScroll } from './motion/setup'
import { Loader } from './components/Loader'
import { Nav } from './components/Nav'
import { Hero } from './components/Hero'
import { About } from './components/About'
import { Experience } from './components/Experience'
import { Projects } from './components/Projects'
import { Skills } from './components/Skills'
import { Focus } from './components/Focus'
import { Contact } from './components/Contact'
import { Footer } from './components/Footer'

/** Moves both the page and the keyboard focus past the menu. */
function skip(e: React.MouseEvent) {
  const about = document.querySelector<HTMLElement>('#about')
  if (!about) return
  e.preventDefault()
  about.tabIndex = -1
  about.focus({ preventScroll: true })
  glideTo('#about')
}

function App() {
  useEffect(startScroll, [])
  return (
    <>
      <Loader />
      <a className="skip" href="#about" onClick={skip}>{content.skip}</a>
      <Nav />
      <main>
        <Hero />
        <div className="operator">
          <About />
          <Experience />
        </div>
        <Projects />
        <Skills />
        <Focus />
        <Contact />
      </main>
      <Footer />
    </>
  )
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
