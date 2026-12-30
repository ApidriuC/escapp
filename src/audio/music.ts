export type Mood = 'menu' | 'run' | 'story' | 'end'
type Team = 'th' | 'po' | 'qa'

interface Song {
  bpm: number
  root: number
  // Acorde de cada compás, en semitonos sobre la tónica.
  chords: number[][]
  bass: string
  kick: string
  snare: string
  arp: number[]
  lead: (number | null)[]
  wave: OscillatorType
}

const SONGS: Record<Team, Song> = {
  th: {
    bpm: 122, root: 45, wave: 'triangle',
    chords: [[0, 3, 7, 10], [5, 9, 12, 15], [-2, 2, 5, 9], [3, 7, 10, 14]],
    bass: 'x..x..x.x..x.x..', kick: 'x...x...x...x..x', snare: '....x.......x...',
    arp: [0, 2, 1, 3, 2, 1, 3, 2], lead: [19, null, 17, 15, null, 12, 15, null, 17, null, null, 14, 12, null, 10, null],
  },
  po: {
    bpm: 128, root: 43, wave: 'sawtooth',
    chords: [[0, 3, 7, 12], [-4, 0, 3, 8], [3, 7, 10, 15], [-2, 2, 5, 10]],
    bass: 'x.x.x.x.x.x.x.x.', kick: 'x...x...x...x...', snare: '....x.......x..x',
    arp: [0, 1, 2, 3, 2, 3, 1, 2], lead: [15, null, null, 14, null, 12, null, 10, 12, null, null, 7, null, null, 10, null],
  },
  qa: {
    bpm: 138, root: 40, wave: 'square',
    chords: [[0, 3, 7, 12], [1, 5, 8, 13], [0, 3, 7, 10], [-2, 1, 5, 10]],
    bass: 'x.xx.xx.x.xx.x.x', kick: 'x..x..x.x..x..x.', snare: '....x..x....x...',
    arp: [3, 0, 2, 0, 1, 3, 0, 2], lead: [12, null, 13, 12, null, null, 8, null, 7, null, 8, null, 5, null, 3, null],
  },
}
const hz = (note: number) => 440 * 2 ** ((note - 69) / 12)
const clamp = (v: number) => Math.min(1, Math.max(0, v))

export class Music {
  private readonly filter: BiquadFilterNode
  private readonly gain: GainNode
  private readonly buses: Record<'drums' | 'bass' | 'pad' | 'arp' | 'lead' | 'fear', GainNode>
  private readonly hits: Record<'kick' | 'snare' | 'hat', AudioBuffer>
  private song = SONGS.th
  private mood: Mood | null = null
  private step = 0
  private next = 0
  private near = 0

  constructor(private readonly ctx: BaseAudioContext, out: AudioNode) {
    this.gain = ctx.createGain()
    this.gain.gain.value = 0.62
    this.filter = ctx.createBiquadFilter()
    this.filter.type = 'lowpass'
    this.filter.frequency.value = 900
    this.filter.connect(this.gain).connect(out)
    const bus = () => {
      const node = ctx.createGain()
      node.gain.value = 0
      node.connect(this.filter)
      return node
    }
    this.buses = { drums: bus(), bass: bus(), pad: bus(), arp: bus(), lead: bus(), fear: bus() }
    this.hits = {
      kick: this.bake(0.24, (t) => Math.sin(2 * Math.PI * (48 * t + 4.2 * (1 - Math.exp(-t * 32)))) * Math.exp(-t * 15) * 0.9),
      snare: this.bake(0.18, (t, n) => (n * 0.5 * Math.exp(-t * 26) + Math.sin(2 * Math.PI * 190 * t) * 0.4 * Math.exp(-t * 30)) * 0.8, 0.45),
      hat: this.bake(0.06, (t, n) => n * Math.exp(-t * 80) * 0.5, 0.8),
    }
  }

  private bake(seconds: number, wave: (t: number, noise: number) => number, bright = 1) {
    const { sampleRate } = this.ctx, buffer = this.ctx.createBuffer(1, Math.floor(seconds * sampleRate), sampleRate), data = buffer.getChannelData(0)
    let low = 0
    for (let i = 0; i < data.length; i++) {
      low += (Math.random() * 2 - 1 - low) * bright
      data[i] = wave(i / sampleRate, low) * Math.min(1, (data.length - i) / 200)
    }
    return buffer
  }

