import * as THREE from 'three'
import { ease } from '../anim/animator'
import type { TeamId } from '../sim/level'
import { LEVELS } from '../sim/levels'
import type { Sim } from '../sim/sim'
import { clamp, Director, PALE } from './director'
import { prologue } from './prologue'
import { Puppet } from './puppet'

type Kind = 'intro' | 'caught' | 'fell' | 'win'

const NOTES = [0xf0c23c, 0xe58f86, 0x8fc7cf, 0x94c79a, 0xecae66]

const VERDICT: Record<TeamId, [title: string, text: string]> = {
  th: ['Asististe', 'Todos pensaron que otro te iba a recibir. Queda en tu evaluación.'],
  po: ['En progreso', 'Quedaste sepultado en el backlog. Fecha de entrega: pronto.'],
  qa: ['Rechazado', 'No cumple el criterio 7: «el usuario no debe escapar».'],
}

const OVERBOARD: Record<TeamId, string> = { th: '¿Eso cuenta como renuncia voluntaria?', po: '¿Eso estaba en el alcance?', qa: 'Paso 4: el usuario se cae. ¡Reproducido!' }

export class Scenes extends Director {
  private finish: (() => void) | null = null
  private clock = 0
  private kind: Kind = 'intro'

  verdict(kind: 'caught' | 'fell', index: number): [string, string] {
    return kind === 'fell' ? ['404', 'Piso no encontrado'] : VERDICT[LEVELS[index].team]
  }

  play(kind: Kind, sim: Sim, index: number) {
    const { stage, ui } = this
    this.end()
    this.kind = kind
    this.cast = [new Puppet(stage.hero.figure, stage.hero.runner), ...stage.crew.members.map((m) => new Puppet(m.figure, m.runner))]
    for (const m of stage.crew.members) {
      m.free = true
      m.mode = 'run'
      m.talk = 0
    }
    this.clock = 0
    ui.skippable(true)
    const team = LEVELS[index].team
    const script = {
      intro: () => prologue(this, index, team),
      caught: () => this.caught(sim, team),
      fell: () => this.fell(sim, team),
      win: () => [this.cable, this.glide, this.escape][index].call(this, sim),
    }[kind]
    return new Promise<void>((done) => {
      this.finish = () => {
        this.finish = null
        this.fast = false
        ui.skippable(false)
        ui.caption(null)
        ui.card(null)
        done()
      }
      void script().then(() => this.finish?.())
    })
  }

  // La introducción se corta y ya; las demás se adelantan hasta su última imagen, que queda detrás del menú.
  skip() {
    if (!this.finish || this.clock < 0.4 || this.fast) return
    if (this.kind === 'intro') return this.finish()
    this.fast = true
    void this.rush()
  }

  private async rush() {
    for (let i = 0; i < 700 && this.finish; i++) {
      this.stage.anim.update(1 / 30)
      this.update(1 / 30)
      for (let k = 0; k < 6; k++) await null
    }
    this.stage.fx.clear()
    this.stage.words.clear()
    this.ui.hush(true)
  }

  update(dt: number) {
    this.clock += dt
    for (const w of [...this.waiting]) {
      if (!w.ready()) continue
      this.waiting.splice(this.waiting.indexOf(w), 1)
      w.go()
    }
    this.cast.forEach((p, i) => {
      if (i) this.stage.crew.members[i - 1].talk = p.talk
      p.update(dt)
    })
    for (const f of this.live) f(dt)
    const { rig } = this.stage, s = this.shot
    rig.follow({ ...s, size: rig.fit(s.tall, s.wide) }, dt, this.pace)
  }

  end() {
    const { stage } = this
    stage.anim.cancel()
    stage.set.traverse((o) => o instanceof THREE.Mesh && o.geometry.dispose())
    stage.set.clear()
    this.unpin()
    this.live = []
    this.waiting = []
    this.finish = null
    this.fast = false
    this.rate = 1
    this.ui.skippable(false)
    this.ui.caption(null)
    this.ui.card(null)
    stage.sky.rise = 0
    stage.city?.skyline.sink(0)
    for (const p of this.cast) {
      p.figure.root.rotation.set(0, 0, 0)
      p.figure.root.scale.set(1, 1, 1)
    }
  }

