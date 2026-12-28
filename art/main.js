import * as THREE from 'three/webgpu'
import { WebGPUPathTracer } from 'three-gpu-pathtracer/webgpu'
import '@fontsource/barlow-condensed/700.css'
import { studioLight } from './lib.js'
import { SCENES } from './scenes.js'

// /art/?m=radio&px=1&s=60          path traced, px = pixels per design pixel, s = samples
// add &raster=1 for an instant rough view, &save=1 to store art/renders/<m>.png
// /art/?queue=radio:64,knob:48&px=2   renders and saves several, one after another
const q = new URLSearchParams(location.search)
const queue = q.get('queue')?.split(',') ?? []
if (queue.length) {
  const [m, s] = queue.shift().split(':')
  q.set('m', m); q.set('s', s); q.set('save', '1')
}
const name = q.get('m') ?? 'radio'
const px = +(q.get('px') ?? 1)
const samples = +(q.get('s') ?? 60)
const state = (window.__studio = { status: 'loading', samples: 0 })
document.body.classList.toggle('white', q.has('white'))

try {
  await document.fonts.load('700 40px "Barlow Condensed"')
  const def = SCENES[name]
  const [w, h] = def.size
  const scene = new THREE.Scene()
  scene.add(await def.build())
  scene.environment = studioLight()
  scene.environmentIntensity = def.light ?? 1

  const dist = 26
  const cam = new THREE.PerspectiveCamera(2 * THREE.MathUtils.RAD2DEG * Math.atan(h / 200 / dist), w / h, 1, 80)
  const pitch = THREE.MathUtils.degToRad(def.pitch ?? 12)
  const cy = def.centerY ?? 0
  cam.position.set(0, cy + Math.sin(pitch) * dist, Math.cos(pitch) * dist)
  cam.lookAt(0, cy, 0)
  cam.updateMatrixWorld()

  const renderer = new THREE.WebGPURenderer({ alpha: true, antialias: true })
  renderer.setPixelRatio(1)
  renderer.setSize(Math.round(w * px), Math.round(h * px))
  renderer.setClearColor(0x000000, 0)
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = def.exposure ?? 0.88
  document.body.append(renderer.domElement)
  await renderer.init()

  // A scene can ask for several pictures of a small area, such as the dial at each turn.
  const [vx, vy, vw, vh] = def.crop ?? [0, 0, w, h]
  if (def.crop) {
    renderer.setSize(Math.round(vw * px), Math.round(vh * px))
    cam.setViewOffset(w * px, h * px, vx * px, vy * px, vw * px, vh * px)
    cam.updateProjectionMatrix()
  }

  const save = async (file = q.get('name') ?? name) => {
    if (!q.has('save')) return
    const blob = await new Promise((r) => renderer.domElement.toBlob(r, 'image/png'))
    await fetch(`/__save?name=${file}.png`, { method: 'POST', body: blob })
  }

  if (q.has('raster')) {
    renderer.render(scene, cam)
    await save()
    state.status = 'done'
  } else {
    const pt = new WebGPUPathTracer(renderer)
    pt.maxBounces = 6
    pt.maxSamples = samples
    pt.dynamicLowRes = false
    pt.fadeDuration = 0
    pt.renderDelay = 0
    pt.targetFrameTime = 24 // keep the laptop responsive while rendering
    pt.addEventListener('progress', (e) => Object.assign(state, { status: e.stage, progress: e.progress, counts: e.samples }))
    let finished = false
    pt.addEventListener('complete', () => { finished = true })
    pt.setScene(scene, cam)
    const t0 = performance.now()
    const run = async () => {
      while (!finished) {
        pt.renderSample()
        state.seconds = Math.round((performance.now() - t0) / 1000)
        await new Promise((r) => setTimeout(r, 4))
      }
      pt.renderSample()
    }
    for (let i = 0; i < (def.frames ?? 1); i++) {
      if (def.frames) {
        def.pose(scene, i)
        scene.updateMatrixWorld(true)
        finished = false
        pt.setScene(scene, cam)
      }
      await run()
      state.frame = i
      await save(def.frames ? `${name}-${String(i).padStart(2, '0')}` : undefined)
    }
    state.status = 'done'
  }
  if (state.status === 'done' && queue.length) {
    location.search = `?queue=${queue.join(',')}&px=${px}`
  }
} catch (e) {
  state.status = 'error'
  state.error = String(e?.stack ?? e)
}
