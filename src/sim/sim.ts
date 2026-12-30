import type { Bug, Level, Roof, Solid, Zip } from './level'
import { locate, type Stunt } from './stunts'

export type Action = 'up' | 'down' | 'left' | 'right'
export type TrickId = 'front' | 'back' | 'spin'
export type Mode =
  | 'run' | 'air' | 'slide' | 'roll' | 'vault' | 'hop' | 'climb' | 'slam' | 'ledge'
  | 'hard' | 'trip' | 'knock' | 'flop' | 'zip' | 'swing' | 'stunt' | 'fall' | 'caught' | 'finish'

export type SimEvent =
  | { type: 'jump' | 'land' | 'roll' | 'slide' | 'vault' | 'hop' | 'climb' | 'ledge' | 'slam' | 'hard' | 'trip' | 'knock' | 'flop' | 'bounce' | 'zip' | 'swing' | 'release' | 'caught' | 'fell' | 'finish'; x: number; y: number; force?: number }
  | { type: 'trick'; id: TrickId; x: number; y: number }
  | { type: 'trickDone'; id: TrickId; freshness: number; x: number; y: number }
  | { type: 'coffee'; index: number; x: number; y: number }
  | { type: 'commit'; index: number; x: number; y: number }
  | { type: 'squash'; index: number; x: number; y: number }
  | { type: 'thrown'; solid: Solid; x: number; y: number }
  | { type: 'change'; roof: Roof; x: number; y: number }
  | { type: 'offer' | 'match' | 'miss' | 'armed' | 'stunt' | 'stuntDone'; stunt: Stunt; step: number; x: number; y: number }

export interface Sample {
  t: number
  x: number
  y: number
  v: number
  vy: number
  mode: Mode
  time: number
  span: number
  height: number
  tilt: number
  stunt: Stunt | null
}

export const STEP = 1 / 120
export const GRAVITY = 27
export const JUMP = 9.4
export const HARD_IMPACT = 13.2
export const MAX_LEAD = 2.7
export const TRICKS: Record<TrickId, { span: number; key: Action }> = {
  front: { span: 0.5, key: 'right' },
  back: { span: 0.54, key: 'left' },
  spin: { span: 0.46, key: 'up' },
}

const BUFFER = 0.17
const COYOTE = 0.09
const CLUMSY: Mode[] = ['hard', 'trip', 'knock', 'flop']
const HANG = 2.15

const LOSS = { trip: 0.7, knock: 0.75, slam: 0.6, hard: 0.55, flop: 0.8, ledge: 0.25 }

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))
const smooth = (t: number) => t * t * (3 - 2 * t)

export class Sim {
  x: number
  y: number
  vx: number
  vy = 0
  mode: Mode = 'run'
  time = 0
  span = 0
  height = 0
  tilt = 0
  clock = 0
  lead: number
  flow = 0
  fails = 0
  style = 0
  coffees = new Set<number>()
  squashed = new Set<number>()
  commit = -1
  trick: { id: TrickId; time: number; span: number; done: boolean } | null = null
  offer: Stunt | null = null
  combo = 0
  stunt: Stunt | null = null
  stunts = 0
  events: SimEvent[] = []
  readonly track: Sample[]

  private buffered: { action: Action; at: number } | null = null
  private rollAt = -9
  private leftGround = -9
  private path: { x0: number; y0: number; x1: number; y1: number; top: number } | null = null
  private wire: Zip | null = null
  private bar = { x: 0, y: 0 }
  private usedBar = -1
  private recent: TrickId[] = []
  private fired = new Set<unknown>()
  private bugStart = new Map<number, number>()
  private ticks = 0