  private async grabbed(sim: Sim) {
    const { cast, stage } = this, [hero, ...crew] = cast
    hero.at(sim.x, sim.y).act('squeezed', { blend: 0.12, face: -30 })
    crew.forEach((p, i) => {
      const m = stage.crew.members[i]
      p.at(Math.min(m.x, sim.x - 0.8 - i * 0.7), sim.y, m.lane)
      p.floor = sim.y
      p.run(8.6)
    })
    this.shot = { x: sim.x, y: sim.y + 1.2, tall: 4.4, wide: 4.4, yaw: 0.1 }
    this.pace = 7
    this.rate = 0.6
    this.sound('grab')
    await this.until(() => crew[0].x > sim.x - 0.42)
    crew[0].act('hug', { from: 0.12, blend: 0.12 })
    stage.words.say('ya', sim.x + 0.2, sim.y + 2.5, 1.3)
    this.boom(sim.x, sim.y, 0.6, 9)
    this.sound('trip')
    await this.until(() => crew[1].x > sim.x - 1.1)
    crew[1].act('cheer')
    crew[2].act('cheer')
    await this.wait(0.38)
    this.rate = 1
    stage.city.rewind(-30)
    stage.fx.clear()
    stage.words.clear()
  }

  private async caught(sim: Sim, team: TeamId) {
    await this.grabbed(sim)
    await { th: this.trust, po: this.backlog, qa: this.stamped }[team].call(this)
  }

  private async trust() {
    const { stage, sets, cast } = this, [hero, lead, second, third] = cast, edge = stage.city.level.roofs[0].x1, x = edge - 1.5
    const table = this.add(sets.table(stage.theme), x)
    this.add(sets.banner(), x - 1.6, 2.95, -2.6)
    hero.at(x + 0.1, 0.8, 0, 180).act('trust', { rate: 0 })
    lead.at(x - 1.75, 0, 0.15).act('talk')
    second.at(x - 2.8, 0, -0.7).act('clap')
    third.at(x - 3.5, 0, 0.75).act('cheer')
    this.cut({ x: x - 0.9, y: 1.62, tall: 4.1, wide: 5.2, yaw: 0.06 })
    this.pan({ x: x - 0.4, tall: 3.8 }, 0.8)
    this.say(lead, 'Déjate caer con confianza, ¡que aquí te recibimos!', 2.1)
    await this.wait(1.5)
    hero.act('trust', { blend: 0.2 })
    await this.wait(0.75)
    lead.act('phone')
    third.act('phone')
    second.act('talk')
    this.say(second, '¡Esperen, una foto!', 1.5)
    await this.wait(0.45)
    const from = hero.x
    await stage.anim.run(0.55, (t) => {
      hero.x = from + t * 0.95
      hero.y = 0.8 - t * 0.42
    }, ease.in)
    stage.city.shatter(edge)
    this.sound('fall')
    hero.free('plunge', { blend: 0.35, face: 180 })
    let vy = -1.2, gone = false
    this.live.push((dt) => {
      if (gone) return
      vy -= 15 * dt
      hero.x = Math.min(edge + 1.75, hero.x + 3.4 * dt)
      hero.y += vy * dt
      hero.floor = -999
      gone = hero.y < -46
      hero.figure.root.visible = !gone
    })
    await this.wait(0.24)
    this.cut({ x: edge + 1.2, y: hero.y - 1, tall: 6.4, wide: 5, yaw: 0.1, pitch: 0.86 })
    this.pan({ tall: 13, wide: 10, y: hero.y - 9 }, 1.5)
    await this.wait(1.35)
    this.sound('splash')
    stage.words.clear()
    table.position.set(edge - 4.4, 0, -1.1)
    lead.at(edge - 0.75, 0, 0.35).act('pant', { rate: 0.6 })
    second.at(edge - 1.3, 0, -0.5).act('shrug')
    third.at(edge - 1.9, 0, 0.95).act('phone')
    this.cut({ x: edge - 1, y: 1.35, tall: 3.6, wide: 4.6, yaw: -0.34 })
    await this.wait(0.25)
    this.say(lead, '…¿Nadie lo agarró?', 2.6)
    await this.wait(1.3)
    second.act('idle')
  }

