import { Bot, type BotOptions } from '../src/sim/bot'
import type { Level } from '../src/sim/level'
import { Sim, STEP, type SimEvent } from '../src/sim/sim'

export function random(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function play(level: Level, options: BotOptions = {}, from = -1, limit = 200) {
  const sim = new Sim(level, from)
  const bot = new Bot(sim, options)
  const log: SimEvent[] = []
  while (!sim.over && sim.clock < limit) {
    bot.act()
    sim.step()
    log.push(...sim.drain())
  }
  return { sim, log }
}

export const idle = (sim: Sim, seconds: number) => {
  for (let t = 0; t < seconds && !sim.over; t += STEP) sim.step()
}