  // `history` es el recorrido previo al punto de guardado: los perseguidores llegan por ahí.
  constructor(readonly level: Level, from = -1, history: Sample[] = []) {
    const now = history.at(-1)?.t ?? 0
    this.track = history.map((s) => ({ ...s, t: s.t - now }))
    this.commit = from
    this.x = from >= 0 ? level.commits[from] : level.start
    this.y = this.roofAt(this.x)!.y
    this.vx = level.cruise
    this.lead = level.startLead
    for (const solid of [...level.blocks, ...level.beams]) if (solid.thrown && solid.thrown.at < this.x) this.fired.add(solid)
    for (const roof of level.roofs) if (roof.change && roof.change.at < this.x) this.fired.add(roof)
    level.coffees.forEach((c, i) => c.x < this.x && this.coffees.add(-1 - i))
  }

  get cruise() {
    return this.level.cruise * (1 + this.flow * 0.05)
  }

  get grounded() {
    return this.mode === 'run' || this.mode === 'slide' || this.mode === 'roll' || CLUMSY.includes(this.mode)
  }

  get over() {
    return this.mode === 'fall' || this.mode === 'caught' || this.mode === 'finish'
  }

  get coffeeCount() {
    let n = 0
    for (const i of this.coffees) if (i >= 0) n++
    return n
  }

  roofAt(x: number): Roof | undefined {
    return this.level.roofs.find((r) => x >= r.x0 && x < r.x1)
  }

  nextRoof(x: number): Roof | undefined {
    return this.level.roofs.find((r) => r.x0 > x)
  }

  // Suelo bajo los pies: la azotea o la parte de arriba de una caja o viga que quede debajo.
  support(x: number, y: number): { y: number; kind: Roof['kind'] | 'solid' } | null {
    const roof = this.roofAt(x)
    let best: { y: number; kind: Roof['kind'] | 'solid' } | null = roof ? { y: roof.y, kind: roof.kind } : null
    for (const s of this.level.blocks) if (x >= s.x0 && x <= s.x1 && y >= s.y1 - 0.45 && (!best || s.y1 > best.y)) best = { y: s.y1, kind: 'solid' }
    for (const s of this.level.beams) if (x >= s.x0 && x <= s.x1 && y >= s.y1 - 0.45 && (!best || s.y1 > best.y)) best = { y: s.y1, kind: 'solid' }
    return best
  }

  press(action: Action) {
    if (this.match(action)) return
    this.buffered = { action, at: this.clock }
  }

  get armed() {
    return !!this.offer && this.combo >= this.offer.keys.length
  }

  // Una tecla equivocada solo reinicia la cuenta y sigue haciendo lo de siempre.
  private match(action: Action) {
    const { offer } = this
    if (!offer || !this.grounded) return false
    if (this.armed) return true
    if (action === offer.keys[this.combo]) {
      this.combo++
      this.signal(this.armed ? 'armed' : 'match', offer)
      return true
    }
    if (this.combo > 0) this.signal('miss', offer)
    this.combo = action === offer.keys[0] ? 1 : 0
    return this.combo > 0
  }

  private signal(type: 'offer' | 'match' | 'miss' | 'armed' | 'stunt' | 'stuntDone', stunt: Stunt) {
    this.events.push({ type, stunt, step: this.combo, x: this.x, y: this.y })
  }

  private watch() {
    const { offer, x } = this
    if (!offer) {
      const next = this.level.stunts.find((s) => x >= s.from && x < s.at)
      if (!next) return
      this.offer = next
      this.combo = 0
      return this.signal('offer', next)
    }
    if (x < offer.at) return
    const ready = this.armed && (this.mode === 'run' || this.mode === 'slide' || this.mode === 'roll')
    if (ready) {
      this.stunt = offer
      this.buffered = null
      this.enter('stunt', offer.span)
      this.signal('stunt', offer)
    } else this.signal('miss', offer)
    this.offer = null
    this.combo = 0
  }

