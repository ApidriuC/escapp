import { AudioEngine } from '../src/audio/engine'

const RATE = 44100
const db = (v: number) => (v <= 0 ? -99 : Math.round(200 * Math.log10(v)) / 10)

function describe(buffer: AudioBuffer, from = 0) {
  const left = buffer.getChannelData(0), right = buffer.getChannelData(1), window = 0.1 * RATE
  let peak = 0, at = 0, loud = 0, sum = 0, total = 0, slope = 0
  for (let i = Math.floor(from * RATE) + 1; i < left.length; i++) {
    const top = Math.max(Math.abs(left[i]), Math.abs(right[i]))
    if (top > peak) [peak, at] = [top, i / RATE]
    const e = left[i] * left[i]
    sum += e
    total += e
    slope += (left[i] - left[i - 1]) ** 2
    if (i % window === 0) [loud, sum] = [Math.max(loud, sum / window), 0]
  }
  return { peak: db(peak), at: Math.round(at * 100) / 100, loud: db(Math.sqrt(loud)), mean: db(Math.sqrt(total / (left.length - from * RATE))), bright: Math.round((Math.sqrt(slope / (total || 1)) * RATE) / 6.283) }
}

export async function record(seconds: number, levels: object, tick: (engine: AudioEngine, step: number) => void, from = 0) {
  const ctx = new OfflineAudioContext(2, seconds * RATE, RATE), engine = new AudioEngine()
  engine.build(ctx)
  engine.setLevels({ volume: 0.8, effects: 1, music: 0.7, city: 0.9, muted: false, ...levels })
  for (let step = 1; step < seconds * 20; step++) void ctx.suspend(step / 20).then(() => {
    tick(engine, step)
    void ctx.resume()
  })
  return describe(await ctx.startRendering(), from)
}
