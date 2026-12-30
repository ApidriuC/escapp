import * as THREE from 'three'
import type { Stunt } from '../../sim/stunts'
import { BAR, locate, PARTS } from '../../sim/stunts'
import { type Atlas, Halos, Prints, type Region } from './atlas'
import { Kit, shade } from './kit'
import { icon, lettering, paintSign } from './signage'
import type { Theme } from './themes'

const HANG = 2.15
const WALL = -1.24

export interface Rider { x: number; y: number; z: number; stunt: Stunt | null; time: number }

interface Tools {
  mesh: (kit: Kit) => THREE.Group
  print: THREE.Material
  atlas: Atlas
  theme: Theme
  art: Record<string, Region>
}

interface Drone { group: THREE.Group; home: THREE.Vector3; loose: number }

export class Gear {
  readonly group = new THREE.Group()
  private readonly load: THREE.Group | null = null
  private readonly drones: Drone[] = []
  private pushed = -1
  private clock = 0

  constructor(readonly stunt: Stunt, ground: { x0: number; x1: number }, private readonly tools: Tools) {
    const kit = new Kit(), prints = new Prints(), halos = new Halos(tools.theme.glow)
    this.lane(kit, prints, halos)
    if (stunt.id === 'muro') this.board(kit, prints, halos, ground)
    if (stunt.id === 'asta') this.pole(kit, halos)
    if (stunt.id === 'grua') this.group.add((this.load = this.crane()))
    if (stunt.id === 'dron') for (let i = 0; i < 4; i++) this.drones.push(this.drone(i))
    this.group.add(...tools.mesh(kit).children, this.words(prints), halos.mesh())
    this.reset(-1e9)
  }

  private words(prints: Prints) {
    const mesh = new THREE.Mesh(prints.build(), this.tools.print)
    mesh.renderOrder = 5
    return mesh
  }

  private lane(kit: Kit, prints: Prints, halos: Halos) {
    const { from, at, y } = this.stunt, { theme, atlas } = this.tools, paint = 0xf0c23c, start = from + 2.4
    for (let x = start, gap = 3.1; x < at - 1.5; x += gap, gap = Math.max(1.25, gap * 0.87)) {
      const w = 0.42, d = 0.72
      kit.floor([[x, 1.35], [x + w, 1.35], [x + w + d, 0], [x + d, 0]], y + 0.012, paint, 0.25)
      kit.floor([[x + d, 0], [x + w + d, 0], [x + w, -1.35], [x, -1.35]], y + 0.012, paint, 0.25)
    }
    for (let i = 0; i < 6; i++) kit.floor([[at - 0.5, 1.5 - i * 0.5], [at + 0.34, 1.5 - i * 0.5], [at + 0.34, 1 - i * 0.5], [at - 0.5, 1 - i * 0.5]], y + 0.014, i % 2 ? theme.ink : paint, i % 2 ? 0 : 0.3)
    halos.floor(at - 1.5, y + 0.03, 0, 6, 4, paint, 0.35)

    const post = start - 0.6
    kit.box(post - 0.09, post + 0.09, y, y + 2.7, -1.8, -1.62, shade(theme.obstacle, -0.4))
    kit.box(post - 0.35, post + 0.35, y, y + 0.12, -2, -1.4, shade(theme.obstacle, -0.2))
    const region = (this.tools.art.combo ??= atlas.draw(340, 130, (ctx, w, h) => {
      ctx.fillStyle = '#1b1614'
      ctx.beginPath()
      ctx.roundRect(3, 3, w - 6, h - 6, 26)
      ctx.fill()
      ctx.strokeStyle = '#f0c23c'
      ctx.lineWidth = 6
      ctx.beginPath()
      ctx.roundRect(12, 12, w - 24, h - 24, 18)
      ctx.stroke()
      icon(ctx, 'estrella', 58, h / 2, 74, -0.1)
      lettering(ctx, 'COMBO', 208, h / 2 + 3, { font: 'Bungee', size: 58, fill: 0xf0c23c, side: 0x9a5a1c, tilt: -0.03 })
    }))
    prints.flat(region, post, y + 3.05, -1.5, 2.5, 0.96)
  }

