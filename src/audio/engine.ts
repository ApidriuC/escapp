import { Ambience } from './ambience'
import { Music, type Mood } from './music'

export interface Levels { volume: number; effects: number; music: number; city: number; muted: boolean }
export type Team = 'th' | 'po' | 'qa' | 'hero'
interface Out { dry: AudioNode; wet: AudioNode; at: number; p: number }
interface Tone { from: number; to?: number; wait?: number; peak: number; decay: number; attack?: number; type?: OscillatorType; wet?: number; glide?: number }
interface Hiss { peak: number; decay: number; from: number; to?: number; wait?: number; attack?: number; q?: number; type?: BiquadFilterType; wet?: number }

const VOICES: Record<Team, { pitch: number; wave: OscillatorType; pace: number; level: number; spread: number[] }> = {
  hero: { pitch: 196, wave: 'triangle', pace: 0.072, level: 1, spread: [1] },
  th: { pitch: 262, wave: 'triangle', pace: 0.074, level: 0.95, spread: [1.18, 0.72, 0.95] },
  po: { pitch: 150, wave: 'sawtooth', pace: 0.066, level: 2, spread: [1, 1.5, 0.84] },
  qa: { pitch: 220, wave: 'square', pace: 0.08, level: 1.45, spread: [1.12, 0.78, 0.94] },
}
// Dos resonancias por vocal alcanzan para que el balbuceo parezca hablado.
const VOWELS: Record<string, [number, number]> = { a: [760, 1300], e: [480, 1900], i: [320, 2250], o: [470, 900], u: [340, 760] }
const rnd = (a: number, b: number) => a + Math.random() * (b - a)

export class AudioEngine {
  private ctx!: BaseAudioContext
  private live?: AudioContext
  private master!: GainNode
  private effects!: GainNode
  private tunes!: GainNode
  private streets!: GainNode
  private wet!: GainNode
  private noise!: AudioBuffer
  private music!: Music
  private ambience!: Ambience
  private levels: Levels = { volume: 0.8, effects: 1, music: 0.7, city: 0.8, muted: false }
  private readonly loops = new Map<string, { gain: GainNode; stop: () => void }>()
  private stars = { n: 0, at: -9 }
  private talking = 0
  private now: [team: 'th' | 'po' | 'qa', mode: Mood] | null = null

  // Abre el audio en pausa durante la carga: abrirlo en el primer clic congelaría el botón.
  prepare() {
    if (this.live) return
    this.live = new AudioContext()
    document.addEventListener('visibilitychange', () => void (document.hidden ? this.live?.suspend() : this.live?.resume()))
    this.build(this.live)
    this.setLevels(this.levels)
    if (this.now) this.scene(...this.now)
  }

  unlock() {
    this.prepare()
    if (this.live!.state !== 'running') void this.live!.resume()
  }

  build(ctx: BaseAudioContext) {
    this.ctx = ctx
    const gain = (value: number, to: AudioNode) => {
      const node = ctx.createGain()
      node.gain.value = value
      node.connect(to)
      return node
    }
    const limiter = ctx.createDynamicsCompressor()
    limiter.threshold.value = -10
    limiter.ratio.value = 8
    limiter.attack.value = 0.002
    limiter.release.value = 0.18
    // Tope suave: recta hasta 0.7 y de ahí se curva sin llegar nunca a 1.
    const ceiling = ctx.createWaveShaper(), curve = new Float32Array(4097)
    for (let i = 0; i < curve.length; i++) {
      const x = (i / 2048 - 1) * 4, over = Math.max(0, Math.abs(x) - 0.7)
      curve[i] = Math.sign(x) * (Math.min(Math.abs(x), 0.7) + 0.27 * Math.tanh(over / 0.27))
    }
    ceiling.curve = curve
    ceiling.connect(ctx.destination)
    limiter.connect(gain(0.7 / 4, ceiling))
    this.master = gain(1, limiter)
    this.effects = gain(1, this.master)
    this.tunes = gain(1, this.master)
    this.streets = gain(1, this.master)
    const reverb = ctx.createConvolver()
    reverb.buffer = this.alley()
    reverb.connect(this.effects)
    this.wet = gain(0.5, reverb)
    this.noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
    const data = this.noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    this.music = new Music(ctx, this.tunes)
    this.ambience = new Ambience(ctx, this.streets, this.noise)
  }

