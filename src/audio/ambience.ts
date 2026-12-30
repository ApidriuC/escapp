type City = 'th' | 'po' | 'qa'

export class Ambience {
  private readonly door: BiquadFilterNode
  private readonly traffic: GainNode
  private readonly rain: GainNode
  private readonly wind: GainNode
  private readonly breeze: BiquadFilterNode
  private readonly hum: GainNode
  private team: City = 'th'
  private due = 0
  private gust = 0
  private keys = 0
  private inside = false

  constructor(private readonly ctx: BaseAudioContext, private readonly out: AudioNode, private readonly noise: AudioBuffer) {
    this.door = ctx.createBiquadFilter()
    this.door.type = 'lowpass'
    this.door.frequency.value = 6000
    this.door.connect(out)
    this.traffic = this.bed('lowpass', 210, 0.5, this.door).gain
    this.rain = this.bed('bandpass', 2300, 0.4, this.door).gain
    const wind = this.bed('bandpass', 420, 0.8, this.door)
    this.wind = wind.gain
    this.breeze = wind.filter
    this.hum = this.bed('bandpass', 118, 6, out).gain
  }

  private bed(type: BiquadFilterType, frequency: number, q: number, to: AudioNode) {
    const { ctx } = this, source = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain()
    source.buffer = this.noise
    source.loop = true
    source.playbackRate.value = 0.9 + Math.random() * 0.2
    filter.type = type
    filter.frequency.value = frequency
    filter.Q.value = q
    gain.gain.value = 0
    source.connect(filter).connect(gain).connect(to)
    source.start()
    return { gain, filter }
  }

  scene(team: City) {
    this.team = team
    const now = this.ctx.currentTime, set = (node: GainNode, value: number) => node.gain.setTargetAtTime(value, now, 0.8)
    set(this.traffic, { th: 0.34, po: 0.26, qa: 0.18 }[team])
    set(this.rain, team === 'po' ? 0.05 : 0)
    set(this.wind, { th: 0.045, po: 0.04, qa: 0.085 }[team])
  }

  update(inside: boolean) {
    const now = this.ctx.currentTime
    if (inside !== this.inside) {
      this.inside = inside
      this.door.frequency.setTargetAtTime(inside ? 420 : 6000, now, 0.12)
      this.hum.gain.setTargetAtTime(inside ? 0.5 : 0, now, 0.2)
    }
    if (now > this.gust) {
      this.gust = now + 1.6 + Math.random() * 2.4
      this.breeze.frequency.setTargetAtTime(300 + Math.random() * 380, now, 0.9)
    }
    if (inside && now > this.keys) {
      this.keys = now + 0.05 + Math.random() * (Math.random() < 0.15 ? 1.2 : 0.14)
      this.click(now)
    }
    if (now < this.due) return
    this.due = now + 4 + Math.random() * 6
    if (inside) this.phone(now)
    else [this.horn, this.siren, this.team === 'qa' ? this.crickets : this.birds][Math.floor(Math.random() * 3)].call(this, now)
  }

  private voice(type: OscillatorType, peak: number, at: number, attack: number, hold: number, release: number, pan: number, cut = 1500) {
    const { ctx } = this, osc = ctx.createOscillator(), gain = ctx.createGain(), soft = ctx.createBiquadFilter(), side = ctx.createStereoPanner()
    osc.type = type
    soft.type = 'lowpass'
    soft.frequency.value = cut
    side.pan.value = pan
    gain.gain.setValueAtTime(0, at)
    gain.gain.linearRampToValueAtTime(peak, at + attack)
    gain.gain.setValueAtTime(peak, at + attack + hold)
    gain.gain.linearRampToValueAtTime(0, at + attack + hold + release)
    osc.connect(soft).connect(gain).connect(side).connect(this.inside ? this.out : this.door)
    osc.start(at)
    osc.stop(at + attack + hold + release + 0.05)
    return osc
  }

  private horn(at: number) {
    const pan = Math.random() * 1.6 - 0.8, times = Math.random() < 0.5 ? 2 : 1
    for (let i = 0; i < times; i++) for (const f of [349, 440]) this.voice('sawtooth', 0.011, at + i * 0.32, 0.03, 0.16, 0.12, pan, 760).frequency.value = f * 0.94
  }

  private siren(at: number) {
    const osc = this.voice('triangle', 0.017, at, 1.4, 1.6, 2, Math.random() * 1.6 - 0.8, 900)
    for (let i = 0; i <= 8; i++) osc.frequency.linearRampToValueAtTime(i % 2 ? 640 : 470, at + i * 0.62)
  }

  private birds(at: number) {
    const pan = Math.random() * 1.6 - 0.8
    for (let i = 0; i < 4; i++) {
      const t = at + i * (0.13 + Math.random() * 0.05), osc = this.voice('sine', 0.012, t, 0.015, 0.02, 0.06, pan, 5000)
      osc.frequency.setValueAtTime(2100 + Math.random() * 500, t)
      osc.frequency.linearRampToValueAtTime(1700, t + 0.09)
    }
  }

  private crickets(at: number) {
    const pan = Math.random() * 1.6 - 0.8
    for (let i = 0; i < 9; i++) this.voice('sine', 0.007, at + i * 0.075 + (i > 4 ? 0.3 : 0), 0.01, 0.01, 0.03, pan, 5000).frequency.value = 2900
  }

  private phone(at: number) {
    const pan = Math.random() < 0.5 ? -0.6 : 0.6
    for (let i = 0; i < 10; i++) this.voice('sine', 0.016, at + i * 0.055 + (i > 4 ? 0.35 : 0), 0.008, 0.02, 0.03, pan, 3000).frequency.value = i % 2 ? 880 : 988
  }

  private click(at: number) {
    const { ctx } = this, source = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain(), side = ctx.createStereoPanner()
    source.buffer = this.noise
    filter.type = 'bandpass'
    filter.frequency.value = 1500 + Math.random() * 1100
    filter.Q.value = 2
    side.pan.value = Math.random() * 1.8 - 0.9
    gain.gain.setValueAtTime(0.03 + Math.random() * 0.04, at)
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.03)
    source.connect(filter).connect(gain).connect(side).connect(this.out)
    source.start(at, Math.random(), 0.04)
  }
}