  private perform() {
    const stunt = this.stunt!, { x, y, tilt } = locate(stunt, this.time)
    this.vx = Math.max(0, (x - this.x) / STEP)
    this.vy = (y - this.y) / STEP
    this.x = x
    this.y = y
    this.tilt = tilt
    if (this.time < this.span) return
    this.x = stunt.x1
    this.y = stunt.y1
    this.vx = this.cruise * 1.04
    this.vy = this.tilt = 0
    this.stunt = null
    this.stunts++
    this.style += 300
    this.reward(0.9, 0.6)
    this.enter('roll', 0.46)
    this.emit('roll', 12)
    this.signal('stuntDone', stunt)
  }

  bugAt(index: number) {
    const bug = this.level.bugs[index], since = this.bugStart.get(index)
    return since === undefined ? bug.x : Math.max(bug.min, bug.x - bug.speed * (this.clock - since))
  }

  // Dónde y cuándo termina el salto actual si nadie toca nada.
  flight(x = this.x, y = this.y, vy = this.vy, vx = this.vx) {
    let t = 0
    const dt = 1 / 60
    while (t < 3) {
      vy -= GRAVITY * dt
      const ny = y + vy * dt
      x += vx * dt
      t += dt
      const under = this.support(x, y)
      if (under && vy <= 0 && ny <= under.y) {
        if (y >= under.y - 0.35) return { t, x, y: under.y, impact: -vy, kind: under.kind as string }
        return { t, x, y: under.y, impact: -vy, kind: 'wall' }
      }
      y = ny
      if (y < -60) break
    }
    return { t, x, y, impact: -vy, kind: 'void' }
  }

  step() {
    if (this.over) return
    this.clock += STEP
    this.time += STEP
    this.triggers()
    this.watch()
    this.move()
    this.collect()
    this.chase()
    if (this.ticks++ % 2 === 0) {
      this.track.push({ t: this.clock, x: this.x, y: this.y, v: this.vx, vy: this.vy, mode: this.mode, time: this.time, span: this.span, height: this.height, tilt: this.tilt, stunt: this.stunt })
    }
  }

  advance(seconds: number) {
    const steps = Math.round(seconds / STEP)
    for (let i = 0; i < steps; i++) this.step()
  }

  drain() {
    const events = this.events
    this.events = []
    return events
  }

  private emit(type: Extract<SimEvent, { force?: number }>['type'], force?: number) {
    this.events.push({ type, x: this.x, y: this.y, force })
  }

  private enter(mode: Mode, span = 0, height = 0) {
    this.mode = mode
    this.time = 0
    this.span = span
    this.height = height
  }

  private take(...actions: Action[]) {
    const b = this.buffered
    if (!b || this.clock - b.at > BUFFER || !actions.includes(b.action)) return null
    this.buffered = null
    return b.action
  }

  private fail(kind: keyof typeof LOSS) {
    this.lead -= LOSS[kind] * this.level.penalty
    this.flow *= kind === 'ledge' ? 0.6 : 0
    if (kind !== 'ledge') this.fails++
    this.trick = null
    this.emit(kind)
  }

  private reward(seconds: number, flow = 0.12) {
    this.lead = Math.min(MAX_LEAD, this.lead + seconds)
    this.flow = Math.min(1, this.flow + flow)
  }

  private triggers() {
    for (const s of this.level.blocks) this.fire(s)
    for (const s of this.level.beams) this.fire(s)
    for (const roof of this.level.roofs) {
      if (roof.change && this.x >= roof.change.at && !this.fired.has(roof)) {
        this.fired.add(roof)
        this.events.push({ type: 'change', roof, x: roof.x0, y: roof.y })
      }
    }
    this.level.bugs.forEach((bug: Bug, i) => {
      if (this.x >= bug.at && !this.bugStart.has(i)) this.bugStart.set(i, this.clock)
    })
  }

  private fire(solid: Solid) {
    if (!solid.thrown || this.x < solid.thrown.at || this.fired.has(solid)) return
    this.fired.add(solid)
    this.events.push({ type: 'thrown', solid, x: solid.x0, y: solid.y0 })
  }

