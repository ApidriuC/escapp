import type { AudioEngine } from '../audio/engine'
import type { Stage } from '../render/stage'
import { trot } from '../render/world/popup'
import type { Sim, SimEvent } from '../sim/sim'
import { BAR, locate } from '../sim/stunts'
import type { Ui } from '../ui/ui'

const PALE = [0xfff6e8, 0xe8dfd2], WHITE = [0xffffff], INKY = [0x1b1614]
export const STUNT_NAMES = { muro: '¡Firewall!', asta: '¡Bucle infinito!', grua: '¡Push --force!', dron: '¡A la nube!' }
const SCALE = [1, 1.122, 1.26, 1.335, 1.498]
const TRICK_NAMES = { front: 'Mortal', back: 'Mortal atrás', spin: 'Giro' }

export class Feedback {
  onHold: (seconds: number) => void = () => {}
  quiet = false
  private steps = 0
  private crewSteps = [0, 0, 0]
  private trail = 0
  private tread = 0
  private sliding = false
  private riding = false
  bitten = -99

  constructor(private readonly stage: Stage, private readonly audio: AudioEngine, private readonly ui: Ui) {}

  private get accents() {
    return this.stage.theme.accents
  }

  private puff(x: number, y: number, count: number, size = 0.4, speed = 2, drift = 0) {
    this.stage.fx.burst({ frame: 'puff', x, y: y + 0.1, z: 0.3, count, size, speed, drift, fan: 2.6, life: 0.42, grow: 0.7, drag: 4, colors: PALE })
  }

  private hit(x: number, y: number, word: string, force: number) {
    const { fx, words, rig } = this.stage
    fx.burst({ frame: 'star', x, y, z: 0.6, count: 5, size: 0.42, speed: 5, fan: 6.3, life: 0.5, drag: 3, spin: 6, colors: [this.accents[2], 0xf0c23c] })
    fx.burst({ frame: 'line', x, y, z: 0.5, count: 9, size: 0.12, stretch: 7, speed: 9, fan: 6.3, life: 0.26, drag: 2, along: true, colors: WHITE })
    words.say(word, x + 0.5, y + 1.3)
    rig.jolt(force)
    if (!this.quiet) this.onHold(0.075)
  }

  slices(x: number, y: number, count: number, drift: number, speed = 8, angle = 0.9) {
    this.stage.fx.burst({ frame: 'slice', x, y, z: 1, count, spread: 0.5, size: 0.62, speed, angle, fan: 0.7, gravity: 13, drag: 0.1, spin: 9, life: 1.5, drift, colors: [0xffcb45, 0xffb52e] })
  }

  private bite(sim: Sim) {
    const { blocks, beams } = sim.level
    if (![...blocks, ...beams].some((s) => s.skin === 'pizza' && sim.x > s.x0 - 1.6 && sim.x < s.x1 + 1)) return false
    this.bitten = sim.clock
    this.slices(sim.x, sim.y + 1.2, 7, 2, 7, Math.PI / 2)
    this.stage.fx.burst({ frame: 'drop', x: sim.x + 0.4, y: sim.y + 1.3, z: 0.9, count: 16, size: 0.3, speed: 6, fan: 6.3, gravity: 14, life: 0.8, floor: sim.y + 0.05, colors: [0xffcf4a, 0xc8392f] })
    this.audio.play('squash')
    return true
  }

