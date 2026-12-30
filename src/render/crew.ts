import type * as THREE from 'three'
import { damp } from '../anim/animator'
import { set, type Partial as Part, type Pose } from '../anim/pose'
import { Runner, type Motion } from '../anim/runner'
import type { TeamId } from '../sim/level'
import type { Mode, Sample, Sim } from '../sim/sim'
import { Actor, Figure, type BodyGeometry } from './character/figure'

type Gesture = (phase: number, clock: number) => Part

const wave = (t: number, speed = 9) => Math.sin(t * speed)
const GESTURES: Record<TeamId, Gesture[]> = {
  th: [
    (_p, t) => ({ armR: 148 + wave(t) * 16, elbR: 26 + wave(t) * 20, abdR: 26, armL: 40, elbL: 96 }),
    () => ({ armR: 66, elbR: 112, abdR: 20, rotR: 34 }),
    (_p, t) => ({ armR: 158 + wave(t, 11) * 9, elbR: 18, abdR: 30, armL: 150 - wave(t, 11) * 9, elbL: 22, abdL: 30 }),
  ],
  po: [
    (_p, t) => ({ armR: 92 + wave(t, 5) * 8, elbR: 12, abdR: 6, armL: 34, elbL: 104 }),
    (_p, t) => ({ armR: 100 + wave(t, 12) * 14, elbR: 30, armL: 96 - wave(t, 12) * 14, elbL: 30 }),
    (p) => ({ armR: 60 + Math.sin(p * 6.28) * 60, elbR: 50, abdR: 50, armL: 60 - Math.sin(p * 6.28) * 60, elbL: 50, abdL: 50 }),
  ],
  qa: [
    (_p, t) => ({ armR: 72 + wave(t, 4) * 6, elbR: 48, abdR: 8, look: wave(t, 2) * 12 }),
    (_p, t) => ({ armR: 118 + wave(t, 6) * 16, elbR: 22, abdR: 14 }),
    (_p, t) => ({ armL: 46, elbL: 92, rotL: 40, armR: 96 + wave(t, 8) * 10, elbR: 20 }),
  ],
}

// Lo que el jugador hizo mal, el equipo lo hace bien.
const CLEAN: Partial<Record<Mode, Mode>> = { trip: 'vault', knock: 'slide', hard: 'run', flop: 'run', slam: 'run', caught: 'run', finish: 'run' }

export interface Member {
  figure: Figure
  actor: Actor
  runner: Runner
  lane: number
  lag: number
  talk: number
  x: number
  y: number
  free: boolean
  mode: Mode
}

export class Crew {
  readonly members: Member[]
  // Metros visibles entre el jugador y el borde izquierdo.
  room = 6
  private delay = 1.2
  private clock = 0

  constructor(readonly team: TeamId, bodies: BodyGeometry[], parent: THREE.Object3D) {
    this.members = bodies.map((body, i) => {
      const figure = new Figure(body), actor = new Actor(figure), runner = new Runner(actor)
      const gesture = GESTURES[team][i]
      runner.style = (pose: Pose, phase, clock) => {
        const m = this.members[i]
        if (m.mode === 'run') set(pose, gesture(phase, clock + i), 0.85)
        const open = m.talk > 0 ? 0.55 + 0.45 * Math.sin(clock * 23 + i) * Math.sin(clock * 9) : 0.12
        set(pose, { mouth: open, brows: m.talk > 0 ? 1 : 0.3 })
      }
      parent.add(figure.root)
      return { figure, actor, runner, lane: [0.35, -0.75, 0.95][i], lag: [0, 0.2, 0.42][i], talk: 0, x: -99, y: 0, free: false, mode: 'run' as Mode }
    })
  }

  get last() {
    return Math.min(...this.members.map((m) => m.x))
  }

  speak(who: number, seconds: number) {
    this.members[who % this.members.length].talk = seconds
  }

  reset(sim: Sim) {
    this.delay = this.wanted(sim) + 0.5
    for (const m of this.members) {
      m.free = false
      m.talk = 0
      m.runner.reset(m.lag * 3)
      m.figure.root.visible = true
      m.figure.root.rotation.set(0, 0, 0)
    }
  }

  // La ventaja de las reglas se reparte en los metros que se ven detrás del jugador: con ventaja normal
  // el equipo asoma por el borde y solo desaparece cuando de verdad se le ha sacado distancia.
  private wanted(sim: Sim) {
    const near = 1.9, meters = near + Math.min(1, sim.lead / 1.7) * Math.max(0.5, this.room - 0.9 - near) + Math.max(0, sim.lead - 1.7) * 2.6
    return meters / sim.level.cruise
  }

  update(sim: Sim, dt: number, ahead: number) {
    this.clock += dt
    this.delay = damp(this.delay, this.wanted(sim), 3.2, dt)
    for (const m of this.members) {
      m.talk = Math.max(0, m.talk - dt)
      if (m.free) continue
      const s = this.sample(sim, sim.clock + ahead - this.delay - m.lag)
      m.x = s.x
      m.y = s.y
      m.mode = s.mode
      m.figure.root.position.z = m.lane
      m.runner.update(s, dt)
      const floor = sim.support(s.x, s.y + 0.4)
      m.figure.shade.uniforms.uFloor.value = floor ? floor.y : -999
    }
  }

  private sample(sim: Sim, t: number): Motion {
    const { track } = sim, first = track[0]
    if (!first || t <= first.t) {
      const x = (first?.x ?? sim.x) - sim.level.cruise * ((first?.t ?? sim.clock) - t)
      return { mode: 'run', time: 0, span: 0, height: 0, tilt: 0, x, y: first?.y ?? sim.y, vx: sim.level.cruise, vy: 0, trick: null }
    }
    const f = Math.min(track.length - 1, (t - first.t) * 60), i = Math.floor(f), a: Sample = track[i], b: Sample = track[Math.min(track.length - 1, i + 1)], u = f - i
    const mode = CLEAN[a.mode] ?? a.mode
    return {
      mode, time: a.time + u / 60, span: a.span, height: a.height, tilt: Math.abs(b.tilt - a.tilt) > 3 ? a.tilt : a.tilt + (b.tilt - a.tilt) * u,
      x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, vx: mode === 'run' ? Math.max(a.v, 4) : a.v, vy: a.vy, trick: null, stunt: a.stunt,
    }
  }

  dispose() {
    for (const m of this.members) m.figure.dispose()
  }
}