  private move() {
    switch (this.mode) {
      case 'run': return this.run()
      case 'slide': return this.slide()
      case 'roll': return this.roll()
      case 'air': return this.air()
      case 'hard': case 'knock': case 'flop': return this.clumsy()
      case 'trip': case 'vault': case 'hop': case 'ledge': case 'climb': return this.follow()
      case 'slam': return this.slam()
      case 'zip': return this.ride()
      case 'swing': return this.swing()
      case 'stunt': return this.perform()
    }
  }

  private hazard() {
    const x = this.x
    let nearest: { d: number; kind: 'block' | 'beam' | 'gap' | 'wall'; solid?: Solid; roof?: Roof } | null = null
    const consider = (d: number, rest: Omit<NonNullable<typeof nearest>, 'd'>) => {
      if (d >= 0 && (!nearest || d < nearest.d)) nearest = { d, ...rest }
    }
    const level = this.y
    for (const s of this.level.blocks) if (Math.abs(s.y0 - level) < 0.3) consider(s.x0 - x, { kind: 'block', solid: s })
    for (const s of this.level.beams) if (s.x1 > x && s.y0 > level && s.y0 < level + 1.8) consider(Math.max(0, s.x0 - x), { kind: 'beam', solid: s })
    const here = this.roofAt(x), next = here && this.nextRoof(here.x0)
    if (here && next) {
      if (next.x0 > here.x1 + 0.01) consider(here.x1 - x, { kind: 'gap', roof: next })
      else if (next.y > here.y + 0.3) consider(next.x0 - x, { kind: 'wall', roof: next })
      else if (next.y < here.y - 0.5) consider(here.x1 - x, { kind: 'gap', roof: next })
    }
    return nearest as { d: number; kind: 'block' | 'beam' | 'gap' | 'wall'; solid?: Solid; roof?: Roof } | null
  }

  ahead() {
    return this.hazard()
  }

  private accelerate(target: number, rate: number) {
    this.vx = this.vx < target ? Math.min(target, this.vx + rate * STEP) : Math.max(target, this.vx - rate * STEP)
  }

  private run() {
    this.accelerate(this.cruise, 9)
    if (this.take('up')) return this.jump()
    if (this.take('down')) {
      this.enter('slide', 0.62)
      this.emit('slide')
      return
    }
    this.travel()
  }

  private slide() {
    this.accelerate(this.cruise * 0.94, 3)
    const covered = this.covered()
    if (!covered && this.take('up')) return this.jump()
    if (this.time > this.span && !covered) this.enter('run')
    this.travel()
  }

  private roll() {
    this.accelerate(this.cruise * 1.04, 6)
    if (this.time > this.span) {
      if (this.covered()) this.enter('slide', 0.1)
      else {
        this.enter('run')
        if (this.take('up')) return this.jump()
      }
    }
    this.travel()
  }

  private covered() {
    return this.level.beams.some((s) => this.x > s.x0 - 0.5 && this.x < s.x1 + 0.35 && s.y0 < this.y + 1.7 && s.y1 > this.y + 0.5)
  }

  private clumsy() {
    const target = this.mode === 'knock' ? 4.6 : 4.4
    this.accelerate(target, 26)
    if (this.time > this.span && !(this.mode === 'knock' && this.covered())) {
      this.enter('run')
      return
    }
    const roof = this.roofAt(this.x)
    const next = this.x + this.vx * STEP
    const wall = this.hazard()
    if (roof && next > roof.x1 - 0.5 && this.y <= roof.y + 0.1) this.x = Math.max(this.x, roof.x1 - 0.5)
    else if (wall && wall.kind !== 'beam' && wall.d < 0.5) return
    else this.x = next
  }