  private wreck(sim: Sim, hard: boolean) {
    const { debris } = this.stage.city, solid = [...sim.level.blocks, ...sim.level.beams].find((s) => sim.x > s.x0 - 1.8 && sim.x < s.x1 + 0.6)
    if (!solid) return
    this.stage.city.nudge(solid)
    const { skin, y1 } = solid, x = solid.x0 + 0.3, vx = sim.vx * (hard ? 0.7 : 0.5), wide = 0.5, y = Math.min(y1, sim.y + 1.6)
    if (['escritorio', 'mesa', 'copiadora', 'proyector', 'archivador'].includes(skin)) {
      debris.burst('sheet', hard ? 13 : 6, x + 0.3, y, { wide, vx, vy: 4.4 })
      if (skin !== 'copiadora') debris.burst('cup', 1, x + 0.4, y, { vx, vy: 3 })
    }
    if (!hard) return
    if (skin === 'caja' || skin === 'valla') debris.burst('splinter', 12, x, y - 0.4, { wide, vx, vy: 4 })
    if (skin === 'maceta') {
      debris.burst('clay', 9, x, y - 0.4, { wide, vx, vy: 3 })
      debris.burst('leaf', 12, x, y, { wide, vx, vy: 4 })
    }
    if (skin === 'aire' || skin === 'servidor' || skin === 'ducto' || skin === 'cables') debris.burst('can', 4, x, y - 0.3, { wide, vx, vy: 4 })
    if (skin === 'globo') {
      const { low, high } = this.stage.theme.bubble
      this.stage.fx.burst({ frame: 'shard', x, y: y - 0.3, z: 0.7, count: 14, spread: 1, size: 0.3, speed: 6, fan: 2.8, gravity: 15, spin: 8, life: 0.8, drift: vx * 0.6, colors: [...(solid.y0 > sim.y + 0.5 ? high : low), 0xfff4dc] })
    }
    if (skin === 'pizza') debris.burst('carton', 4, x, y - 0.3, { wide, vx, vy: 4 })
    if (skin === 'lampara' || skin === 'neon') debris.burst('shard', 14, x, y, { wide, vx, vy: 2 })
  }