  private async backlog() {
    const { stage, sets, cast } = this, { fx, city } = stage, [hero, lead, second, third] = cast
    const room = city.level.roofs[0].rooms![0], x = (room.x0 + room.x1) / 2
    hero.at(x, 0, 0, -58).act('squeezed')
    lead.at(x - 2.1, 0, 0.3).act('scold')
    second.at(x + 2.1, 0, 0.2, 180).act('scold', { rate: 1.2 })
    third.at(x - 2.9, 0, -0.9).act('scold', { rate: 0.9 })
    const heap = this.add(sets.heap(stage.theme), x)
    heap.scale.set(0.5, 0.01, 0.5)
    this.cut({ x, y: 1.45, tall: 4, wide: 5.4, yaw: 0 })
    let pouring = true, due = 0
    this.live.push((dt) => {
      due += pouring ? dt : 0
      for (; due > 0.03; due -= 0.03) {
        const side = Math.random() < 0.5 ? -1 : 1
        fx.burst({ frame: 'note', x: x + side * 1.6, y: 1.5, z: 0.4, count: 1, size: 0.3, speed: 6, angle: side < 0 ? 0.75 : Math.PI - 0.75, fan: 0.5, gravity: 9, drag: 0.8, spin: 6, flutter: 0.6, life: 0.75, floor: 0.1, colors: NOTES })
        if (Math.random() < 0.6) fx.burst({ frame: 'note', x, y: 4, z: 0.2, count: 1, spread: 2.2, size: 0.3, speed: 2, angle: -Math.PI / 2, fan: 0.4, gravity: 5, drag: 0.6, spin: 4, flutter: 1, life: 0.9, colors: NOTES })
      }
    })
    void stage.anim.run(2.3, (t) => {
      heap.scale.set(0.5 + t * 0.5, Math.max(0.01, t), 0.5 + t * 0.5)
      hero.x = x + Math.sin(t * 90) * 0.02
    }, ease.linear)
    this.sound('paper')
    this.say(lead, '¡Otro requerimiento!', 0.9, true)
    await this.wait(0.7)
    this.say(second, '¡Este es urgente!', 0.9, true)
    this.sound('paper')
    await this.wait(0.7)
    this.say(third, '¡Este es para ayer!', 1, true)
    this.sound('paper')
    await this.wait(0.9)
    pouring = false
    this.pan({ y: 1.95, tall: 5.4, wide: 7.6 }, 5)
    const board = this.add(sets.board(), x, 5, -1.7)
    this.sound('throw')
    await stage.anim.run(0.3, (t) => (board.position.y = 5 - 4.95 * t), ease.in)
    this.boom(x, 0, 0.9, 20)
    this.sound('slam')
    fx.burst({ frame: 'note', x, y: 1.4, z: 0.6, count: 26, spread: 1.6, size: 0.3, speed: 6, fan: 3, gravity: 8, spin: 6, flutter: 1, life: 1.2, floor: 0.1, colors: NOTES })
    lead.act('talk')
    second.act('clap')
    third.act('clap')
    await this.wait(0.55)
    this.say(lead, 'Perfecto. ¿Para cuándo lo tienes?', 2.4)
    await this.wait(1.5)
  }

