import { JUMP, type Mode, type TrickId } from '../sim/sim'
import type { Actor } from '../render/character/figure'
import { BAR, locate, PARTS, type Stunt } from '../sim/stunts'
import { CLIPS } from './clips'
import { add, I, mirror, set, type Pose } from './pose'

export interface Motion {
  mode: Mode
  time: number
  span: number
  height: number
  tilt: number
  x: number
  y: number
  vx: number
  vy: number
  stunt?: Stunt | null
  trick: { id: TrickId; time: number; span: number } | null
}

const HANG = 2.15
const clamp = (v: number, min = 0, max = 1) => Math.min(max, Math.max(min, v))
const smooth = (t: number) => t * t * (3 - 2 * t)
const window = (u: number, a: number, b: number, c: number, d: number) => smooth(clamp((u - a) / (b - a))) * (1 - smooth(clamp((u - c) / (d - c))))

// Fase de la carrera con la que se retoma el paso al salir de cada movimiento.
const RESUME: Partial<Record<Mode, number>> = { vault: 0.5, hop: 0.6, climb: 0.3, ledge: 0.3, roll: 0.26, trip: 0.26, hard: 0, flop: 0.8, knock: 0.8, slide: 0.42, air: 0.5, stunt: 0.26 }

export type Style = (pose: Pose, phase: number, clock: number) => void

export class Runner {
  phase = 0
  effort = 1
  style: Style | null = null
  steps = 0
  ride: { stunt: Stunt | null; time: number } = { stunt: null, time: 0 }
  private last: Mode = 'run'
  private flipped = false
  private vaults = 0
  private entry = { x: 0, y: 0 }
  private jolt = 0
  private clock = 0
  private wasTrick = false

  constructor(readonly actor: Actor) {}

  reset(phase = 0) {
    this.phase = phase
    this.last = 'run'
    this.flipped = false
    this.ride = { stunt: null, time: 0 }
    this.actor.cut()
  }

  land(force: number) {
    this.jolt = Math.min(1, force / 13)
  }

  update(m: Motion, dt: number) {
    const { actor } = this
    this.clock += dt
    this.jolt *= Math.exp(-dt * 11)
    if (m.mode !== this.last) this.change(m)
    this.ride = { stunt: m.mode === 'stunt' ? m.stunt! : null, time: m.time }
    const pose = actor.target
    const u = m.span > 0 ? clamp(m.time / m.span) : 0
    let key: string = m.mode, blend = 0.2

    const root = actor.figure.root
    root.position.set(m.x, m.y, root.position.z)

    switch (m.mode) {
      case 'run': case 'finish': case 'caught': {
        const before = Math.floor(this.phase * 2)
        this.phase += (Math.max(1.5, m.vx) * dt) / (2.5 + m.vx * 0.2)
        if (Math.floor(this.phase * 2) !== before) this.steps++
        CLIPS.run.sample(this.phase, pose)
        const slow = clamp(1 - m.vx / 8)
        if (slow > 0) add(pose, { lean: -6 }, slow)
        pose[I.lift] -= this.jolt * 0.09
        pose[I.spine] += this.jolt * 16
        pose[I.head] -= this.jolt * 6
        key = 'run'
        break
      }
      case 'air': case 'fall': {
        if (m.trick) {
          CLIPS[m.trick.id].sample(m.trick.time / m.trick.span, pose)
          key = `trick-${m.trick.id}-${this.vaults}`
          blend = 0.12
          this.wasTrick = true
        } else if (m.mode === 'fall') {
          CLIPS.fall.sample(m.time * 1.9, pose)
          blend = 0.3
        } else {
          CLIPS.leap.sample((JUMP - m.vy) / (2 * JUMP), pose)
          if (this.flipped) mirror(pose)
          key = this.wasTrick ? 'after' : 'air'
          blend = 0.2
        }
        break
      }
      case 'vault': {
        const lazy = this.vaults % 2 === 0
        CLIPS[lazy ? 'lazy' : 'kong'].sample(u, pose)
        const x = this.entry.x + (m.span * Math.max(m.vx, 6)) * 0.46, y = this.entry.y + m.height - 0.1
        if (lazy) actor.figure.grab('R', x, y, 0.42, window(u, 0.08, 0.26, 0.5, 0.66))
        else for (const side of ['R', 'L'] as const) actor.figure.grab(side, x, y, side === 'R' ? 0.2 : -0.2, window(u, 0.16, 0.32, 0.46, 0.6))
        blend = 0.16
        break
      }
      case 'hop':
        CLIPS.hop.sample(u, pose)
        blend = 0.16
        break
      case 'climb': case 'ledge': {
        CLIPS[m.mode].sample(u, pose)
        const x = this.entry.x + 0.42, y = this.entry.y + m.height + 0.03
        const hold = m.mode === 'ledge' ? window(u, -0.1, 0, 0.72, 0.9) : window(u, 0.26, 0.44, 0.74, 0.9)
        for (const side of ['R', 'L'] as const) actor.figure.grab(side, x, y, side === 'R' ? 0.24 : -0.24, hold)
        blend = 0.16
        break
      }
      case 'slide': CLIPS.slide.sample(m.time, pose); blend = 0.17; break
      case 'roll': CLIPS.roll.sample(u, pose); blend = 0.13; break
      case 'slam': CLIPS.slam.sample(m.time, pose); blend = 0.08; break
      case 'hard': CLIPS.hard.sample(m.time, pose); blend = 0.12; break
      case 'trip': CLIPS.trip.sample(u, pose); blend = 0.12; break
      case 'flop': CLIPS.flop.sample(m.time, pose); blend = 0.12; break
      case 'knock': {
        const rise = Math.max(0, m.time - (m.span - 0.3))
        CLIPS.knock.sample(m.time < 0.5 ? m.time : 0.5 + Math.min(0.3, rise), pose)
        blend = 0.1
        break
      }
      case 'zip': {
        CLIPS.zip.sample(m.time, pose)
        for (const side of ['R', 'L'] as const) actor.figure.grab(side, m.x + (side === 'R' ? 0.09 : -0.07), m.y + HANG, 0, smooth(clamp(m.time / 0.12)))
        break
      }
      case 'swing': {
        CLIPS.swing.sample(u, pose)
        set(pose, { lean: pose[I.lean] - (m.tilt * 180) / Math.PI, x: -Math.sin(m.tilt) * 0.98, y: Math.cos(m.tilt) * 0.98 - 0.98 })
        const bx = m.x - Math.sin(m.tilt) * HANG, by = m.y + Math.cos(m.tilt) * HANG
        for (const side of ['R', 'L'] as const) actor.figure.grab(side, bx, by, side === 'R' ? 0.2 : -0.2, window(u, -0.1, 0.12, 0.86, 1))
        blend = 0.16
        break
      }
      case 'stunt': {
        const part = this.perform(m, m.stunt!, pose)
        key = `${m.stunt!.id}${part}`
        blend = part === 1 ? 0.14 : 0.12
        break
      }
    }
    this.style?.(pose, this.phase, this.clock)
    actor.drive(key, dt, blend)
  }