  on(e: SimEvent, sim: Sim) {
    const { fx, words, rig, city, crew, hero } = this.stage, { audio } = this
    const surface = this.surface(sim)
    if (e.type === 'trip' || e.type === 'knock' || e.type === 'vault' || e.type === 'hop') this.wreck(sim, e.type === 'trip' || e.type === 'knock')
    switch (e.type) {
      case 'jump':
        this.puff(e.x, e.y, 4, 0.36, 2, -1.5)
        audio.play('jump')
        break
      case 'land': {
        const force = Math.min(1, (e.force ?? 6) / 13)
        hero.runner.land(e.force ?? 6)
        this.puff(e.x, e.y, 3 + Math.round(force * 5), 0.36 + force * 0.2, 2 + force * 2.4)
        rig.jolt(force * 0.16)
        audio.play(`land-${surface}`, { gain: 0.45 + force * 0.6 })
        break
      }
      case 'roll':
        this.puff(e.x, e.y, 8, 0.46, 3.4)
        fx.burst({ frame: 'line', x: e.x, y: e.y + 0.7, z: 0.6, count: 5, size: 0.08, stretch: 10, speed: 3, angle: Math.PI, fan: 0.5, life: 0.3, along: true, colors: WHITE })
        rig.jolt(0.14)
        audio.play('roll')
        break
      case 'slide':
        this.puff(e.x, e.y, 4, 0.38, 2.4, -1)
        audio.play('slide')
        break
      case 'vault': case 'hop':
        fx.burst({ frame: 'spark', x: e.x + 0.8, y: e.y + 1, z: 0.6, count: 3, size: 0.3, speed: 2, life: 0.3, colors: [0xffffff, this.accents[2]] })
        audio.play('vault')
        break
      case 'climb':
        this.puff(e.x + 0.3, e.y + 0.8, 4, 0.36, 2)
        audio.play('climb')
        break
      case 'ledge':
        this.puff(e.x + 0.3, e.y + 1.8, 5, 0.4, 2.2)
        words.say('uf', e.x + 0.4, e.y + 2.9, 1)
        rig.jolt(0.3)
        audio.play('ledge')
        break
      case 'trip': this.hit(e.x + 0.4, e.y + 0.6, this.bite(sim) ? 'nam' : 'tras', 0.55); audio.play('trip'); break
      case 'knock': this.hit(e.x + 0.4, e.y + 1.5, this.bite(sim) ? 'nam' : 'clonc', 0.7); audio.play('knock'); break
      case 'slam': this.hit(e.x + 0.4, e.y + 1.3, 'paf', 0.8); audio.play('slam'); break
      case 'hard': this.hit(e.x, e.y + 0.2, 'auch', 0.5); this.puff(e.x, e.y, 10, 0.55, 4); audio.play('hard'); break
      case 'flop': this.hit(e.x, e.y + 0.3, 'pum', 0.7); this.puff(e.x, e.y, 12, 0.6, 4); audio.play('flop'); break
      case 'bounce':
        city.spring(e.x)
        words.say('boing', e.x, e.y + 1.6, 1.2)
        rig.jolt(0.2)
        audio.play('bounce')
        break
      case 'zip':
        words.say('wiii', e.x + 1, e.y + 3, 1.3, 1, 8)
        audio.play('grab')
        break
      case 'swing':
        fx.burst({ frame: 'spark', x: e.x + 0.4, y: e.y + 2.1, z: 0.5, count: 4, size: 0.3, speed: 2.5, life: 0.3, colors: WHITE })
        audio.play('grab')
        audio.play('swing')
        break
      case 'release': audio.play('jump', { gain: 0.7, pitch: 1.2 }); break
      case 'trick':
        fx.burst({ frame: 'line', x: e.x, y: e.y + 1, z: 0.4, count: 8, size: 0.09, stretch: 8, speed: 5, fan: 6.3, life: 0.32, along: true, drift: 5, colors: [0xffffff, this.accents[1]] })
        audio.play('trick')
        break
      case 'trickDone': {
        const fresh = e.freshness > 0.9
        words.say(e.id, e.x + 0.3, e.y + 2.4, fresh ? 1.35 : 0.95)
        fx.burst({ frame: 'spark', x: e.x, y: e.y + 1, z: 0.6, count: fresh ? 10 : 4, size: 0.34, speed: 4.5, fan: 6.3, life: 0.5, drag: 2, drift: 4, colors: this.accents })
        rig.kick(fresh ? 0.7 : 0.3)
        audio.play('trickDone', { gain: 0.5 + e.freshness * 0.5, pitch: 0.8 + e.freshness * 0.2 })
        if (!this.quiet) this.ui.score(`${fresh ? '' : 'Otra vez… '}${TRICK_NAMES[e.id]} +${Math.round(100 * e.freshness)}`)
        break
      }
      case 'offer':
        if (!this.quiet) this.ui.combo(e.stunt.keys)
        break
      case 'match': case 'armed':
        audio.play('combo', { pitch: SCALE[Math.min(e.step - 1, 4)] })
        fx.burst({ frame: 'spark', x: e.x, y: e.y + 1.1, z: 0.6, count: 3 + e.step * 2, size: 0.3, speed: 4, fan: 6.3, life: 0.4, drift: sim.vx * 0.8, colors: [0xf0c23c, 0xffffff] })
        if (!this.quiet) this.ui.comboStep(e.step, e.type === 'armed' ? 'ready' : 'ok')
        if (e.type === 'armed') audio.play('armed')
        break
      case 'miss':
        if (sim.offer !== e.stunt) {
          this.ui.combo(null)
          break
        }
        audio.play('comboMiss')
        if (!this.quiet) this.ui.comboStep(sim.combo, 'no')
        break
      case 'stunt':
        this.puff(e.x, e.y, 9, 0.5, 4, -2)
        fx.burst({ frame: 'line', x: e.x + 0.5, y: e.y + 1, z: 0.6, count: 12, spread: 1, size: 0.1, stretch: 12, speed: 6, angle: Math.PI, fan: 0.4, life: 0.4, along: true, drift: 4, colors: [0xffffff, 0xf0c23c] })
        if (e.stunt.id === 'asta') words.say('asta', e.x + 9, e.y + 5.4, 1.35, 1.2, 2)
        else words.say(e.stunt.id, e.x + 5.5, e.y + 5.3, 1.6, 1.3, 7)
        rig.kick(1)
        audio.play('stunt')
        this.ui.combo(null)
        break
      case 'stuntDone':
        fx.burst({ frame: 'star', x: e.x, y: e.y + 1, z: 0.6, count: 9, size: 0.42, speed: 6, fan: 6.3, life: 0.7, drag: 2, spin: 5, drift: 5, colors: [0xf0c23c, ...this.accents] })
        rig.jolt(0.35)
        audio.play('stuntDone')
        if (!this.quiet) this.ui.score(`${STUNT_NAMES[e.stunt.id]} +300`)
        break
      case 'coffee':
        city.coffees[e.index].visible = false
        fx.burst({ frame: 'drop', x: e.x, y: e.y, z: 0.4, count: 7, size: 0.2, speed: 4, gravity: 12, life: 0.5, drift: 4, colors: [0x7a4326, 0xffc45e] })
        fx.burst({ frame: 'spark', x: e.x, y: e.y, z: 0.5, count: 6, size: 0.32, speed: 3, fan: 6.3, life: 0.4, drift: 4, colors: [0xf0c23c, 0xffffff] })
        audio.play('coffee', { pitch: 1 + (sim.coffeeCount % 8) * 0.06 })
        break
      case 'commit':
        city.commits[e.index].t = 0
        words.say('commit', e.x + 1.2, e.y + 3.3, 1.2, 1.1, 3)
        fx.burst({ frame: 'check', x: e.x, y: e.y + 2, z: 0.4, count: 5, size: 0.5, speed: 4, gravity: 4, life: 0.8, drift: 4, colors: [0x4caf78] })
        audio.play('commit')
        break
      case 'squash':
        city.bugs[e.index].visible = false
        fx.burst({ frame: 'pixel', x: e.x, y: e.y + 0.6, z: 0.4, count: 26, spread: 0.7, size: 0.2, speed: 7, fan: 5, gravity: 15, spin: 5, life: 0.85, drift: 3, floor: e.y + 0.08, colors: [0xece4d4, 0xb9422f, 0x35597a, 0xffffff] })
        fx.burst({ frame: 'llaves', x: e.x, y: e.y + 0.8, z: 0.6, count: 4, spread: 0.6, size: 0.5, speed: 5, gravity: 8, spin: 4, life: 1, drift: 3, colors: [0xf0c23c, 0x94c79a] })
        fx.burst({ frame: 'punto', x: e.x, y: e.y + 0.8, z: 0.6, count: 5, spread: 0.6, size: 0.42, speed: 6, gravity: 9, spin: 5, life: 1, drift: 3, colors: [0xffffff, 0xe58f86] })
        words.say('cerrado', e.x + 0.4, e.y + 1.9, 1.3)
        rig.jolt(0.25)
        audio.play('cerrar')
        break
      case 'thrown': {
        const who = crew.members[Math.floor(Math.random() * 3)]
        city.throw(e.solid, Math.max(who.x, sim.x - 9), who.y)
        crew.speak(0, 0.9)
        if (e.solid.skin === 'pizza') this.slices(who.x, who.y + 1.6, 3, sim.vx * 0.7)
        audio.play('throw', { pan: -0.5 })
        break
      }
      case 'change':
        city.change(e.roof)
        crew.speak(0, 0.8)
        audio.play('change', { pan: 0.4 })
        break
    }
  }

