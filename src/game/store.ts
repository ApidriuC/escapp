import type { Lesson } from '../sim/level'
import type { Graphics } from '../render/stage'

export interface Settings {
  volume: number
  effects: number
  music: number
  city: number
  muted: boolean
  graphics: Graphics
  shake: boolean
}

export interface Best { stars: number; style: number; time: number; coffee: number }
export interface Progress { unlocked: number; best: Record<string, Best>; learned: Lesson[] }

const SETTINGS_KEY = 'escapp:ajustes', PROGRESS_KEY = 'escapp:progreso'
export const DEFAULTS: Settings = { volume: 0.8, effects: 1, music: 0.7, city: 0.9, muted: false, graphics: 'auto', shake: true }

function read(key: string, storage: Storage): any {
  try {
    return JSON.parse(storage.getItem(key) ?? 'null')
  } catch {
    return null
  }
}

function write(key: string, value: unknown, storage: Storage) {
  try {
    storage.setItem(key, JSON.stringify(value))
  } catch {
    // Sin permiso para guardar, la partida sigue igual y solo se pierde el progreso.
  }
}

const share = (v: unknown, fallback: number) => (typeof v === 'number' && v >= 0 && v <= 1 ? v : fallback)

export class Store {
  readonly settings: Settings
  readonly progress: Progress
  onSettings: (settings: Settings) => void = () => {}

  constructor(private readonly storage: Storage = localStorage) {
    const s = read(SETTINGS_KEY, storage) ?? {}
    this.settings = {
      volume: share(s.volume, DEFAULTS.volume), effects: share(s.effects, DEFAULTS.effects), music: share(s.music, DEFAULTS.music), city: share(s.city, DEFAULTS.city),
      muted: s.muted === true, shake: s.shake !== false, graphics: ['auto', 'high', 'saver'].includes(s.graphics) ? s.graphics : 'auto',
    }
    const p = read(PROGRESS_KEY, storage) ?? {}
    this.progress = {
      unlocked: Number.isInteger(p.unlocked) && p.unlocked >= 0 ? p.unlocked : 0,
      best: p.best && typeof p.best === 'object' ? p.best : {},
      learned: Array.isArray(p.learned) ? p.learned : [],
    }
  }

  set<K extends keyof Settings>(key: K, value: Settings[K]) {
    this.settings[key] = value
    write(SETTINGS_KEY, this.settings, this.storage)
    this.onSettings(this.settings)
  }

  learn(lesson: Lesson) {
    if (this.progress.learned.includes(lesson)) return
    this.progress.learned.push(lesson)
    this.save()
  }

  forgetLessons() {
    this.progress.learned = []
    this.save()
  }

  record(id: string, index: number, result: Best, levels: number) {
    const old = this.progress.best[id]
    this.progress.best[id] = old
      ? { stars: Math.max(old.stars, result.stars), style: Math.max(old.style, result.style), time: Math.min(old.time, result.time), coffee: Math.max(old.coffee, result.coffee) }
      : result
    this.progress.unlocked = Math.min(levels - 1, Math.max(this.progress.unlocked, index + 1))
    this.save()
    return !!old && result.style > old.style
  }

  private save() {
    write(PROGRESS_KEY, this.progress, this.storage)
  }
}

export function starsFor(coffee: number, coffees: number, fails: number) {
  return 1 + (coffee >= Math.ceil(coffees * 0.75) ? 1 : 0) + (fails <= 2 ? 1 : 0)
}