  private alley() {
    const { sampleRate } = this.ctx, length = Math.floor(sampleRate * 1.5), buffer = this.ctx.createBuffer(2, length, sampleRate)
    for (let c = 0; c < 2; c++) {
      const data = buffer.getChannelData(c)
      let low = 0
      for (let i = 0; i < length; i++) {
        const t = i / sampleRate
        low += (Math.random() * 2 - 1 - low) * (0.5 - Math.min(0.36, t * 0.35))
        data[i] = low * Math.exp(-t * 4.6) * 0.5
      }
      for (const [delay, level] of [[0.12, 0.3], [0.23, 0.17]]) {
        const start = Math.floor((delay + c * 0.017) * sampleRate)
        for (let i = 0; i < sampleRate * 0.03; i++) data[start + i] += (Math.random() * 2 - 1) * level * Math.exp(-i / (sampleRate * 0.008))
      }
    }
    return buffer
  }

  setLevels(levels: Levels) {
    this.levels = { ...levels }
    if (!this.ctx) return
    const now = this.ctx.currentTime, set = (node: GainNode, value: number) => node.gain.setTargetAtTime(value ** 1.5, now, 0.05)
    set(this.master, levels.muted ? 0 : levels.volume)
    set(this.effects, levels.effects * 1.12)
    set(this.tunes, levels.music)
    set(this.streets, levels.city * 1.4)
  }

  private get ready() {
    return !!this.ctx && !this.levels.muted && (!this.live || this.live.state === 'running')
  }

  private channel(gain: number, pan: number): Out {
    const { ctx } = this, dry = ctx.createGain(), wet = ctx.createGain()
    dry.gain.value = wet.gain.value = gain
    if (pan) {
      const side = ctx.createStereoPanner()
      side.pan.value = pan * 0.8
      dry.connect(side).connect(this.effects)
    } else dry.connect(this.effects)
    wet.connect(this.wet)
    return { dry, wet, at: ctx.currentTime, p: 1 }
  }

  private envelope(out: Out, peak: number, at: number, attack: number, decay: number, wet: number) {
    const gain = this.ctx.createGain()
    gain.gain.setValueAtTime(0.0001, at)
    gain.gain.linearRampToValueAtTime(peak, at + attack)
    gain.gain.exponentialRampToValueAtTime(0.0001, at + attack + decay)
    gain.connect(out.dry)
    if (wet > 0) {
      const send = this.ctx.createGain()
      send.gain.value = wet
      gain.connect(send).connect(out.wet)
    }
    return gain
  }

  private tone(out: Out, { from, to = from, wait = 0, peak, decay, attack = 0.003, type = 'sine', wet = 0.25, glide = decay }: Tone) {
    const at = out.at + wait, osc = this.ctx.createOscillator()
    osc.type = type
    osc.frequency.setValueAtTime(from * out.p, at)
    if (to !== from) osc.frequency.exponentialRampToValueAtTime(to * out.p, at + glide)
    osc.connect(this.envelope(out, peak, at, attack, decay, wet))
    osc.start(at)
    osc.stop(at + attack + decay + 0.05)
    return osc
  }

  private hiss(out: Out, { peak, decay, from, to = from, wait = 0, attack = 0.002, q = 0.8, type = 'bandpass', wet = 0.2 }: Hiss) {
    const at = out.at + wait, source = this.ctx.createBufferSource(), filter = this.ctx.createBiquadFilter()
    source.buffer = this.noise
    source.loop = true
    filter.type = type
    filter.Q.value = q
    filter.frequency.setValueAtTime(from, at)
    if (to !== from) filter.frequency.exponentialRampToValueAtTime(to, at + attack + decay)
    source.connect(filter).connect(this.envelope(out, peak, at, attack, decay, wet))
    source.start(at, Math.random() * 1.5)
    source.stop(at + attack + decay + 0.05)
  }

  private thud(out: Out, peak: number, from = 130, to = 46, decay = 0.18, wait = 0) {
    this.tone(out, { from, to, peak, decay, attack: 0.003, wait, wet: 0.15 })
  }