  private jump() {
    const ahead = this.hazard()
    const reach = this.vx * 0.33
    this.vx = Math.max(this.vx, this.level.cruise * 0.94)
    if (ahead?.kind === 'block' && ahead.d < reach && ahead.solid!.y1 - this.y <= 1.35) return this.vault(ahead.solid!)
    if (ahead?.kind === 'wall' && ahead.d < reach && ahead.roof!.y - this.y <= 1.35) return this.hop(ahead.roof!)
    this.vy = JUMP
    this.y += 0.001
    this.leftGround = -9
    this.enter('air')
    this.emit('jump')
  }

  private vault(solid: Solid) {
    const roof = this.roofAt(solid.x1 + 0.9)
    const y1 = roof && Math.abs(roof.y - this.y) < 0.5 ? roof.y : this.y
    this.go('vault', solid.x1 + 0.9, y1, solid.y1 + 0.12, this.vx)
    this.reward(0.06)
    this.emit('vault')
  }

  private hop(roof: Roof) {
    this.go('hop', roof.x0 + 0.8, roof.y, roof.y + 0.15, this.vx)
    this.reward(0.05)
    this.emit('hop')
  }

  private go(mode: Mode, x1: number, y1: number, top: number, speed: number, least = 0.3) {
    const span = Math.max(least, (x1 - this.x) / speed)
    this.path = { x0: this.x, y0: this.y, x1, y1, top }
    this.enter(mode, span, top - this.y)
  }

  private follow() {
    const { x0, y0, x1, y1, top } = this.path!
    const u = clamp(this.time / this.span, 0, 1)
    if (this.mode === 'climb' || this.mode === 'ledge') {
      const rise = this.mode === 'climb' ? 0.7 : 0.62
      const lift = u < rise ? smooth(u / rise) : 1
      const over = u < rise ? 0 : smooth((u - rise) / (1 - rise))
      const shelf = Math.max(y0, top - 0.95)
      this.x = x0 + (x1 - x0) * over
      this.y = y0 + (shelf - y0) * lift + (y1 - shelf) * over
    } else {
      this.x = x0 + (x1 - x0) * u
      const base = y0 + (y1 - y0) * smooth(u)
      const hump = Math.max(0, top - Math.max(y0, y1)) + Math.abs(y1 - y0) * 0.5
      const rise = this.mode === 'trip' ? Math.min(1, u / 0.62) : u
      this.y = Math.max(base, base + Math.sin(Math.PI * rise) * hump)
    }
    if (u < 1) return
    this.y = y1
    const clean = this.mode !== 'trip' && this.mode !== 'ledge'
    if (clean) this.vx = Math.max(this.vx, this.level.cruise * 0.94)
    else this.vx = this.level.cruise * 0.62
    this.enter('run')
  }

  private travel() {
    const roof = this.roofAt(this.x)!
    const nx = this.x + this.vx * STEP
    const low = this.mode === 'slide' || this.mode === 'roll'

    for (const s of this.level.blocks) {
      if (nx + 0.25 < s.x0 || this.x > s.x1 || this.y > s.y1 - 0.3 || this.y < s.y0 - 0.3) continue
      return this.stumbleOver(s)
    }
    for (const s of this.level.beams) {
      if (nx + 0.2 < s.x0 || this.x > s.x1 || this.y > s.y1 - 0.3 || this.y + 1.6 < s.y0) continue
      if (!low) {
        this.enter('knock', 0.8)
        this.fail('knock')
        return
      }
    }

    const top = this.support(nx, this.y)
    if (!top || top.y < this.y - 0.5) {
      this.x = nx
      this.vy = 0
      this.leftGround = this.clock
      this.enter('air')
      return
    }
    if (top.y > this.y + 0.45 || (roof && this.nextRoof(roof.x0)?.x0! <= nx + 0.32 && this.nextRoof(roof.x0)!.y > this.y + 0.45)) {
      const wall = this.nextRoof(roof.x0)!
      if (this.nearGap(roof, wall)) {
        this.x = nx
        return
      }
      if (wall.y - this.y <= 1.35) return this.tripUp(wall)
      this.enter('slam', 0.42, wall.y - this.y)
      this.vx = 0
      this.fail('slam')
      return
    }
    this.x = nx
    this.y = top.y
  }