  private async stamped() {
    const { stage, sets, cast } = this, { fx, city } = stage, [hero, lead, second, third] = cast
    const room = city.level.roofs[0].rooms![1], x = (room.x0 + room.x1) / 2 - 1
    hero.at(x, 0, 0, -48).act('squeezed')
    lead.at(x - 1.95, 0, 0.35).act('talk')
    second.at(x - 2.9, 0, -0.8).act('idle')
    third.at(x + 2.2, 0, 0.2, 180).act('talk', { rate: 0.8 })
    this.cut({ x, y: 1.55, tall: 4.2, wide: 5.4, yaw: 0.04 })
    this.pan({ tall: 3.7 }, 0.9)
    this.say(lead, 'Paso 7: el usuario intenta escapar', 1.5)
    await this.wait(1.35)
    this.say(third, 'Resultado esperado: que no', 1.3)
    await this.wait(1.15)
    const stamp = this.add(sets.stamp(), x, 6.4)
    const shade = new THREE.Mesh(new THREE.CircleGeometry(1, 28), new THREE.MeshBasicMaterial({ color: 0x1b1614, transparent: true, opacity: 0.5, depthWrite: false }))
    shade.rotation.x = -Math.PI / 2
    this.add(shade, x, 0.03, 0)
    this.sound('fall', { gain: 0.6 })
    this.stage.hero.runner.actor.target.fill(0)
    await stage.anim.run(0.5, (t) => {
      shade.scale.setScalar(0.3 + t * 1.3)
      hero.extra = { nod: -t * 18, eyes: 0.8 }
    }, ease.linear)
    this.pan({ y: 1.2, tall: 4.6, pitch: 0.34 }, 9)
    await stage.anim.run(0.16, (t) => (stamp.position.y = 6.4 - 6.36 * t), ease.in)
    shade.visible = false
    this.boom(x, 0, 1.3, 26)
    stage.words.say('pum', x + 1.4, 3.1, 1.7, 0.9, 0)
    this.sound('slam', { gain: 1.2 })
    lead.act('startle', { from: 0.1 })
    hero.extra = {}
    hero.act('squeezed', { blend: 0.01, face: 0 })
    const { root } = hero.figure
    hero.extra = { fit: 0, y: -0.95, lean: -90, armR: 0, armL: 0, abdR: 82, abdL: 82, elbR: 10, elbL: 10, rotR: 0, rotL: 0, hipR: 0, hipL: 0, kneR: 0, kneL: 0, outR: 22, outL: 22, spine: 0, chest: 0, neck: 0, head: 0, side: 0, look: 0, nod: 0, turn: 0, mouth: 0.6, eyes: 0.6 }
    root.scale.set(1.12, 0.035, 1.12)
    hero.y = 0.05
    await this.wait(0.5)
    void stage.anim.run(0.5, (t) => (stamp.position.y = 0.04 + t * 7), ease.in)
    this.pan({ pitch: 0.92, tall: 3.4, wide: 3.6, y: 0.6 }, 5)
    const mark = this.add(sets.rejected(), x - 0.25, 0.12)
    mark.rotation.set(-Math.PI / 2, 0, 0.16, 'YXZ')
    this.sound('paper')
    await this.wait(0.9)
    lead.act('talk')
    let t = 0
    const pivot = new THREE.Quaternion(), tilt = new THREE.Quaternion(), axis = new THREE.Vector3(1, 0, 0), front = new THREE.Vector3(0, 0, 1), lift = new THREE.Vector3()
    this.live.push((dt) => {
      t += dt
      const k = ease.inOut(clamp(t / 1.3)), sway = Math.sin(t * 2.1) * k
      pivot.setFromAxisAngle(axis, k * (Math.PI / 2 - 0.1 + Math.sin(t * 1.7) * 0.22))
      tilt.setFromAxisAngle(front, -k * Math.PI / 2 + sway * 0.24)
      root.quaternion.copy(tilt.multiply(pivot))
      hero.x = x + sway * 0.5
      hero.y = 0.05 + k * (1.45 + Math.sin(t * 2.9) * 0.14)
      root.position.set(hero.x, hero.y, 0)
      root.updateMatrixWorld(true)
      lift.set(-0.3, 1.6, 0).applyMatrix4(root.matrixWorld)
      mark.position.copy(lift)
      mark.quaternion.copy(root.quaternion).multiply(FLAT)
    })
    this.pan({ x, y: 1.5, tall: 4.2, wide: 5.2, pitch: 0.12 }, 2.6)
    fx.burst({ frame: 'line', x: x + 2, y: 1.2, z: 0.6, count: 10, spread: 2, size: 0.05, stretch: 14, speed: 4, angle: Math.PI, fan: 0.3, life: 0.7, along: true, colors: [0xffffff] })
    await this.wait(0.8)
    this.say(lead, 'Se devuelve a desarrollo', 2.4)
    await this.wait(1.1)
  }