  private bell(out: Out, note: number, peak: number, decay = 0.9, wait = 0) {
    for (const [ratio, level] of [[1, 1], [2, 0.42], [3.01, 0.16]]) this.tone(out, { from: note * ratio, peak: peak * level, decay: decay / Math.sqrt(ratio), wait, wet: 0.6 })
  }

  private grains(out: Out, count: number, spread: number, low: number, high: number, peak: number, decay = 0.05) {
    for (let i = 0; i < count; i++) {
      const wait = spread * Math.random() ** 1.7, pitch = low * (high / low) ** Math.random(), level = peak * rnd(0.4, 1) * (1 - (wait / spread) * 0.7)
      this.tone(out, { from: pitch, to: pitch * 0.9, wait, peak: level, decay: decay * rnd(0.6, 1.6), wet: 0.4 })
      if (i % 2) this.hiss(out, { from: pitch * 1.2, q: 2.4, wait, peak: level * 1.6, decay: 0.03 })
    }
  }

  private drops(out: Out, count: number, peak: number, spread = 0.22) {
    for (let i = 0; i < count; i++) {
      const pitch = rnd(620, 1500)
      this.tone(out, { from: pitch, to: pitch * 1.5, wait: 0.02 + Math.random() * spread, peak: peak * rnd(0.4, 1), decay: 0.05, wet: 0.4 })
    }
  }