  private nearGap(here: Roof, next: Roof) {
    return next.x0 > here.x1 + 0.01
  }

  private stumbleOver(s: Solid) {
    const roof = this.roofAt(this.x)!
    let end = s.x1 + 2.2
    const next = [...this.level.blocks, ...this.level.beams].filter((o) => o !== s && o.x0 > s.x1).map((o) => o.x0)
    for (const x of [...next, roof.x1]) end = Math.min(end, Math.max(s.x1 + 0.4, x - 1.4))
    this.go('trip', end, roof.y, s.y1 + 0.1, 5.2, 0.8)
    this.fail('trip')
  }

  private tripUp(wall: Roof) {
    this.go('trip', wall.x0 + 1.6, wall.y, wall.y + 0.2, 4.4, 0.8)
    this.fail('trip')
  }

  private slam() {
    if (this.time < this.span) return
    const wall = this.nextRoof(this.x)!
    this.climb(wall, 1.3)
  }

  private climb(wall: Roof, slowness = 1) {
    this.x = Math.max(this.x, wall.x0 - 0.34)
    const rise = wall.y - this.y
    this.path = { x0: this.x, y0: this.y, x1: wall.x0 + 0.55, y1: wall.y, top: wall.y }
    this.trick = null
    this.enter('climb', (0.34 + Math.max(0, rise - 0.8) * 0.11) * slowness, rise)
    if (slowness === 1) {
      this.reward(0.07)
      this.emit('climb')
    }
  }

  private air() {
    const falling = this.clock - this.leftGround < COYOTE
    if (falling && this.take('up')) {
      this.y = Math.max(this.y, this.roofAt(this.x - this.vx * COYOTE * 1.2)?.y ?? this.y)
      this.leftGround = -9
      return this.jump()
    }
    this.controlFlight()
    this.accelerate(this.cruise, 2)
    this.vy -= GRAVITY * STEP
    const nx = this.x + this.vx * STEP, ny = this.y + this.vy * STEP

    if (this.catchLine(nx, ny)) return

    for (const s of this.level.beams) {
      if (nx + 0.2 < s.x0 || this.x > s.x1 || ny > s.y1 - 0.4 || ny + 1.45 < s.y0) continue
      if (this.y <= s.y0 - 0.95) continue
      this.x = nx
      this.y = Math.max(this.roofAt(nx)?.y ?? ny, Math.min(ny, s.y0 - 1.45))
      this.vy = Math.min(this.vy, 0)
      if (this.x > s.x0 - 0.4) {
        const floor = this.roofAt(nx)
        if (floor) this.y = floor.y
        this.enter('knock', 0.8)
        this.fail('knock')
      }
      return
    }
    for (const s of this.level.blocks) {
      if (nx + 0.2 < s.x0 || this.x > s.x1 || ny > s.y1 - 0.45 || ny < s.y0 - 0.3) continue
      this.y = this.roofAt(nx)?.y ?? ny
      this.x = nx
      return this.stumbleOver(s)
    }

    const wall = this.nextRoof(this.x)
    if (wall && nx + 0.32 >= wall.x0 && ny < wall.y - 0.35) {
      const here = this.roofAt(this.x)
      const rise = wall.y - ny
      this.y = ny
      const joined = here && !this.nearGap(here, wall)
      if (joined && rise > 1.1) {
        this.y = Math.max(ny, here.y)
        return this.climb(wall)
      }
      if (rise <= 1.1) return this.hop(wall)
      if (rise <= HANG) {
        this.x = wall.x0 - 0.34
        this.path = { x0: this.x, y0: this.y, x1: wall.x0 + 0.55, y1: wall.y, top: wall.y }
        this.enter('ledge', 0.72, rise)
        this.fail('ledge')
        return
      }
      this.x = Math.min(nx, wall.x0 - 0.34)
      this.y = ny
      this.enter('fall')
      this.emit('fell')
      return
    }

    const under = this.support(nx, this.y)
    if (under && this.vy <= 0 && ny <= under.y) {
      this.x = nx
      this.y = under.y
      return this.touchDown(-this.vy, under.kind)
    }
    this.x = nx
    this.y = ny
    const lowest = Math.min(this.roofAt(this.x)?.y ?? Infinity, this.nextRoof(this.x)?.y ?? Infinity)
    if (this.y < lowest - 5.5) {
      this.enter('fall')
      this.emit('fell')
    }
  }