  private board(kit: Kit, prints: Prints, halos: Halos, ground: { x0: number; x1: number }) {
    const { at, y, stretch: k } = this.stunt, { theme, atlas } = this.tools, spec = theme.wall
    const x0 = at + 1.7 * k, x1 = at + 13.6 * k, low = y + 0.75, high = y + 5.6, w = x1 - x0, h = high - low, steel = shade(theme.obstacle, -0.35)
    kit.box(x0, x1, low, high, WALL - 0.34, WALL, { front: theme.accents[1], top: shade(theme.accents[1], 0.2), side: shade(theme.accents[1], -0.35) }, { ink: 1.5 })
    kit.box(x0 - 0.1, x1 + 0.1, high, high + 0.16, WALL - 0.42, WALL + 0.1, { front: steel, top: shade(steel, 0.3) }, { ink: 1 })
    kit.box(x0 - 0.1, x1 + 0.1, low - 0.16, low, WALL - 0.42, WALL + 0.1, { front: steel, top: shade(steel, 0.3) }, { ink: 1 })
    for (const u of [0.14, 0.5, 0.86]) {
      const x = ground.x0 + (ground.x1 - ground.x0) * u
      kit.box(x - 0.14, x + 0.14, y - 0.05, high - 0.4, WALL - 0.72, WALL - 0.42, { front: steel })
      kit.tube([x, y, WALL - 2.6], [x, y + 3.4, WALL - 0.6], 0.08, 0.08, steel, { sides: 6 })
    }
    for (let i = 0; i < 4; i++) {
      const x = x0 + (w * (i + 0.5)) / 4
      kit.tube([x, high + 0.1, WALL], [x, high + 0.55, WALL + 0.75], 0.04, 0.04, steel, { sides: 5 })
      kit.box(x - 0.34, x + 0.34, high + 0.44, high + 0.62, WALL + 0.66, WALL + 0.95, { front: steel, bottom: 0xfff1c4 }, { glow: 0.3 })
      halos.add(x, high - 0.6, WALL + 0.1, 3.4, 3, 0xffe2a0, 0.3)
    }
    const pw = 940, ph = Math.round((pw * h) / w)
    const region = atlas.draw(pw, ph, (ctx) => paintSign(ctx, spec, pw, ph, theme.accents[1], theme.accents[2], 4))
    prints.flat(region, (x0 + x1) / 2, (low + high) / 2, WALL + 0.012, w - 0.16, h - 0.1)
  }

  private pole(kit: Kit, halos: Halos) {
    const { at, y } = this.stunt, { theme } = this.tools, x = at + BAR.x, top = y + BAR.y, foot = at + 0.45, steel = shade(theme.obstacle, -0.25), back = -1.7
    kit.tube([foot, y, back], [foot, top + 2.6, back], 0.13, 0.09, steel, { sides: 8 })
    kit.box(foot - 0.32, foot + 0.32, y, y + 0.16, back - 0.32, back + 0.32, shade(steel, -0.2))
    kit.ball(foot, top + 2.7, back, 0.18, 0.18, 0.18, 0xf0c23c, { detail: 8 })
    kit.tube([foot, top + 0.02, back], [x, top, back], 0.08, 0.08, steel, { sides: 8 })
    kit.tube([foot, top + 1.7, back], [x, top + 0.04, back], 0.04, 0.04, steel, { sides: 6 })
    kit.tube([foot, top - 1.5, back], [x - 0.9, top - 0.03, back], 0.05, 0.05, steel, { sides: 6 })
    for (let i = 0; i < 6; i++) kit.tube([x, top, back + i * 0.45], [x, top, back + (i + 1) * 0.45], 0.075, 0.075, i % 2 ? 0xfff4dc : theme.accents[0], { sides: 10 })
    kit.ball(x, top, back + 2.78, 0.14, 0.14, 0.1, 0xf0c23c, { detail: 10 })
    const tail = [[0, 0], [-0.55, 0.05], [-1.1, -0.02], [-1.7, 0.08], [-2.3, 0]] as const
    for (let i = 0; i < 4; i++) {
      const [ax, ay] = tail[i], [bx, by] = tail[i + 1], tone = i % 2 ? theme.accents[0] : shade(theme.accents[0], -0.12)
      const taper = (t: number) => 0.62 * (1 - t / 5.4)
      kit.poly([[foot + ax, top + 1.9 + ay - taper(i)], [foot + ax, top + 1.9 + ay + taper(i)], [foot + bx, top + 1.9 + by + taper(i + 1)], [foot + bx, top + 1.9 + by - taper(i + 1)]], back + 0.02, tone)
      kit.stroke(foot + ax, top + 1.9 + ay + taper(i), foot + bx, top + 1.9 + by + taper(i + 1), back + 0.03, 0.05)
      kit.stroke(foot + ax, top + 1.9 + ay - taper(i), foot + bx, top + 1.9 + by - taper(i + 1), back + 0.03, 0.05)
    }
    halos.add(x, top, 1, 3.6, 3.6, 0xf0c23c, 0.4)
  }