  private readonly sounds: Record<string, (o: Out) => void> = {
    jump: (o) => {
      this.hiss(o, { from: 480, to: 1700, peak: 0.3, decay: 0.16, attack: 0.02 })
      this.tone(o, { from: 170, to: 330, peak: 0.24, decay: 0.12, type: 'triangle' })
    },
    'land-roof': (o) => {
      this.thud(o, 0.6, 125, 46, 0.17)
      this.hiss(o, { from: 1100, to: 600, peak: 0.3, decay: 0.09 })
      this.grains(o, 4, 0.12, 700, 1700, 0.05, 0.02)
    },
    'land-floor': (o) => {
      this.thud(o, 0.5, 150, 58, 0.14)
      this.tone(o, { from: 330, to: 240, peak: 0.12, decay: 0.07 })
      this.hiss(o, { from: 1900, peak: 0.12, decay: 0.05 })
    },
    'land-wet': (o) => {
      this.thud(o, 0.5, 120, 46, 0.16)
      this.hiss(o, { from: 2200, to: 700, peak: 0.28, decay: 0.24, q: 0.5 })
      this.drops(o, 6, 0.08)
    },
    roll: (o) => {
      ;[0, 0.09, 0.2].forEach((wait, i) => this.thud(o, 0.42 - i * 0.1, 140 - i * 14, 56, 0.12, wait))
      this.hiss(o, { from: 520, to: 1300, peak: 0.2, decay: 0.3, attack: 0.05, q: 0.5 })
    },
    slide: (o) => {
      this.thud(o, 0.3, 160, 70, 0.1)
      this.hiss(o, { from: 1500, to: 800, peak: 0.2, decay: 0.2 })
    },
    vault: (o) => {
      this.thud(o, 0.32, 240, 120, 0.08)
      this.hiss(o, { from: 1500, peak: 0.24, decay: 0.045 })
      this.hiss(o, { from: 500, to: 1500, peak: 0.14, decay: 0.2, attack: 0.06, wait: 0.04 })
    },
    climb: (o) => {
      for (const wait of [0, 0.15]) {
        this.thud(o, 0.34, 200, 96, 0.09, wait)
        this.hiss(o, { from: 900, peak: 0.16, decay: 0.08, wait })
      }
    },
    ledge: (o) => {
      this.thud(o, 0.46, 150, 60, 0.16)
      this.hiss(o, { from: 1300, to: 500, peak: 0.24, decay: 0.32, wait: 0.03 })
      this.tone(o, { from: 180, to: 130, peak: 0.12, decay: 0.2, type: 'triangle', wait: 0.12 })
    },
    trip: (o) => {
      this.thud(o, 0.6, 170, 52, 0.2)
      this.thud(o, 0.36, 130, 50, 0.14, 0.13)
      this.tone(o, { from: 560, to: 190, peak: 0.13, decay: 0.3, type: 'triangle', wait: 0.03 })
      this.hiss(o, { from: 900, peak: 0.26, decay: 0.12 })
    },
    knock: (o) => {
      this.thud(o, 0.6, 180, 60, 0.18)
      for (const [f, peak, decay] of [[318, 0.26, 0.42], [742, 0.12, 0.26], [1180, 0.05, 0.14]]) this.tone(o, { from: f, to: f * 0.98, peak, decay, wet: 0.5 })
    },
    slam: (o) => {
      this.thud(o, 0.95, 165, 36, 0.4)
      this.hiss(o, { from: 520, to: 200, peak: 0.42, decay: 0.24, q: 0.5 })
      this.hiss(o, { from: 1800, peak: 0.18, decay: 0.06 })
    },
    hard: (o) => {
      this.thud(o, 0.8, 140, 40, 0.26)
      this.hiss(o, { from: 700, to: 300, peak: 0.32, decay: 0.16 })
      this.tone(o, { from: 240, to: 150, peak: 0.13, decay: 0.18, type: 'triangle', wait: 0.08 })
    },
    flop: (o) => {
      this.thud(o, 0.85, 130, 38, 0.3)
      this.hiss(o, { from: 1000, peak: 0.36, decay: 0.07 })
      this.thud(o, 0.3, 110, 50, 0.14, 0.2)
    },
    bounce: (o) => {
      const osc = this.tone(o, { from: 170, to: 470, peak: 0.36, decay: 0.55, glide: 0.4, type: 'triangle' })
      const lfo = this.ctx.createOscillator(), depth = this.ctx.createGain()
      lfo.frequency.value = 17
      depth.gain.setValueAtTime(70, o.at)
      depth.gain.linearRampToValueAtTime(8, o.at + 0.5)
      lfo.connect(depth).connect(osc.frequency)
      lfo.start(o.at)
      lfo.stop(o.at + 0.65)
      this.thud(o, 0.4, 150, 70, 0.12)
    },
    grab: (o) => {
      this.tone(o, { from: 620, peak: 0.15, decay: 0.24, wet: 0.5 })
      this.tone(o, { from: 1560, peak: 0.05, decay: 0.14, wet: 0.5 })
      this.thud(o, 0.3, 200, 100, 0.07)
      this.hiss(o, { from: 2400, peak: 0.1, decay: 0.04 })
    },
    swing: (o) => {
      this.hiss(o, { from: 260, to: 1300, peak: 0.26, decay: 0.34, attack: 0.2, q: 0.6 })
      this.tone(o, { from: 340, to: 300, peak: 0.05, decay: 0.3, type: 'triangle', wait: 0.05 })
    },
    trick: (o) => {
      this.hiss(o, { from: 420, to: 2300, peak: 0.24, decay: 0.2, attack: 0.06, q: 0.7 })
      this.hiss(o, { from: 420, to: 1900, peak: 0.16, decay: 0.18, attack: 0.05, wait: 0.17, q: 0.7 })
    },
    trickDone: (o) => {
      this.bell(o, 587, 0.13, 0.4)
      this.bell(o, 880, 0.15, 0.6, 0.075)
    },
    combo: (o) => {
      this.bell(o, 523, 0.16, 0.32)
      this.thud(o, 0.2, 240, 130, 0.05)
    },
    comboMiss: (o) => {
      this.tone(o, { from: 196, to: 147, peak: 0.16, decay: 0.16, type: 'triangle' })
      this.hiss(o, { from: 500, peak: 0.06, decay: 0.05 })
    },
    armed: (o) => {
      ;[784, 988, 1175].forEach((f, i) => this.bell(o, f, 0.13, 0.55, i * 0.05))
      this.hiss(o, { from: 500, to: 2600, peak: 0.12, decay: 0.34, attack: 0.1, q: 0.7 })
    },
    stunt: (o) => {
      this.thud(o, 0.4, 170, 60, 0.16)
      this.hiss(o, { from: 260, to: 1900, peak: 0.3, decay: 0.5, attack: 0.12, q: 0.6 })
      ;[392, 494, 587, 784].forEach((f, i) => this.tone(o, { from: f, peak: 0.075, decay: 0.7, attack: 0.03, wait: 0.05 + i * 0.045, type: 'triangle', wet: 0.6 }))
    },
    stuntDone: (o) => {
      ;[523, 659, 784, 1047, 1319].forEach((f, i) => this.bell(o, f, 0.13, 0.8, i * 0.06))
      this.thud(o, 0.35, 120, 50, 0.2)
    },
    coffee: (o) => {
      this.tone(o, { from: 380, to: 760, peak: 0.3, decay: 0.08 })
      this.bell(o, 988, 0.17, 0.45, 0.06)
    },
    commit: (o) => {
      ;[523, 659, 784, 1047].forEach((f, i) => this.bell(o, f, 0.13, 0.7, i * 0.075))
      this.hiss(o, { from: 1200, to: 3000, peak: 0.06, decay: 0.3, attack: 0.05 })
    },
    squash: (o) => {
      this.hiss(o, { from: 1100, to: 260, peak: 0.4, decay: 0.2, q: 0.9 })
      this.tone(o, { from: 320, to: 80, peak: 0.34, decay: 0.17 })
      this.drops(o, 5, 0.1, 0.18)
    },
    cerrar: (o) => {
      ;[620, 520, 390, 260].forEach((f, i) => this.tone(o, { from: f, to: f * 0.9, peak: 0.1, decay: 0.07, type: 'square', wait: i * 0.045, wet: 0.2 }))
      this.thud(o, 0.4, 190, 70, 0.12)
      this.hiss(o, { from: 1500, to: 500, peak: 0.24, decay: 0.14 })
      this.bell(o, 784, 0.1, 0.4, 0.2)
    },
    throw: (o) => {
      this.hiss(o, { from: 240, to: 1000, peak: 0.26, decay: 0.42, attack: 0.12, q: 0.7 })
      this.tone(o, { from: 220, to: 420, peak: 0.07, decay: 0.4, attack: 0.05, type: 'triangle' })
    },
    change: (o) => {
      this.tone(o, { from: 62, to: 128, peak: 0.42, decay: 0.85, attack: 0.08 })
      this.hiss(o, { from: 180, to: 620, peak: 0.3, decay: 0.8, attack: 0.08, q: 0.5 })
      ;[330, 392, 494, 587].forEach((f, i) => this.tone(o, { from: f, peak: 0.08, decay: 0.09, type: 'triangle', wait: 0.12 + i * 0.09 }))
    },
    glass: (o) => {
      this.thud(o, 0.4, 190, 80, 0.12)
      this.hiss(o, { from: 3400, to: 1900, peak: 0.3, decay: 0.2, q: 0.5, wet: 0.5 })
      this.grains(o, 26, 0.65, 1500, 4600, 0.07, 0.09)
    },
    puddle: (o) => {
      this.hiss(o, { from: 1700, to: 620, peak: 0.24, decay: 0.2, q: 0.5 })
      this.drops(o, 5, 0.07)
    },
    slab: (o) => {
      this.thud(o, 0.6, 105, 44, 0.2)
      this.hiss(o, { from: 640, peak: 0.34, decay: 0.16 })
    },
    thud: (o) => {
      this.thud(o, 0.85, 120, 38, 0.32)
      this.hiss(o, { from: 420, to: 180, peak: 0.36, decay: 0.24, q: 0.5 })
    },
    thunder: (o) => {
      this.hiss(o, { from: 700, to: 90, peak: 0.34, decay: 0.5, attack: 0.04, type: 'lowpass', wait: 0.5 })
      this.hiss(o, { from: 240, to: 60, peak: 0.75, decay: 3.4, attack: 0.3, type: 'lowpass', wait: 0.7, wet: 0.7 })
    },
    hint: (o) => {
      this.bell(o, 659, 0.13, 0.5)
      this.bell(o, 988, 0.13, 0.7, 0.11)
    },
    swoosh: (o) => this.hiss(o, { from: 320, to: 1900, peak: 0.24, decay: 0.3, attack: 0.08, q: 0.6 }),
    'ui-hover': (o) => this.tone(o, { from: 560, to: 620, peak: 0.05, decay: 0.05 }),
    'ui-press': (o) => {
      this.tone(o, { from: 300, to: 620, peak: 0.2, decay: 0.1, type: 'triangle' })
      this.hiss(o, { from: 1800, peak: 0.1, decay: 0.03 })
    },
    'ui-star': (o) => {
      const { stars } = this
      stars.n = o.at - stars.at < 1 ? stars.n + 1 : 0
      stars.at = o.at
      this.bell(o, [659, 784, 1047][stars.n % 3], 0.2, 1)
      this.thud(o, 0.3, 200, 90, 0.1)
    },
    typing: (o) => {
      for (let i = 0; i < 16; i++) {
        const wait = i * 0.075 + Math.random() * 0.04
        this.hiss(o, { from: rnd(1500, 2600), q: 1.6, peak: rnd(0.1, 0.2), decay: 0.022, wait })
        this.thud(o, 0.08, 260, 190, 0.03, wait)
      }
    },
    fall: (o) => {
      this.tone(o, { from: 880, to: 150, peak: 0.12, decay: 1.25, attack: 0.05, glide: 1.25, type: 'triangle', wet: 0.6 })
      this.hiss(o, { from: 300, to: 1300, peak: 0.24, decay: 0.5, attack: 0.9, q: 0.6 })
    },
    splash: (o) => {
      this.thud(o, 0.5, 100, 34, 0.4)
      this.hiss(o, { from: 500, to: 200, peak: 0.2, decay: 0.3, wet: 0.9 })
      for (let i = 0; i < 8; i++) this.tone(o, { from: i % 2 ? 640 : 820, peak: 0.032, decay: 0.12, attack: 0.02, type: 'triangle', wait: 0.42 + i * 0.17, wet: 1.4 })
    },
    paper: (o) => {
      for (let i = 0; i < 9; i++) this.hiss(o, { from: rnd(1500, 3600), q: 1.2, peak: rnd(0.06, 0.16), decay: rnd(0.03, 0.07), wait: i * 0.05 + Math.random() * 0.03 })
    },
    bell: (o) => {
      this.bell(o, 1046, 0.13, 1.1)
      this.bell(o, 1046, 0.1, 1.1, 0.22)
    },
    escape: (o) => {
      ;[131, 196, 262, 330, 392, 523].forEach((f, i) => this.tone(o, { from: f, peak: 0.12, decay: 2.6, attack: 0.04 + i * 0.03, type: 'triangle', wet: 0.7 }))
      this.hiss(o, { from: 300, to: 2600, peak: 0.16, decay: 1.2, attack: 0.2, q: 0.5 })
    },
    quake: (o) => {
      this.hiss(o, { from: 260, to: 70, peak: 0.6, decay: 3.4, attack: 0.5, type: 'lowpass', wet: 0.5 })
      for (let i = 0; i < 7; i++) this.thud(o, rnd(0.18, 0.36), rnd(80, 110), 38, 0.3, 0.3 + i * 0.4 + Math.random() * 0.2)
    },
  }