  private controlFlight() {
    if (this.trick) {
      this.trick.time += STEP
      if (!this.trick.done && this.trick.time >= this.trick.span) this.trick.done = true
    }
    if (this.take('down')) this.rollAt = this.clock
    const idle = !this.trick || this.trick.done
    if (!idle || !this.buffered || this.clock - this.buffered.at > BUFFER) return
    const { action } = this.buffered
    const id = (Object.keys(TRICKS) as TrickId[]).find((k) => TRICKS[k].key === action)
    if (!id) return
    const left = this.flight()
    if (left.kind === 'wall' || left.t < (action === 'up' ? 0.36 : 0.3)) return
    this.buffered = null
    this.settleTrick()
    this.trick = { id, time: 0, span: TRICKS[id].span, done: false }
    this.events.push({ type: 'trick', id, x: this.x, y: this.y })
  }

  private settleTrick() {
    const trick = this.trick
    if (!trick) return true
    this.trick = null
    if (!trick.done && trick.time / trick.span < 0.8) return false
    const repeats = this.recent.filter((r) => r === trick.id).length
    const freshness = [1, 0.55, 0.25, 0.1][Math.min(3, repeats)]
    this.recent.push(trick.id)
    if (this.recent.length > 3) this.recent.shift()
    this.reward(0.38 * freshness, 0.3)
    this.style += Math.round(100 * freshness)
    this.events.push({ type: 'trickDone', id: trick.id, freshness, x: this.x, y: this.y })
    return true
  }

  private touchDown(impact: number, kind: string) {
    const clean = this.settleTrick()
    if (!clean) {
      this.enter('flop', 0.8)
      this.vx = 5.5
      return this.fail('flop')
    }
    if (kind === 'awning') {
      this.vy = 13.4
      this.y += 0.01
      this.enter('air')
      this.emit('bounce')
      return
    }
    const rolls = this.clock - this.rollAt < 0.55
    if (rolls) {
      this.rollAt = -9
      this.enter('roll', 0.46)
      if (impact > HARD_IMPACT) this.reward(0.14)
      this.emit('roll', impact)
      return
    }
    if (impact > HARD_IMPACT) {
      this.enter('hard', 0.62)
      return this.fail('hard')
    }
    this.enter('run')
    this.emit('land', impact)
  }

  private catchLine(nx: number, ny: number) {
    const hands = ny + HANG
    for (const wire of this.level.zips) {
      if (nx < wire.x0 || nx > wire.x0 + 3 || this.wire === wire) continue
      const at = wire.y0 + ((nx - wire.x0) / (wire.x1 - wire.x0)) * (wire.y1 - wire.y0)
      if (hands < at - 0.55 || hands > at + 1.1) continue
      this.wire = wire
      this.trick = null
      this.enter('zip')
      this.emit('zip')
      return true
    }
    const bars = this.level.bars
    for (let i = 0; i < bars.length; i++) {
      const bar = bars[i]
      if (i === this.usedBar || this.x > bar.x || nx < bar.x - 0.75) continue
      if (hands < bar.y - 0.9 || hands > bar.y + 1.3) continue
      this.usedBar = i
      this.bar = { ...bar }
      this.trick = null
      this.path = { x0: nx, y0: ny, x1: bar.x + 1.25, y1: bar.y - 1.55, top: 0 }
      this.enter('swing', 0.5)
      this.reward(0.08)
      this.emit('swing')
      return true
    }
    return false
  }