  // El origen queda en la polea, para que la carga se balancee desde arriba.
  private crane() {
    const { at, y, stretch: k } = this.stunt, { theme, mesh } = this.tools, kit = new Kit(), top = 9.5, x0 = 2.3 * k, x1 = 8.1 * k, mid = (x0 + x1) / 2
    const a = x0 - mid, b = x1 - mid, deck = 1.5 - top, steel = 0xd9a032, z = -1.15
    for (const [y0, y1, d] of [[deck - 0.1, deck, 0.42], [deck - 0.42, deck - 0.1, 0.09], [deck - 0.52, deck - 0.42, 0.42]]) kit.box(a, b, y0, y1, z - d, z + d, { front: steel, top: shade(steel, 0.25), side: shade(steel, -0.3), bottom: shade(steel, -0.45) }, { ink: 1.2 })
    for (let x = a + 0.35; x < b; x += 0.9) kit.panel(x, x + 0.42, deck - 0.1, deck, z + 0.425, theme.ink)
    for (const x of [a + 0.5, b - 0.5]) for (const s of [-0.34, 0.34]) kit.tube([x, deck, z + s], [0, deck + 4.4, z], 0.028, 0.028, theme.ink, { sides: 4 })
    kit.box(-0.3, 0.3, deck + 4.4, deck + 5.2, z - 0.22, z + 0.22, { front: theme.accents[0], top: shade(theme.accents[0], 0.3) })
    kit.ball(0, deck + 4.8, z + 0.24, 0.17, 0.17, 0.08, 0xf0c23c, { detail: 10 })
    kit.tube([0, deck + 5.2, z], [0, 9, z], 0.04, 0.04, theme.ink, { sides: 4 })
    for (const dy of [0, 1.1]) kit.box(-13, 3, 8.6 + dy, 8.75 + dy, z - 0.35, z + 0.35, { front: steel, bottom: shade(steel, -0.4) })
    for (let x = -13; x < 2.6; x += 1.1) kit.tube([x, 8.7, z + 0.3], [x + 0.55, 9.75, z + 0.3], 0.05, 0.05, steel, { sides: 4 }), kit.tube([x + 0.55, 9.75, z + 0.3], [x + 1.1, 8.7, z + 0.3], 0.05, 0.05, steel, { sides: 4 })
    const group = mesh(kit)
    group.position.set(at + mid, y + top, 0)
    return group
  }

