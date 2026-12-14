let context: AudioContext | null = null
let master: GainNode | null = null
let engine: OscillatorNode | null = null
let engineGain: GainNode | null = null
let ambientNodes: AudioNode[] = []
let ambientTimer = 0
let ambientId: string | null = null
let melodyStep = 0

/** Overall game loudness. */
const MASTER_GAIN = 0.55

const ensure = () => {
  if (context) return context
  const AudioCtor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!AudioCtor) return null
  context = new AudioCtor()
  master = context.createGain()
  master.gain.value = MASTER_GAIN
  master.connect(context.destination)
  engine = context.createOscillator()
  engine.type = 'sawtooth'
  engine.frequency.value = 70
  engineGain = context.createGain()
  engineGain.gain.value = 0
  engine.connect(engineGain)
  engineGain.connect(master)
  engine.start()
  return context
}

export const unlockAudio = () => {
  const ctx = ensure()
  if (!ctx) return
  if (ctx.state === 'suspended') void ctx.resume()
}

/** Short confirmation beep after user gesture (start / unmute). */
export const playBootBeep = () => {
  unlockAudio()
  beep(720, 0.14, 'sine', 0.14)
  beep(960, 0.16, 'sine', 0.12, 0.1)
}

export const setAudioMuted = (muted: boolean) => {
  if (!master) return
  master.gain.value = muted ? 0 : MASTER_GAIN
}

export const updateEngine = (speed: number, muted: boolean, moving: boolean) => {
  if (!engine || !engineGain || !context) return
  if (context.state === 'suspended') void context.resume()
  setAudioMuted(muted)
  const amount = moving ? Math.min(0.18, 0.05 + Math.abs(speed) * 0.006) : 0
  engineGain.gain.setTargetAtTime(amount, context.currentTime, 0.08)
  engine.frequency.setTargetAtTime(58 + Math.abs(speed) * 8.5, context.currentTime, 0.08)
}

const beep = (frequency: number, duration: number, type: OscillatorType, volume: number, when = 0) => {
  const ctx = ensure()
  if (!ctx || !master) return
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  const start = ctx.currentTime + when
  osc.type = type
  osc.frequency.value = frequency
  gain.gain.setValueAtTime(Math.max(0.0001, volume), start)
  osc.connect(gain)
  gain.connect(master)
  osc.start(start)
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration)
  osc.stop(start + duration + 0.02)
}

const noiseBurst = (duration: number, volume: number, when = 0, filterFreq = 1200) => {
  const ctx = ensure()
  if (!ctx || !master) return
  const length = Math.max(1, Math.floor(ctx.sampleRate * duration))
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1
  const source = ctx.createBufferSource()
  const filter = ctx.createBiquadFilter()
  const gain = ctx.createGain()
  const start = ctx.currentTime + when
  source.buffer = buffer
  filter.type = 'bandpass'
  filter.frequency.value = filterFreq
  filter.Q.value = 0.8
  gain.gain.setValueAtTime(Math.max(0.0001, volume), start)
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration)
  source.connect(filter)
  filter.connect(gain)
  gain.connect(master)
  source.start(start)
  source.stop(start + duration + 0.02)
}

export const playHonk = () => {
  unlockAudio()
  beep(420, 0.18, 'square', 0.12)
  beep(520, 0.2, 'square', 0.1, 0.09)
}

export const playImpact = (strength: number) => {
  unlockAudio()
  const power = Math.min(1, Math.max(0.2, strength / 12))
  noiseBurst(0.1 + power * 0.1, 0.05 + power * 0.08, 0, 400 + power * 500)
  beep(90 + power * 40, 0.14, 'sawtooth', 0.05 + power * 0.06)
  beep(55, 0.18, 'triangle', 0.04 + power * 0.04, 0.04)
}

export const playChime = () => {
  beep(660, 0.2, 'sine', 0.1)
  beep(880, 0.22, 'sine', 0.08, 0.08)
}

