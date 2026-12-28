import { radio, knob } from './radio.js'
import { chipCeramic, chipBlack, chipGold, partsTin, wireBurst } from './parts.js'
import * as C from './cards.js'
import * as B from './board.js'
import * as T from './skills.js'
import { talkKey } from './contact.js'

// Sizes are in design pixels of the 1440-wide layout.
const R = { size: [533, 960], centerY: 0.45 }

export const SCENES = {
  radio: { ...R, build: () => radio() },
  'radio-full': { ...R, build: () => radio({ withKnob: true }) },
  knob: { ...R, build: () => knob() },
  // The dial from -75 to +75 degrees, one picture every 5 degrees, so its light stays true as it turns.
  dial: {
    ...R, crop: [323, 291, 142, 142], frames: 31,
    build: () => { const k = knob(); k.name = 'knob'; return k },
    pose: (scene, i) => { scene.getObjectByName('knob').rotation.z = -((i * 5 - 75) * Math.PI) / 180 },
  },
  'chip-ceramic': { size: [260, 260], pitch: 0, light: 0.72, build: chipCeramic },
  'chip-black': { size: [260, 260], pitch: 0, light: 0.72, build: chipBlack },
  'chip-gold': { size: [260, 260], pitch: 0, light: 0.72, build: chipGold },
  tin: { size: [720, 390], pitch: 20, build: partsTin },
  wires: { size: [700, 480], pitch: 4, build: wireBurst },

  // Pictures on the experience cards, and the loose parts round the photo.
  'card-telecom': { size: [540, 400], pitch: 14, light: 0.85, build: C.cardTelecom },
  'card-design': { size: [540, 400], pitch: 8, light: 0.85, build: C.cardDesign },
  'card-degree': { size: [540, 400], pitch: 16, light: 0.85, build: C.cardDegree },
  'card-school': { size: [540, 400], pitch: 20, light: 0.85, build: C.cardSchool },
  'part-resistor': { size: [260, 260], pitch: 0, light: 0.8, build: C.partResistor },
  'part-led': { size: [260, 260], pitch: 0, light: 0.8, build: C.partLed },
  'part-capacitor': { size: [260, 260], pitch: 0, light: 0.8, build: C.partCapacitor },
  'part-coil': { size: [260, 260], pitch: 0, light: 0.8, build: C.partCoil },
  'part-disc': { size: [260, 260], pitch: 0, light: 0.8, build: C.partDisc },

  // Projects: the board and the parts that lift off it.
  board: { size: [960, 460], pitch: 25, light: 0.85, build: () => B.board() },
  'board-live': { size: [960, 460], pitch: 25, exposure: 1, build: () => B.board(true) },
  coil: { size: [300, 500], pitch: 14, light: 0.85, centerY: -0.25, build: B.teslaCoil },
  'project-radar': { size: [420, 420], pitch: 14, light: 0.85, build: B.radarDish },
  'project-app': { size: [420, 420], pitch: 14, light: 0.85, build: B.appPhone },
  'project-network': { size: [420, 420], pitch: 18, light: 0.85, build: B.networkPlug },
  'project-iot': { size: [420, 420], pitch: 14, light: 0.85, build: B.sensorNode },

  // Skills: the chips in orbit and the porthole in the middle.
  ...Object.fromEntries(Object.entries(T.TILES).map(([k, build]) => [`skill-${k}`, { size: [260, 260], pitch: 0, light: 0.85, build }])),
  porthole: { size: [560, 560], pitch: 0, light: 0.85, build: T.porthole },
  'talk-key': { size: [200, 200], pitch: 0, light: 0.85, build: talkKey },
  // Focus areas: a housing for each round instrument. Its screen is drawn live on the site.
  ...Object.fromEntries(Object.entries(T.HOUSINGS).map(([k, build]) => [`dial-${k}`, { size: [640, 640], pitch: 0, light: 0.85, build }])),
}
