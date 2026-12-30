import type { Action } from './sim'

export type StuntId = 'muro' | 'asta' | 'grua' | 'dron'

export interface Stunt {
  id: StuntId
  keys: Action[]
  // La combinación se acepta desde `from`; el salto sale solo al llegar a `at`.
  from: number
  at: number
  y: number
  x1: number
  y1: number
  span: number
  stretch: number
}

export interface Pace {
  part: 0 | 1 | 2
  // Avance dentro de la parte, de 0 a 1.
  u: number
  x: number
  y: number
  z: number
  hold: number
  tilt: number
}

const FALL = 24
const GRIP = 2.05
const TAU = Math.PI * 2
const RAD = Math.PI / 180

// Segundos de impulso, de parkour y de vuelo.
export const PARTS: Record<StuntId, [number, number, number]> = {
  muro: [0.3, 1.02, 0.8],
  asta: [0.27, 1, 0.88],
  grua: [0.3, 0.42, 1.12],
  dron: [0.29, 1.35, 0.78],
}
export const BAR = { x: 3.6, y: 3.2 }
const REACH: Record<StuntId, number> = { muro: 20.1, asta: 13.7, grua: 17.8, dron: 22.4 }
const DEPTH: Record<StuntId, number> = { muro: -0.5, asta: 0, grua: -1.15, dron: 0 }

export const spanOf = (id: StuntId) => PARTS[id].reduce((a, b) => a + b, 0)
export const reachOf = (id: StuntId, stretch: number) => (id === 'asta' ? 5.2 + 8.5 * stretch : REACH[id] * stretch)

const mix = (a: number, b: number, t: number) => a + (b - a) * t
const smooth = (t: number) => t * t * (3 - 2 * t)
const arc = (from: number, to: number, seconds: number, u: number) => mix(from, to, u) + (FALL * seconds * seconds * u * (1 - u)) / 2

// Ángulo de la vuelta en el asta: rápido abajo y lento arriba, como un columpio.
const turn = (u: number) => {
  const a = mix(-27, 400, u) * RAD
  return a + 0.32 * Math.sin(a)
}

export function locate(s: Stunt, time: number): Pace {
  const [a, b, c] = PARTS[s.id], k = s.stretch, depth = DEPTH[s.id]
  const part = time < a ? 0 : time < a + b ? 1 : 2
  const u = Math.min(1, part === 0 ? time / a : part === 1 ? (time - a) / b : (time - a - b) / c)
  const at = (x: number, y: number, hold = 0, tilt = 0): Pace => ({ part, u, x: s.at + x, y: s.y + y, z: depth, hold, tilt })
  const fly = (x: number, y: number) => at(mix(x, s.x1 - s.at, u), arc(y, s.y1 - s.y, c, u), 1 - smooth(Math.min(1, u * 1.6)))
  const rise = (x: number, y: number) => at(x * u, arc(0, y, a, u), smooth(u))
  switch (s.id) {
    case 'muro': {
      const x0 = 2.9 * k, x1 = 12.7 * k
      if (part === 0) return rise(x0, 1.75)
      if (part === 1) return at(mix(x0, x1, u), mix(1.75, 1.95, u) + 3 * u * (1 - u), 1)
      return fly(x1, 1.95)
    }
    case 'asta': {
      const spot = (angle: number) => [BAR.x + Math.sin(angle) * GRIP, BAR.y - Math.cos(angle) * GRIP]
      if (part === 0) return rise(...(spot(turn(0)) as [number, number]))
      const angle = turn(part === 1 ? u : 1), [x, y] = spot(angle)
      return part === 1 ? at(x, y, 1, ((((angle + Math.PI) % TAU) + TAU) % TAU) - Math.PI) : fly(x, y)
    }
    case 'grua': {
      const x0 = 3.1 * k, x1 = 7.3 * k
      if (part === 0) return rise(x0, 1.5)
      return part === 1 ? at(mix(x0, x1, u), 1.5 - 0.22 * Math.sin(Math.PI * u), 1) : fly(x1, 1.5)
    }
    case 'dron': {
      const x0 = 2.7 * k, x1 = 15.4 * k, dip = 1.3 - 0.75 * Math.sin(Math.PI * Math.min(1, u * 1.7)) + 1.7 * smooth(Math.max(0, (u - 0.35) / 0.65))
      if (part === 0) return rise(x0, 1.3)
      return part === 1 ? at(mix(x0, x1, u * (0.86 + 0.14 * u)), dip, 1, Math.sin(u * 9) * 0.3 * (1 - u * 0.5)) : fly(x1, 3)
    }
  }
}