  private async fell(sim: Sim, team: TeamId) {
    const { cast } = this, [hero, ...crew] = cast, { roofs } = sim.level
    const next = roofs.find((r) => r.x0 > sim.x) ?? roofs.at(-1)!, last = roofs[Math.max(0, roofs.indexOf(next) - 1)]
    const right = next.x0 - 0.75, edge = last.x1, y0 = sim.y
    let vx = Math.min(3, sim.vx * 0.35), vy = Math.min(-2, sim.vy)
    hero.at(Math.min(sim.x, right), y0)
    hero.free('plunge', { blend: 0.3 })
    crew.forEach((p, i) => p.at(edge - 5 - i, last.y, [0.35, -0.6, 0.95][i]).run(7))
    this.sound('fall')
    this.live.push((dt) => {
      vy -= 19 * dt
      vx *= Math.exp(-dt * 1.2)
      hero.x = Math.min(right, hero.x + vx * dt)
      hero.y += vy * dt
      hero.floor = -999
      hero.figure.root.visible = hero.y > y0 - 44
      crew.forEach((p, i) => p.x > edge - 0.62 - i * 0.55 && p.vx > 0 && p.act('pant', { rate: 0.6 }))
    })
    this.shot = { x: hero.x, y: y0 - 1, tall: 7, wide: 6, yaw: 0.12, pitch: 0.7 }
    this.pace = 6
    await this.wait(0.25)
    this.pan({ x: (edge + next.x0) / 2, y: y0 - 11, tall: 15, wide: 10, pitch: 1.02 }, 1.7)
    await this.wait(1.35)
    this.sound('splash')
    this.stage.fx.burst({ frame: 'puff', x: hero.x, y: hero.y, z: 1, count: 14, spread: 2, size: 2, speed: 5, life: 0.9, grow: 1, colors: PALE })
    await this.wait(0.3)
    crew.forEach((p, i) => p.at(edge - 0.62 - i * 0.6, last.y, [0.35, -0.6, 0.95][i]).act(i === 1 ? 'shrug' : 'pant', { rate: 0.6 }))
    this.cut({ x: edge - 0.9, y: last.y + 1.35, tall: 3.7, wide: 4.6, yaw: -0.32 })
    await this.wait(0.2)
    this.say(crew[0], OVERBOARD[team], 2.6)
    await this.wait(1.3)
  }

  private chase(sim: Sim) {
    const { stage, cast } = this, [hero, ...crew] = cast, roof = sim.level.roofs.at(-1)!
    const start = (p: Puppet, x: number, z: number) => {
      p.x = x
      p.y = roof.y
      p.z = z
      p.floor = roof.y
      p.run(sim.vx)
    }
    start(hero, sim.x, 0)
    crew.forEach((p, i) => start(p, Math.max(stage.crew.members[i].x, sim.x - 5.4 - i * 1.3), stage.crew.members[i].lane))
    return { roof, edge: roof.x1, y: roof.y, crew }
  }

  private brake(crew: Puppet[], x: number, then: (p: Puppet, i: number) => void) {
    crew.forEach((p, i) => void this.until(() => p.x > x - i * 0.85).then(() => {
      p.act('stop')
      void this.wait(1.1).then(() => then(p, i))
    }))
  }