  private drone(index: number): Drone {
    const { theme, mesh, art } = this.tools, { at, y, stretch: k } = this.stunt, kit = new Kit(), prints = new Prints(), shell = index ? shade(theme.accents[1], -0.1) : 0xfff4dc, dark = theme.ink
    kit.tube([0, 0, -0.42], [0, 0, 0.42], 0.05, 0.05, theme.accents[0], { sides: 8 })
    for (const z of [-0.36, 0.36]) kit.tube([0, 0, z], [0, 0.46, z * 0.6], 0.035, 0.035, dark, { sides: 5 })
    kit.box(-0.44, 0.44, 0.42, 0.72, -0.34, 0.34, { front: shell, top: shade(shell, 0.2), side: shade(shell, -0.2), bottom: shade(shell, -0.4) }, { ink: 1.2 })
    for (const s of [-1, 1]) for (const z of [-0.62, 0.62]) {
      kit.tube([s * 0.3, 0.6, z * 0.4], [s * 0.86, 0.74, z], 0.05, 0.04, dark, { sides: 5 })
      kit.tube([s * 0.86, 0.7, z], [s * 0.86, 0.92, z], 0.075, 0.06, theme.accents[0], { sides: 8 })
      kit.tube([s * 0.86, 0.93, z], [s * 0.86, 0.95, z], 0.44, 0.44, 0xd3dadb, { sides: 16, ink: 0.6 })
    }
    for (const x of [-0.2, 0.2]) kit.ball(x, 0.58, 0.35, 0.09, 0.1, 0.04, dark, { detail: 8 }), kit.ball(x + 0.03, 0.6, 0.385, 0.03, 0.035, 0.02, 0xffffff, { detail: 6, glow: 1 })
    kit.box(-0.5, 0.5, 0.72, 0.92, -0.42, 0.42, { front: 0xd9b27c, top: 0xe8c896, side: 0xb98f5b }, { ink: 1 })
    if (art.pizza) prints.flat(art.pizza, 0, 0.82, 0.43, 0.72, 0.18)
    const group = mesh(kit)
    group.add(this.words(prints))
    this.group.add(group)
    return { group, loose: -1, home: new THREE.Vector3(at + 2.7 * k - index * 0.5, y + 1.3 + HANG + (index ? 0.7 + index * 0.55 : 0), index ? -1.1 - index * 0.9 : 0) }
  }

  reset(player: number) {
    this.pushed = -1
    const gone = player > this.stunt.at
    for (const d of this.drones) {
      d.loose = -1
      d.group.visible = !gone
      d.group.position.copy(d.home)
      d.group.rotation.set(0, 0, 0)
    }
    if (this.load) this.load.rotation.z = 0
  }

  update(dt: number, player: number, riders: Rider[]) {
    const { stunt, group } = this
    group.visible = player > stunt.from - 60 && player < stunt.x1 + 40
    if (!group.visible) return
    this.clock += dt
    const [lift, ride] = PARTS[stunt.id], aboard = (r?: Rider) => !!r && r.stunt === stunt && r.time >= lift && r.time < lift + ride
    if (this.load) {
      const { load } = this, base = stunt.y + 9.5, rider = riders.find(aboard)
      if (rider) this.pushed = 0
      else if (this.pushed >= 0) this.pushed += dt
      const after = this.pushed < 0 ? 0 : Math.exp(-this.pushed * 1.5) * Math.sin(this.pushed * 5)
      load.position.y = base + (rider ? locate(stunt, rider.time).y - stunt.y - 1.5 : -after * 0.12)
      load.rotation.z = Math.sin(this.clock * 0.9) * 0.008 + after * 0.05
    }
    this.drones.forEach((d, i) => {
      const rider = riders[i], t = this.clock + i * 1.7
      if (aboard(rider)) {
        d.loose = 0
        d.group.position.set(rider.x + 0.04, rider.y + HANG, rider.z)
        d.group.rotation.set(0, 0, -0.16 + Math.sin(t * 9) * 0.05)
      } else if (d.loose >= 0) {
        d.loose += dt
        d.group.position.x += dt * (9 + d.loose * 4)
        d.group.position.y += dt * (3 + d.loose * 9)
        d.group.rotation.z = -0.35
        d.group.visible = d.loose < 2.4
      } else {
        const lean = rider?.stunt === stunt && rider.time < lift ? rider.time / lift : 0
        d.group.position.set(d.home.x, d.home.y + Math.sin(t * 2.6) * 0.1 * (1 - lean), d.home.z * (1 - lean) + (rider?.z ?? 0) * lean)
        d.group.rotation.set(0, Math.sin(t * 1.1) * 0.2, Math.sin(t * 1.9) * 0.06)
        d.group.visible = i === 0 || Math.abs(player - stunt.at) < 60
      }
    })
  }
}