  scene(team: Team, mood: Mood) {
    if (this.song !== SONGS[team] || this.mood === null) {
      this.song = SONGS[team]
      this.step = 0
      this.next = this.ctx.currentTime + 0.12
    }
    this.mood = mood
    const mix = {
      menu: { drums: 0.32, bass: 0.6, pad: 0.8, arp: 0.7, lead: 0 },
      run: { drums: 0.85, bass: 0.9, pad: 0.55, arp: 0.6, lead: 0 },
      story: { drums: 0, bass: 0.5, pad: 0.7, arp: 0.35, lead: 0 },
      end: { drums: 0.7, bass: 0.8, pad: 0.9, arp: 0.8, lead: 0.9 },
    }[mood]
    for (const [name, value] of Object.entries(mix)) this.buses[name as keyof typeof mix].gain.setTargetAtTime(value, this.ctx.currentTime, 0.25)
    this.hush(false)
  }

  hush(on: boolean) {
    this.gain.gain.setTargetAtTime(on ? 0 : 0.62, this.ctx.currentTime, on ? 0.12 : 0.3)
  }

  update({ near, flow, rate, inside }: { near: number; flow: number; rate: number; inside: boolean }) {
    const { ctx, buses, mood } = this, now = ctx.currentTime
    if (!mood) return
    this.near += (near - this.near) * 0.06
    const open = mood === 'menu' ? 1500 : mood === 'story' ? 1100 : rate < 0.4 ? 420 : inside ? 2200 : 3400 + this.near * 1600
    this.filter.frequency.setTargetAtTime(open, now, 0.1)
    if (mood === 'run') {
      buses.lead.gain.setTargetAtTime(clamp(flow * 1.2 - 0.2) * 0.8, now, 0.4)
      buses.fear.gain.setTargetAtTime(clamp(this.near * 1.5 - 0.25), now, 0.15)
    } else buses.fear.gain.setTargetAtTime(0, now, 0.2)
    if (this.next < now - 0.3) this.next = now + 0.05
    // La tensión acelera apenas el pulso.
    const span = 60 / (this.song.bpm * (1 + (mood === 'run' ? this.near * 0.07 : 0))) / 4
    while (this.next < now + 0.14) {
      this.beat(this.step++, this.next + (this.step % 2 ? 0 : span * 0.08), span)
      this.next += span
    }
  }

  private beat(step: number, at: number, span: number) {
    const { song, buses, mood } = this, i = step % 16, bar = Math.floor(step / 16) % song.chords.length, chord = song.chords[bar]
    const drums = mood !== 'story'
    if (drums && song.kick[i] === 'x' && (mood !== 'menu' || i % 8 === 0)) this.hit('kick', at, 0.75)
    if (drums && song.snare[i] === 'x') this.hit('snare', at, 0.4)
    if (drums) this.hit('hat', at, i % 4 === 2 ? 0.24 : 0.09)
    if (song.bass[i] === 'x' && (mood !== 'story' || i % 8 === 0)) this.note(buses.bass, 'triangle', hz(song.root + chord[0] + (i % 8 === 6 ? 12 : 0)), at, span * 1.7, 0.26, 700)
    if (i === 0) for (const n of chord) this.note(buses.pad, 'sawtooth', hz(song.root + 12 + n), at, span * 15, 0.045, 1100, 0.18)
    if (i % 2 === 0) this.note(buses.arp, song.wave, hz(song.root + 24 + chord[song.arp[(i / 2) % song.arp.length]]), at, span * 1.5, song.wave === 'triangle' ? 0.13 : 0.055, 1900)
    const tune = song.lead[i]
    if (tune !== null && bar % 2 === 0) this.note(buses.lead, 'triangle', hz(song.root + 12 + tune), at, span * 2.6, 0.15, 2400, 0.02)
    if (this.near > 0.1 && mood === 'run') {
      if (i % 8 === 0 || i % 8 === 2) this.note(buses.fear, 'sine', i % 8 ? 62 : 54, at, 0.16, 0.6, 400)
      if (i % 4 === 0) this.note(buses.fear, 'sawtooth', hz(song.root + 12 + (i % 8 ? 1 : 0)), at, span * 2, 0.05, 900)
    }
  }

  private hit(name: 'kick' | 'snare' | 'hat', at: number, level: number) {
    const source = this.ctx.createBufferSource(), gain = this.ctx.createGain()
    source.buffer = this.hits[name]
    gain.gain.value = level
    source.connect(gain).connect(this.buses.drums)
    source.start(at)
  }

  private note(out: AudioNode, type: OscillatorType, frequency: number, at: number, length: number, peak: number, cut: number, attack = 0.006) {
    const { ctx } = this, osc = ctx.createOscillator(), soft = ctx.createBiquadFilter(), gain = ctx.createGain()
    osc.type = type
    osc.frequency.value = frequency
    soft.type = 'lowpass'
    soft.frequency.value = cut
    gain.gain.setValueAtTime(0.0001, at)
    gain.gain.linearRampToValueAtTime(peak, at + attack)
    gain.gain.setTargetAtTime(0.0001, at + Math.max(attack, length * 0.45), length * 0.22)
    osc.connect(soft).connect(gain).connect(out)
    osc.start(at)
    osc.stop(at + length * 1.7)
  }
}