  impact(kind: 'dust' | 'glass' | 'slab' | 'thud' | 'globo' | 'puddle', x: number, y: number, size: number, player: number) {
    const { fx, rig, words } = this.stage, near = Math.max(0, 1 - Math.abs(x - player) / 26), pan = Math.max(-1, Math.min(1, (x - player) / 14))
    if (kind === 'puddle') {
      fx.burst({ frame: 'drop', x: x + 0.2, y: y + 0.08, z: 0.5, count: 7 + Math.round(size * 9), spread: 0.7, size: 0.2, speed: 3 + size * 3.4, fan: 2.5, gravity: 14, life: 0.6, drift: size * 3, colors: [0xcfe0e6, 0x9db7c2, 0xffffff] })
      this.audio.play('puddle', { gain: 0.4 + size * 0.6 })
      return
    }
    if (kind === 'glass') {
      fx.burst({ frame: 'shard', x, y, z: 0.4, count: 12, spread: 1.8, size: 0.12, speed: 7, fan: 6.3, gravity: 15, spin: 9, life: 0.7, drift: 6, colors: [0xdbeaea, 0xffffff, 0xa9ccd2] })
      words.say('crash', x + 1, y + 1.2, 1.5)
      rig.jolt(0.4)
      this.audio.play('glass')
      return
    }
    if (kind === 'slab') {
      fx.burst({ frame: 'puff', x, y: y - 0.2, z: 1, count: 3, spread: 1, size: 0.6, speed: 1.4, life: 0.6, grow: 1, colors: PALE })
      fx.burst({ frame: 'shard', x, y: y - 0.2, z: 1, count: 4, spread: 1.2, size: 0.2, speed: 2.4, gravity: 16, spin: 6, life: 0.8, colors: [this.stage.theme.roofs[0], this.stage.theme.hazard[0]] })
      this.audio.play('slab', { gain: near * 0.7, pan })
      return
    }
    if (kind === 'globo') {
      const low = size > 1, [fill, letters] = this.stage.theme.bubble[low ? 'low' : 'high']
      if (low) for (const way of [-1, 1]) {
        fx.burst({ frame: 'puff', x: x + way * 1.25, y: y + 0.08, z: 0.2, count: 4, spread: 0.3, size: 0.4, speed: 3.6, angle: way > 0 ? 0.25 : 2.9, fan: 0.7, life: 0.45, grow: 0.9, drag: 4, colors: PALE })
      }
      fx.burst({ frame: 'line', x, y: y + (low ? 0.4 : 0.85), z: -0.9, count: 14, spread: 1.4, size: 0.13, stretch: 7, speed: 9, fan: 6.3, life: 0.26, along: true, colors: [fill, letters, 0x1b1614] })
      fx.burst({ frame: 'spark', x, y: y + (low ? 0.8 : 1.4), z: 0.9, count: 6, spread: 1.8, size: 0.26, speed: 3, fan: 6.3, life: 0.4, colors: [letters, 0xffffff] })
      rig.jolt(0.34 * size * near)
      this.audio.play('thud', { gain: Math.max(0.25, near) * Math.min(1.2, size), pan })
      return
    }
    fx.burst({ frame: 'puff', x, y: y + 0.1, z: 0.6, count: Math.round(9 * size), spread: 1.6 * size, size: 0.55, speed: 3.4 * size, fan: 2.9, life: 0.5, grow: 0.8, drag: 4, colors: PALE })
    fx.burst({ frame: 'line', x, y: y + 0.2, z: 0.6, count: 8, size: 0.12, stretch: 6, speed: 8 * size, fan: 3.1, life: 0.24, along: true, colors: INKY })
    rig.jolt(0.34 * size * near)
    this.audio.play('thud', { gain: Math.max(0.25, near) * Math.min(1.2, size), pan })
  }