  private ride() {
    const wire = this.wire!
    this.accelerate(this.level.cruise * 1.35, 9)
    this.x += this.vx * STEP
    const at = wire.y0 + ((this.x - wire.x0) / (wire.x1 - wire.x0)) * (wire.y1 - wire.y0)
    this.y += (at - HANG - this.y) * Math.min(1, STEP * 16)
    if (this.x < wire.x1) return
    this.vx = this.cruise
    this.vy = 3.4
    this.enter('air')
    this.emit('release')
  }

  // Péndulo: las manos quedan en la barra y los pies describen el arco.
  private swing() {
    const u = clamp(this.time / this.span, 0, 1)
    const { x0, y0, x1, y1 } = this.path!
    const from = Math.atan2(x0 - this.bar.x, this.bar.y - y0), to = Math.atan2(x1 - this.bar.x, this.bar.y - y1)
    const angle = from + (to - from) * (0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, u * 0.94)))
    const r0 = Math.hypot(x0 - this.bar.x, y0 - this.bar.y), r1 = Math.hypot(x1 - this.bar.x, y1 - this.bar.y)
    const r = r0 + (r1 - r0) * smooth(u) + Math.sin(Math.PI * u) * 0.12
    this.tilt = angle
    this.x = this.bar.x + Math.sin(angle) * r
    this.y = this.bar.y - Math.cos(angle) * r
    if (u < 1) return
    this.vx = this.cruise
    this.vy = 8.6
    this.enter('air')
    this.emit('release')
  }

  private collect() {
    this.level.coffees.forEach((c, i) => {
      if (this.coffees.has(i) || this.coffees.has(-1 - i)) return
      if (Math.abs(c.x - this.x) > 0.75 || c.y < this.y - 0.5 || c.y > this.y + 2.3) return
      this.coffees.add(i)
      this.reward(0.12, 0.08)
      this.events.push({ type: 'coffee', index: i, x: c.x, y: c.y })
    })
    this.level.commits.forEach((x, i) => {
      if (i <= this.commit || this.x < x) return
      this.commit = i
      this.events.push({ type: 'commit', index: i, x, y: this.y })
    })
    this.level.bugs.forEach((bug, i) => {
      if (this.squashed.has(i) || !this.bugStart.has(i)) return
      const bx = this.bugAt(i)
      const height = this.y - bug.y
      if (Math.abs(bx - this.x) > 0.62 || height > 0.75 || height < -0.4) return
      const falling = this.mode === 'air' && this.vy < 0
      const low = this.mode === 'slide' || this.mode === 'roll'
      if (!falling && !low && this.mode !== 'run') return
      this.squashed.add(i)
      if (this.mode === 'run') return this.stumbleOver({ x0: bx - 0.3, x1: bx + 0.4, y0: bug.y, y1: bug.y + 0.5, skin: 'bug' })
      this.reward(0.2, 0.2)
      this.style += 50
      this.events.push({ type: 'squash', index: i, x: bx, y: bug.y })
      if (falling && this.settleTrick()) {
        this.vy = 7.4
        this.y = Math.max(this.y, bug.y + 0.4)
        this.enter('air')
      }
    })
    if (this.x >= this.level.end && this.grounded) {
      this.enter('finish')
      this.emit('finish')
    }
  }

  private chase() {
    if (this.over) return
    this.lead -= this.level.pressure * STEP
    if (this.lead > 0 || this.mode !== 'run') return
    this.lead = 0
    this.enter('caught')
    this.emit('caught')
  }
}