  private async cable(sim: Sim) {
    const { stage, sets, hero } = this, { edge, y, crew } = this.chase(sim)
    const cabin = this.add(sets.cabin(stage.theme)), speed = 1.35, dock = { x: edge + 6.4, y: y - 3 }, high = 2.56
    const arrive = (edge - 0.7 - hero.x) / hero.vx + 0.73
    let t = -arrive, inside = false
    const rope = 4.22
    this.add(sets.rope(stage.theme, { x: dock.x - 30, y: dock.y - 30 + rope, z: 0 }, { x: dock.x + 60, y: dock.y + 60 + rope, z: 0 }))
    this.live.push((dt) => {
      t += dt
      cabin.position.set(dock.x + speed * t, dock.y + speed * t, 0)
      cabin.rotation.z = inside ? Math.sin(t * 2.4) * 0.07 * Math.exp(-t * 0.5) : Math.sin(t * 1.3) * 0.015
      if (!inside) return
      hero.x = cabin.position.x - 0.95
      hero.y = hero.floor = cabin.position.y + high + cabin.rotation.z * 0.9
    })
    this.shot = { x: hero.x + 2.5, y: y + 1.9, tall: 8.4, wide: 9 }
    this.live.push(() => !inside && this.pan({ x: hero.x + 2.6, y: Math.max(y - 1, hero.y) + 1.6 }, 6))
    this.brake(crew, edge - 1, (p, i) => p.act(i === 1 ? 'shrug' : 'scold'))
    await this.until(() => hero.x > edge - 0.8)
    hero.floor = dock.y + high
    this.rate = 0.55
    this.sound('trick')
    let landed = () => {}
    const land = new Promise<void>((go) => (landed = go))
    hero.leap(sim.vx, 9.2, 'front', 0.6)
    hero.onLand = landed
    await land
    this.rate = 1
    inside = true
    hero.act('crouch', { from: 0.12, blend: 0.12 })
    this.boom(hero.x, hero.y, 0.5, 8)
    this.sound('land-roof', { gain: 1 })
    this.sound('bell')
    this.live.push(() => (this.shot = { ...this.shot, x: cabin.position.x - 0.5, y: cabin.position.y + 2.7 }))
    this.pan({ tall: 6, wide: 6.6, yaw: -0.1 }, 2.4)
    await this.wait(0.9)
    this.say(crew[0], '¡Pero si ya pedimos la torta!', 1.8)
    hero.act('wave', { face: 150 })
    await this.wait(1.5)
    this.say(hero, 'Respuesta automática: estoy fuera de la oficina', 3)
    hero.act('wave', { face: -60 })
    this.pan({ tall: 7.4, wide: 7.4 }, 1.2)
    await this.wait(2.4)
    hero.act('idle', { face: -40 })
  }

  private async glide(sim: Sim) {
    const { stage, sets, hero } = this, { edge, y, crew } = this.chase(sim)
    const note = this.add(sets.glider(), crew[0].x, y + 1.6), hook = { x: edge + 1.6, y: y + 3.5 }
    this.shot = { x: hero.x + 2.5, y: y + 1.9, tall: 8.4, wide: 9 }
    let flying = false, t = 0
    this.live.push(() => !flying && this.pan({ x: hero.x + 2.4, y: y + 2 }, 6))
    this.brake(crew, edge - 1, (p, i) => p.act(i === 2 ? 'shrug' : 'scold'))
    this.say(crew[0], '¡Un último cambio!', 1.4, true)
    crew[0].say(1)
    this.sound('throw')
    const from = { x: note.position.x, y: note.position.y }, travel = (edge - 0.8 - hero.x) / hero.vx
    void stage.anim.run(travel + 0.1, (k) => {
      note.position.set(from.x + (hook.x - from.x) * k, from.y + (hook.y - from.y) * k + Math.sin(k * Math.PI) * 2.4, 0.2)
      note.rotation.set(-1.15 * k, 0, (1 - k) * -7)
    }, ease.linear)
    await this.until(() => hero.x > edge - 0.8)
    this.rate = 0.5
    this.sound('trick')
    hero.leap(sim.vx * 0.72, 9)
    await this.until(() => hero.vy < 3.4)
    this.rate = 1
    flying = true
    hero.free('hang', { blend: 0.2 })
    this.sound('grab')
    this.audio.loop('wind', !this.fast)
    const spot = { x: hero.x, y: hero.y, z: 0 }
    this.live.push((dt) => {
      t += dt
      const away = clamp((t - 2.2) / 5)
      spot.x += (6.4 - away * 2) * dt
      spot.y += (Math.sin(t * 1.5) * 1.1 + 0.55 + (t < 0.7 ? -1.6 : 0)) * dt
      spot.z -= away * 5 * dt
      const roll = Math.sin(t * 1.5) * 0.14
      Object.assign(hero, spot)
      hero.floor = -999
      note.position.set(spot.x + 0.3, spot.y + 2.42, spot.z)
      note.rotation.set(-1.15 + Math.sin(t * 2.2) * 0.05, roll * 0.6, 0.1 + roll)
      for (const side of ['R', 'L'] as const) hero.figure.grab(side, note.position.x + 0.1, note.position.y - 0.1, note.position.z + (side === 'R' ? 0.42 : -0.42), 1)
      // En vertical la cámara se adelanta lo que se atrasaría; si no, el personaje se sale del cuadro.
      const lag = (stage.rig.portrait * (6.4 - away * 2)) / this.pace
      this.shot = { ...this.shot, x: spot.x + 0.6 + lag, y: spot.y + 1.5, z: spot.z * 0.4 }
    })
    this.pan({ tall: 6.6, wide: 7 }, 3)
    await this.wait(0.9)
    this.say(crew[1], '¡Vuelve! ¡Falta el alcance!', 1.6)
    await this.wait(1.1)
    this.say(hero, 'Entregado. ¡Buenas noches!', 2.8)
    this.pan({ tall: 9, wide: 9 }, 1)
    await this.wait(2.6)
  }