  private surface(sim: Sim) {
    const roof = sim.roofAt(sim.x)
    return roof?.kind === 'interior' ? 'floor' : this.stage.theme.rain ? 'wet' : 'roof'
  }

  frame(sim: Sim, dt: number) {
    const { hero, crew, fx, city, theme } = this.stage, { runner } = hero, { audio } = this
    const surface = this.surface(sim)
    if (runner.steps !== this.steps) {
      this.steps = runner.steps
      if (sim.mode === 'run') {
        audio.step(surface, 1)
        if (theme.rain && surface === 'wet') fx.burst({ frame: 'drop', x: sim.x, y: sim.y + 0.05, z: 0.3, count: 4, size: 0.13, speed: 3, gravity: 13, life: 0.35, drift: 2, colors: [0xb7d3da, 0xffffff] })
        else fx.burst({ frame: 'puff', x: sim.x - 0.15, y: sim.y + 0.07, z: 0.2, count: 1, size: 0.24, speed: 1, life: 0.3, grow: 0.8, colors: PALE })
      }
    }
    const near = Math.max(0, 1 - sim.lead / 2)
    crew.members.forEach((m, i) => {
      if (m.runner.steps === this.crewSteps[i]) return
      this.crewSteps[i] = m.runner.steps
      if (m.mode === 'run' && near > 0) audio.step(surface, near * 0.5, -0.65)
    })
    const sliding = sim.mode === 'slide', riding = sim.mode === 'zip'
    if (sliding !== this.sliding) audio.loop('slide', (this.sliding = sliding))
    if (riding !== this.riding) audio.loop('zip', (this.riding = riding))
    if (sim.stunt) this.flourish(sim, dt)
    if (sliding || riding) {
      this.trail += dt
      while (this.trail > 0.035) {
        this.trail -= 0.035
        if (sliding) fx.burst({ frame: 'puff', x: sim.x - 0.4, y: sim.y + 0.08, z: 0.25, count: 1, size: 0.3, speed: 1.6, angle: 2.4, fan: 0.8, life: 0.36, grow: 1, colors: PALE })
        else fx.burst({ frame: 'spark', x: sim.x, y: sim.y + 2.25, z: 0.1, count: 1, size: 0.2, speed: 4, angle: 3, fan: 1.2, gravity: 9, life: 0.4, colors: [0xf0c23c, 0xffffff] })
      }
    }
    for (const it of city.thrown.values()) if (it.t > 0.04 && it.t < 0.62 && it.solid.skin === 'globo') {
      const { x, y } = it.group.position
      fx.burst({ frame: 'line', x: x - 0.7, y: y - 0.2, z: -0.4, count: 1, spread: 1.1, size: 0.1, stretch: 9, speed: 2, angle: 0.5, fan: 0.4, life: 0.24, along: true, colors: [theme.bubble[it.high ? 'high' : 'low'][0], 0xfff4dc] })
    }
    if (sim.vx > 6) city.shatter(sim.x + 0.3, sim.vx)
    city.bugs.forEach((bug, i) => {
      if (sim.squashed.has(i)) return
      const x = sim.bugAt(i), awake = x !== sim.level.bugs[i].x, near2 = Math.abs(sim.level.bugs[i].x - sim.x) < 40
      bug.visible = near2
      if (!near2) return
      bug.position.x = x
      trot(bug, sim.level.bugs[i].y, sim.clock, awake)
    })
  }