  play(name: string, { gain = 1, pitch = 1, pan = 0 }: { gain?: number; pitch?: number; pan?: number } = {}) {
    if (!this.ready || gain <= 0.02) return
    const out = this.channel(gain, pan)
    out.p = pitch * (name.startsWith('ui') || name === 'combo' ? 1 : rnd(0.96, 1.04))
    this.sounds[name]?.(out)
  }

  get names() {
    return Object.keys(this.sounds)
  }

  step(surface: string, force = 1, pan = 0) {
    if (!this.ready || force < 0.06) return
    const o = this.channel(force * rnd(0.8, 1.05), pan)
    o.p = rnd(0.92, 1.08)
    this.thud(o, 0.26, surface === 'floor' ? 170 : 135, 66, 0.075)
    if (surface === 'floor') this.hiss(o, { from: 1500, peak: 0.075, decay: 0.03 })
    else if (surface === 'wet') {
      this.hiss(o, { from: 2000, to: 900, peak: 0.13, decay: 0.09, q: 0.6 })
      this.drops(o, 1, 0.045, 0.06)
    } else this.hiss(o, { from: 1050, to: 700, peak: 0.16, decay: 0.05 })
  }

  // Balbuceo con las vocales y la entonación de la frase, como en los juegos de caricatura.
  voice(team: string, who: number, text: string, pan = 0) {
    if (!this.ready) return
    const { ctx } = this, v = VOICES[team as Team] ?? VOICES.hero, syllables = [...text.toLowerCase().normalize('NFD')].filter((c) => 'aeiou '.includes(c)).slice(0, 26)
    const base = v.pitch * v.spread[who % v.spread.length], loud = text.includes('¡') ? 1.2 : 0.95, asks = text.includes('?')
    const at = Math.max(ctx.currentTime, Math.min(this.talking, ctx.currentTime + 0.2)), out = this.channel(0.85 * loud * v.level, pan)
    const osc = ctx.createOscillator(), body = ctx.createGain(), low = ctx.createBiquadFilter(), high = ctx.createBiquadFilter(), soft = ctx.createBiquadFilter()
    osc.type = v.wave
    body.gain.value = 0
    low.type = high.type = 'bandpass'
    low.Q.value = 3.2
    high.Q.value = 5
    soft.type = 'lowpass'
    soft.frequency.value = 2400
    osc.connect(body)
    const lift = ctx.createGain()
    lift.gain.value = v.wave === 'triangle' ? 1.5 : 0.7
    body.connect(low).connect(lift)
    body.connect(high).connect(lift)
    lift.connect(soft).connect(out.dry)
    let t = at
    syllables.forEach((c, i) => {
      const pace = v.pace * rnd(0.85, 1.2)
      if (c !== ' ') {
        const u = i / syllables.length, tune = 1 + Math.sin(i * 1.9) * 0.09 + (asks ? u * u * 0.36 : -u * 0.12) + rnd(-0.03, 0.03), [f1, f2] = VOWELS[c]
        osc.frequency.setTargetAtTime(base * tune, t, 0.012)
        low.frequency.setTargetAtTime(f1, t, 0.012)
        high.frequency.setTargetAtTime(f2, t, 0.012)
        body.gain.setTargetAtTime(0.34, t, 0.009)
        body.gain.setTargetAtTime(0.0001, t + pace * 0.6, 0.016)
      }
      t += c === ' ' ? pace * 0.45 : pace
    })
    this.talking = t
    osc.start(at)
    osc.stop(t + 0.15)
  }