const THEMED_IDS = new Set(['orbit-3', 'klema', 'ats', 'bluebird', 'blanja', 'docart', 'homecredit', 'klikeat', 'contact'])

export const isCareerCheckpoint = (id: string | null | undefined) => Boolean(id && THEMED_IDS.has(id))

type ThemeTune = {
  notes: number[]
  type: OscillatorType
  stepMs: number
  noteVol: number
  noteDur: number
  pad?: { freq: number; type: OscillatorType; vol: number }
}

/** Looping melodies while a career building is animating. */
const THEME_TUNES: Record<string, ThemeTune> = {
  'orbit-3': {
    notes: [523, 659, 784, 1047, 784, 659],
    type: 'square',
    stepMs: 280,
    noteVol: 0.09,
    noteDur: 0.16,
    pad: { freq: 196, type: 'triangle', vol: 0.035 },
  },
  klema: {
    notes: [220, 277, 330, 440, 330, 277, 370, 440],
    type: 'sawtooth',
    stepMs: 220,
    noteVol: 0.07,
    noteDur: 0.14,
    pad: { freq: 110, type: 'sawtooth', vol: 0.03 },
  },
  ats: {
    notes: [392, 494, 587, 659, 587, 494],
    type: 'sine',
    stepMs: 320,
    noteVol: 0.1,
    noteDur: 0.22,
    pad: { freq: 196, type: 'sine', vol: 0.04 },
  },
  bluebird: {
    notes: [311, 370, 415, 494, 415, 370],
    type: 'square',
    stepMs: 260,
    noteVol: 0.085,
    noteDur: 0.15,
    pad: { freq: 98, type: 'sawtooth', vol: 0.035 },
  },
  blanja: {
    notes: [659, 784, 880, 1047, 880, 784, 698, 784],
    type: 'triangle',
    stepMs: 200,
    noteVol: 0.09,
    noteDur: 0.12,
    pad: { freq: 247, type: 'triangle', vol: 0.03 },
  },
  docart: {
    notes: [349, 392, 440, 523, 440, 392],
    type: 'triangle',
    stepMs: 300,
    noteVol: 0.095,
    noteDur: 0.18,
    pad: { freq: 175, type: 'triangle', vol: 0.035 },
  },
  homecredit: {
    notes: [523, 659, 784, 988, 784, 659, 587, 698],
    type: 'square',
    stepMs: 240,
    noteVol: 0.08,
    noteDur: 0.14,
    pad: { freq: 262, type: 'triangle', vol: 0.03 },
  },
  klikeat: {
    notes: [294, 349, 392, 466, 392, 349],
    type: 'sine',
    stepMs: 340,
    noteVol: 0.1,
    noteDur: 0.24,
    pad: { freq: 147, type: 'sine', vol: 0.04 },
  },
  contact: {
    // Chiptune coin / power-up style loop.
    notes: [784, 988, 1175, 1568, 1175, 988, 880, 1047],
    type: 'square',
    stepMs: 160,
    noteVol: 0.11,
    noteDur: 0.11,
    pad: { freq: 196, type: 'triangle', vol: 0.03 },
  },
}