  private flourish(sim: Sim, dt: number) {
    const { fx, hero } = this.stage, { part, u } = locate(sim.stunt!, sim.time), { id } = sim.stunt!, { z } = hero.figure.root.position
    if (hero.runner.steps !== this.tread && part === 1 && (id === 'muro' || id === 'grua')) {
      this.tread = hero.runner.steps
      this.audio.step('floor', 1.2)
      fx.burst({ frame: 'puff', x: sim.x - 0.2, y: sim.y + 0.1, z: z - 0.3, count: 3, size: 0.34, speed: 2, angle: Math.PI, fan: 1.6, life: 0.4, grow: 1, colors: PALE })
    }
    this.trail += dt
    while (this.trail > 0.03) {
      this.trail -= 0.03
      fx.burst({ frame: 'line', x: sim.x - 0.3, y: sim.y + 0.4 + Math.random() * 1.3, z: z + 0.2, count: 1, size: 0.07, stretch: 9, speed: 1, angle: Math.PI, fan: 0.2, life: 0.28, along: true, colors: [0xffffff, 0xf0c23c] })
      if (id === 'asta' && part === 1 && u > 0.1) fx.burst({ frame: 'spark', x: sim.stunt!.at + BAR.x, y: sim.stunt!.y + BAR.y, z: 0.3, count: 1, size: 0.24, speed: 5, fan: 6.3, gravity: 9, life: 0.4, colors: [0xf0c23c, 0xffffff] })
    }
  }

  silence() {
    this.audio.loop('slide', (this.sliding = false))
    this.audio.loop('zip', (this.riding = false))
  }
}