  loop(name: 'slide' | 'zip' | 'wind', on: boolean) {
    if (!this.ctx) return
    const now = this.ctx.currentTime, active = this.loops.get(name)
    if (!on) {
      if (!active) return
      active.gain.gain.setTargetAtTime(0, now, 0.05)
      active.stop()
      this.loops.delete(name)
      return
    }
    if (active || !this.ready) return
    const { ctx } = this, gain = ctx.createGain(), source = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), nodes: AudioScheduledSourceNode[] = [source]
    source.buffer = this.noise
    source.loop = true
    filter.type = 'bandpass'
    filter.Q.value = name === 'zip' ? 3 : 0.7
    filter.frequency.setValueAtTime({ slide: 1150, zip: 900, wind: 420 }[name], now)
    filter.frequency.linearRampToValueAtTime({ slide: 760, zip: 1900, wind: 760 }[name], now + (name === 'zip' ? 1.8 : 0.8))
    source.connect(filter).connect(gain).connect(this.effects)
    if (name === 'zip') {
      const osc = ctx.createOscillator(), level = ctx.createGain()
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(190, now)
      osc.frequency.linearRampToValueAtTime(400, now + 1.8)
      level.gain.value = 0.35
      osc.connect(level).connect(gain)
      osc.start()
      nodes.push(osc)
    }
    gain.gain.setValueAtTime(0, now)
    gain.gain.linearRampToValueAtTime({ slide: 0.2, zip: 0.2, wind: 0.3 }[name], now + 0.06)
    source.start(now, Math.random())
    this.loops.set(name, { gain, stop: () => nodes.forEach((n) => n.stop(this.ctx.currentTime + 0.4)) })
  }

  scene(team: 'th' | 'po' | 'qa', mode: Mood) {
    this.now = [team, mode]
    if (!this.ctx) return
    if (mode !== 'end') this.loop('wind', false)
    this.music.scene(team, mode)
    this.ambience.scene(team)
  }

  update(state: { near: number; flow: number; rate: number; inside: boolean }) {
    if (!this.ctx || (this.live && this.live.state !== 'running')) return
    this.music.update(state)
    this.ambience.update(state.inside)
  }

  hush(on: boolean) {
    if (!this.ctx) return
    for (const name of ['slide', 'zip', 'wind'] as const) if (on) this.loop(name, false)
    this.music.hush(on)
  }
}
