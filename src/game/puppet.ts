import { ACTING } from '../anim/acting'
import { damp } from '../anim/animator'
import { add, set, type Partial as Part } from '../anim/pose'
import type { Runner } from '../anim/runner'
import type { Figure } from '../render/character/figure'
import type { Mode, TrickId } from '../sim/sim'

export type Act = keyof typeof ACTING

const PERIOD: Partial<Record<Act, number>> = {
  idle: 2.6, pant: 0.9, type: 0.36, talk: 1.5, cheer: 0.7, wave: 0.55, squeezed: 0.8, plunge: 0.7, phone: 2.2, mummy: 0.9, hang: 1.3, sit: 2.6, clap: 0.36, scold: 0.8,
}

export class Puppet {
  x = 0
  y = 0
  z = 0
  lane: number | null = null
  vx = 0
  vy = 0
  face = 0
  floor = 0
  talk = 0
  extra: Part = {}
  private mode: 'act' | 'run' | 'air' | 'free' = 'act'
  private name: Act = 'idle'
  private t = 0
  private rate = 1
  private blend = 0.25
  private count = 0
  private faced = 0
  private trick: { id: TrickId; time: number; span: number } | null = null
  private clock = Math.random() * 9
  onLand: (() => void) | null = null

  constructor(readonly figure: Figure, readonly runner: Runner) {}

  at(x: number, y: number, z = 0, face = 0) {
    Object.assign(this, { x, y, z, face, faced: face, floor: y, vx: 0, vy: 0, talk: 0, extra: {}, onLand: null, lane: null })
    this.figure.root.visible = true
    this.figure.root.rotation.set(0, 0, 0)
    this.figure.root.scale.set(1, 1, 1)
    this.runner.reset(Math.random())
    return this
  }

  act(name: Act, options: { blend?: number; rate?: number; from?: number; face?: number } = {}) {
    this.mode = 'act'
    this.name = name
    this.t = options.from ?? 0
    this.rate = options.rate ?? 1
    this.blend = options.blend ?? 0.3
    this.count++
    if (options.face !== undefined) this.face = options.face
    this.vx = 0
    return this
  }

  run(speed: number) {
    this.mode = 'run'
    this.vx = speed
    this.face = 0
    return this
  }

  leap(vx: number, vy: number, trick?: TrickId, span = 0.55) {
    this.mode = 'air'
    this.vx = vx
    this.vy = vy
    this.t = 0
    this.trick = trick ? { id: trick, time: 0, span } : null
    return this
  }

  // La posición la pone la escena; aquí solo se anima.
  free(name: Act, options: { blend?: number; rate?: number; face?: number } = {}) {
    this.act(name, options)
    this.mode = 'free'
    return this
  }

  say(seconds: number) {
    this.talk = seconds
  }

  update(dt: number) {
    const { figure, runner } = this
    this.clock += dt
    this.t += dt
    this.talk = Math.max(0, this.talk - dt)
    if (this.lane !== null) this.z = damp(this.z, this.lane, 7, dt)
    if (this.mode === 'run' || this.mode === 'air') this.x += this.vx * dt
    if (this.mode === 'air') {
      this.vy -= 27 * dt
      this.y += this.vy * dt
      if (this.trick) {
        this.trick.time += dt
        if (this.trick.time >= this.trick.span) this.trick = null
      }
      if (this.vy < 0 && this.y <= this.floor && this.onLand) {
        this.y = this.floor
        const land = this.onLand
        this.onLand = null
        land()
      }
    }
    figure.root.position.z = this.z
    if (this.mode === 'run' || this.mode === 'air') {
      this.faced = 0
      const mode: Mode = this.mode
      runner.update({ mode, time: this.t, span: 0, height: 0, tilt: 0, x: this.x, y: this.y, vx: this.vx, vy: this.vy, trick: this.trick }, dt)
    } else {
      const { actor } = runner, clip = ACTING[this.name], period = PERIOD[this.name]
      figure.root.position.set(this.x, this.y, this.z)
      clip.sample(period ? (this.t / period) * this.rate : this.t * this.rate, actor.target)
      this.faced = damp(this.faced, this.face, 9, dt)
      add(actor.target, { turn: this.faced, chest: Math.sin(this.clock * 2.4) * 1.2 })
      set(actor.target, this.extra)
      if (this.talk > 0) set(actor.target, { mouth: 0.5 + 0.5 * Math.sin(this.clock * 23) * Math.sin(this.clock * 9), brows: 1 })
      actor.drive(`${this.name}${this.count}`, dt, this.blend)
    }
    figure.shade.uniforms.uFloor.value = this.floor
  }
}