/** One-shot enter sting matched to each career stop / building. */
export const playCareerEnter = (id: string) => {
  unlockAudio()
  switch (id) {
    case 'orbit-3':
      noiseBurst(0.1, 0.06, 0, 2400)
      beep(880, 0.12, 'square', 0.12, 0.05)
      beep(1175, 0.14, 'square', 0.1, 0.14)
      beep(1319, 0.2, 'sine', 0.1, 0.26)
      break
    case 'klema':
      beep(220, 0.24, 'sawtooth', 0.1)
      beep(440, 0.18, 'triangle', 0.1, 0.12)
      beep(660, 0.22, 'sine', 0.11, 0.24)
      noiseBurst(0.16, 0.05, 0.08, 900)
      break
    case 'ats':
      beep(523, 0.2, 'sine', 0.12)
      beep(659, 0.2, 'sine', 0.11, 0.1)
      beep(784, 0.28, 'triangle', 0.1, 0.2)
      break
    case 'bluebird':
      beep(310, 0.14, 'square', 0.12)
      beep(390, 0.16, 'square', 0.11, 0.1)
      beep(520, 0.12, 'triangle', 0.09, 0.24)
      noiseBurst(0.12, 0.05, 0.05, 700)
      break
    case 'blanja':
      beep(740, 0.12, 'sine', 0.11)
      beep(988, 0.12, 'sine', 0.1, 0.08)
      beep(1175, 0.16, 'triangle', 0.1, 0.16)
      beep(1480, 0.2, 'sine', 0.09, 0.26)
      break
    case 'docart':
      noiseBurst(0.08, 0.06, 0, 600)
      beep(392, 0.16, 'triangle', 0.11, 0.04)
      beep(494, 0.18, 'triangle', 0.1, 0.14)
      beep(587, 0.22, 'sine', 0.1, 0.26)
      break
    case 'homecredit':
      beep(523, 0.14, 'square', 0.1)
      beep(659, 0.14, 'square', 0.1, 0.1)
      beep(784, 0.14, 'square', 0.09, 0.2)
      beep(1047, 0.26, 'triangle', 0.11, 0.3)
      break
    case 'klikeat':
      beep(587, 0.18, 'sine', 0.11)
      beep(740, 0.2, 'triangle', 0.1, 0.12)
      beep(880, 0.26, 'sine', 0.1, 0.24)
      break
    case 'contact':
      // Funny mystery-box / coin cascade.
      beep(523, 0.08, 'square', 0.1)
      beep(659, 0.08, 'square', 0.1, 0.07)
      beep(784, 0.08, 'square', 0.11, 0.14)
      beep(1047, 0.1, 'square', 0.12, 0.21)
      beep(1319, 0.14, 'square', 0.13, 0.3)
      beep(1568, 0.22, 'triangle', 0.11, 0.42)
      noiseBurst(0.08, 0.045, 0.05, 2800)
      break
    default:
      playChime()
  }
}

const clearAmbient = () => {
  for (const node of ambientNodes) {
    try {
      if ('stop' in node && typeof node.stop === 'function') node.stop()
      node.disconnect()
    } catch {
      /* already stopped */
    }
  }
  ambientNodes = []
  if (ambientTimer) {
    window.clearInterval(ambientTimer)
    ambientTimer = 0
  }
  ambientId = null
  melodyStep = 0
}

export const stopCareerAmbient = () => {
  clearAmbient()
}

const startPad = (freq: number, type: OscillatorType, volume: number) => {
  const ctx = ensure()
  if (!ctx || !master) return
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = type
  osc.frequency.value = freq
  gain.gain.value = 0.0001
  osc.connect(gain)
  gain.connect(master)
  osc.start()
  gain.gain.exponentialRampToValueAtTime(volume, ctx.currentTime + 0.35)
  ambientNodes.push(osc, gain)
}

/** Clear looping theme while parked in a career zone / building animates. */
export const startCareerAmbient = (id: string, muted: boolean) => {
  if (muted || !isCareerCheckpoint(id)) {
    stopCareerAmbient()
    return
  }
  if (ambientId === id) return
  unlockAudio()
  clearAmbient()
  ambientId = id
  melodyStep = 0

  const tune = THEME_TUNES[id]
  if (!tune) return

  if (tune.pad) startPad(tune.pad.freq, tune.pad.type, tune.pad.vol)

  ambientTimer = window.setInterval(() => {
    if (ambientId !== id) return
    const note = tune.notes[melodyStep % tune.notes.length]
    melodyStep += 1
    if (note) beep(note, tune.noteDur, tune.type, tune.noteVol)
  }, tune.stepMs)
}

export const syncCareerAudio = (activeId: string | null, muted: boolean) => {
  if (!activeId || muted || !isCareerCheckpoint(activeId)) {
    stopCareerAmbient()
    return
  }
  startCareerAmbient(activeId, muted)
}