  private perform(m: Motion, stunt: Stunt, pose: Pose) {
    const { figure } = this.actor, { part, u, z, hold } = locate(stunt, m.time), { root } = figure
    root.position.z += (z - root.position.z) * hold
    if (part === 0) {
      CLIPS.leap.sample(u * 0.46, pose)
      const reach = stunt.id === 'asta' || stunt.id === 'dron' ? smooth(clamp((u - 0.35) / 0.65)) : 0
      set(pose, { armR: 172, elbR: 6, abdR: 6, armL: 170, elbL: 8, abdL: 6 }, reach)
      return part
    }
    if (part === 2) {
      CLIPS[stunt.id === 'muro' ? 'despegue' : stunt.id === 'dron' ? 'estrella' : 'doble'].sample(u, pose)
      if (stunt.id === 'asta') add(pose, { lean: -46 }, 1 - smooth(clamp(u / 0.5)))
      return part
    }
    if (stunt.id === 'muro' || stunt.id === 'grua') {
      const strides = stunt.id === 'muro' ? 2.4 : 1, seconds = PARTS[stunt.id][1], before = Math.floor(this.phase * 2)
      this.phase = Math.floor(this.phase) + ((0.2 + u * strides) % 1)
      if (Math.floor(this.phase * 2) !== before) this.steps++
      CLIPS.run.sample(this.phase, pose)
      if (stunt.id === 'muro') set(pose, { side: 50, bend: -10, abdR: 40, abdL: 62, look: -10, neck: -12 }, smooth(clamp((u * seconds) / 0.12)))
      return part
    }
    if (stunt.id === 'asta') {
      CLIPS.swing.sample(0.2 + 0.35 * (0.5 - 0.5 * Math.cos(m.tilt)), pose)
      set(pose, { lean: pose[I.lean] - (m.tilt * 180) / Math.PI, x: -Math.sin(m.tilt) * 0.98, y: Math.cos(m.tilt) * 0.98 - 0.98 })
      for (const side of ['R', 'L'] as const) figure.grab(side, stunt.at + BAR.x, stunt.y + BAR.y, side === 'R' ? 0.2 : -0.2, window(u, -0.1, 0.06, 0.95, 1))
      return part
    }
    CLIPS.zip.sample(0.25 + u * 1.4, pose)
    add(pose, { lean: (-m.tilt * 180) / Math.PI, hipR: Math.sin(this.clock * 13) * 26, hipL: -Math.sin(this.clock * 13) * 26 })
    for (const side of ['R', 'L'] as const) figure.grab(side, m.x + 0.04, m.y + HANG, side === 'R' ? 0.24 : -0.24, smooth(clamp(u / 0.08)))
    return part
  }

  private change(m: Motion) {
    const from = this.last
    this.last = m.mode
    this.entry = { x: m.x, y: m.y }
    this.wasTrick = false
    if (m.mode === 'air') {
      const p = this.phase - Math.floor(this.phase)
      this.flipped = from === 'run' && p >= 0.5
    }
    if (m.mode === 'vault') this.vaults++
    if (m.mode === 'run') {
      const resume = RESUME[from]
      if (resume !== undefined) this.phase = Math.ceil(this.phase) + resume + (from === 'air' && this.flipped ? 0.5 : 0)
    }
  }
}