  private async escape(sim: Sim) {
    const { stage, sets, hero } = this, { edge, y, crew } = this.chase(sim), { theme, fx } = stage
    const at = edge - 5.4, { group, cap } = sets.key(theme)
    this.add(group, at, y)
    this.shot = { x: hero.x + 2.8, y: y + 1.9, tall: 8.6, wide: 9 }
    this.live.push(() => hero.x < at - 0.2 && this.pan({ x: hero.x + 2.6, y: Math.max(y, hero.y - 0.4) + 1.9 }, 6))
    this.brake(crew, at - 3.4, (p) => p.act('idle'))
    await this.until(() => hero.x > at - 5.4)
    this.rate = 0.5
    this.sound('trick')
    hero.floor = y + 1.45
    let landed = () => {}
    const land = new Promise<void>((go) => (landed = go))
    hero.leap(6, 12.2, 'front', 0.7)
    hero.onLand = landed
    await land
    this.rate = 1
    hero.act('stomp', { from: 0.4, blend: 0.1 })
    const press = (t: number) => {
      cap.position.y = 0.5 - Math.sin(Math.min(1, t * 1.6) * Math.PI) * 0.42
      hero.y = hero.floor = y + cap.position.y + 0.95
    }
    void stage.anim.run(0.7, press, ease.linear)
    this.sound('slam', { gain: 1.1 })
    this.sound('escape')
    this.boom(at, y + 0.4, 1.2, 26)
    stage.words.say('esc', at + 0.2, y + 4.6, 2.1, 1.3, 0)
    for (let i = 0; i < 3; i++) fx.burst({ frame: 'ring', x: at, y: y + 1.4, z: 0.5 - i, count: 1, size: 2, speed: 0, grow: 11 + i * 5, life: 0.8 + i * 0.2, drag: 0, colors: [0xffffff, theme.accents[1], theme.accents[2]] })
    if (!this.fast) this.ui.flash()
    void stage.anim.run(4.6, (t) => {
      stage.city.skyline.sink(t)
      stage.sky.rise = ease.inOut(t) * 0.26
    }, ease.linear)
    this.sound('quake')
    this.pan({ x: at - 0.6, y: y + 2.7, tall: 7.4, wide: 8.4 }, 2.6)
    await this.wait(1.1)
    const sign = this.add(sets.approved())
    this.live.push(() => {
      const r = crew[0].figure.point('handR'), l = crew[0].figure.point('handL')
      sign.position.set((r.x + l.x) / 2, (r.y + l.y) / 2 + 0.32, (r.z + l.z) / 2)
    })
    crew[0].act('cheer')
    crew[1].act('clap')
    crew[2].act('clap')
    this.say(crew[0], 'Aprobado. Sin observaciones', 2)
    this.sound('commit')
    hero.act('cheer', { face: -50 })
    await this.wait(1.5)
    const cup = this.add(sets.cup())
    hero.x = at + 0.3
    hero.lane = 1.42
    hero.act('sit', { face: -90 })
    this.live.push(() => {
      const hand = hero.figure.point('handR')
      cup.position.set(hand.x, hand.y + 0.04, hand.z + 0.06)
    })
    hero.extra = { armR: 42, elbR: 86, abdR: 12 }
    this.pan({ x: at - 0.9, y: y + 2, tall: 5.6, wide: 7.6 }, 1.6)
    this.say(hero, 'Ahora sí: vacaciones', 2.8)
    await this.wait(2.4)
  }
}

const FLAT = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, Math.PI / 2 + 0.16, 'YXZ'))
