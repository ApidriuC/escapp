import * as THREE from 'three'
import type { Level, Roof, Solid } from '../../sim/level'
import { inkMaterial, outlineMaterial } from '../ink'
import { Atlas, css, fitText, Halos, Prints, printMaterial, type Region } from './atlas'
import { Kit, mixHex, shade } from './kit'
import { bubble } from './bubble'
import { bigPizza, billboard, nextSign, obstacle, pizzaBoxes, PROPS, type Scene } from './props'
import { createRandom, type Random } from './random'
import { office, shadeAt } from './rooms'
import { Debris } from './debris'
import { Gear, type Rider } from './gear'
import { drawError, ERRORS, popup } from './popup'
import { icon, lettering, paintBoard, paintKanban, paintPoster, paintSign, paintTall } from './signage'
import { Skyline } from './skyline'
import type { Theme } from './themes'

const FRONT = 2.2, BACK = -7, DEEP = 46
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const outBack = (t: number) => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2

// Compartidos por todas las ciudades: así cambiar de nivel no obliga a compilar los programas otra vez.
export const FILL = inkMaterial({ glow: true, rim: 0.12, from: 0.72 })
export const LINE = outlineMaterial(1)
let PRINT: THREE.ShaderMaterial
const GLASS = new THREE.MeshBasicMaterial({ color: 0xdbeaea, transparent: true, opacity: 0.34, side: THREE.DoubleSide, depthWrite: false })

const SPOT = new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2), SHADE = new THREE.MeshBasicMaterial({ color: 0x14100f, transparent: true, opacity: 0.34, depthWrite: false })
const FLIGHT = 0.85, APEX = 0.7

export interface Impact { kind: 'dust' | 'glass' | 'slab' | 'thud' | 'globo'; x: number; y: number; size: number }

interface Building {
  roof: Roof
  group: THREE.Group
  rise: { from: number; t: number } | null
  chunk: { mesh: THREE.Group; t: number } | null
  slabs: { mesh: THREE.InstancedMesh; count: number; width: number; touched: number[]; fallen: Float32Array } | null
  cloth: THREE.Mesh | null
  bounce: number
}

interface Thrown { solid: Solid; group: THREE.Group; badge?: THREE.Mesh; spot?: THREE.Mesh; t: number; hit: number; from: THREE.Vector3; landed: boolean; high: boolean; arc: number }

export class City {
  readonly group = new THREE.Group()
  readonly buildings: Building[] = []
  readonly thrown = new Map<Solid, Thrown>()
  readonly coffees: THREE.Group[] = []
  readonly bugs: THREE.Group[] = []
  readonly commits: { group: THREE.Group; lamp: THREE.Mesh; t: number }[] = []
  readonly panes: { mesh: THREE.Mesh; teeth: THREE.Mesh; x: number; y: number; high: number; broken: boolean }[] = []
  readonly gear: Gear[] = []
  riders: Rider[] = []
  impacts: Impact[] = []
  readonly fill = FILL
  readonly line = LINE
  readonly atlas = new Atlas(2048, 3072)
  private readonly print: THREE.ShaderMaterial
  readonly skyline: Skyline
  readonly debris: Debris
  private readonly glass = GLASS
  private readonly scene: Omit<Scene, 'kit' | 'prints' | 'halos'>
  private readonly art: Record<string, Region> = {}
  private readonly shadowTone: (roof: number) => number
  private clock = 0

  constructor(readonly level: Level, readonly theme: Theme, seed: number) {
    const rng = createRandom(seed)
    PRINT ??= printMaterial(this.atlas)
    PRINT.uniforms.uMap.value = this.atlas.texture
    this.print = PRINT
    this.shadowTone = (roof) => mixHex(roof, theme.depth, 0.62)
    const signs = theme.signs.map((spec, i) => {
      const color = theme.accents[i % theme.accents.length], accent = theme.accents[(i + 2) % theme.accents.length], tall = i % 3 === 2
      const w = tall ? 150 : 660, h = tall ? 170 + spec.text.length * 82 : 236
      return { color, tall, region: this.atlas.draw(w, h, (ctx) => (tall ? paintTall : paintSign)(ctx, spec, w, h, color, accent, i + 5)) }
    })
    this.drawArt()
    this.scene = { rng, theme, ink: theme.ink, signs, art: this.art }

    const roofs = level.roofs
    const height = (x: number) => {
      const i = roofs.findIndex((r) => r.x1 > x)
      return i < 0 ? roofs.at(-1)!.y : roofs[i].y
    }
    this.skyline = new Skyline(theme, roofs[0].x0 - 30, roofs.at(-1)!.x1 + 130, height, seed + 9)
    this.debris = new Debris(level, theme, seed + 31)
    this.group.add(this.skyline.group, this.debris.group)
    this.pools()
    roofs.forEach((roof, i) => this.raise(roof, i))
    this.wires()
    for (const solid of [...level.blocks, ...level.beams]) if (solid.thrown) this.prepare(solid)
    level.coffees.forEach((c) => this.coffees.push(this.cup(c.x, c.y)))
    level.commits.forEach((x) => this.commits.push(this.checkpoint(x, height(x))))
    level.bugs.forEach((b, i) => this.bugs.push(this.popup(b.x, b.y, i)))
    for (const stunt of level.stunts) {
      const next = roofs.find((r) => r.x0 > stunt.at)!
      const gear = new Gear(stunt, next, { mesh: (kit) => this.mesh(kit), print: this.print, atlas: this.atlas, theme, art: this.art })
      this.gear.push(gear)
      this.group.add(gear.group)
    }
  }

  private drawArt() {
    const { art, atlas, theme } = this
    const poster = (name: string, w: number, h: number, paint: (ctx: CanvasRenderingContext2D) => void) => (art[name] = atlas.draw(w, h, paint))
    poster('cabeza', 420, 200, (ctx) => {
      ctx.fillStyle = css(theme.hazard[0])
      ctx.fillRect(0, 0, 420, 200)
      icon(ctx, 'mano', 78, 104, 128, -0.1)
      ;['¡OJO CON', 'LA CABEZA!'].forEach((t, i) => lettering(ctx, t, 278, 66 + i * 70, { font: '"Luckiest Guy"', size: 48, fill: 0xfff4dc, side: 0x8f2b25, tilt: -0.03, jump: 0.04 }))
    })
    poster('pizza', 300, 74, (ctx) => lettering(ctx, 'Pizza', 150, 35, { font: 'Lobster', size: 60, fill: 0xd0453a, side: 0x7d2530, depth: 0.08 }))
    poster('abierto', 420, 200, (ctx) => paintSign(ctx, { text: '24/7', tag: 'Abierto hasta que renuncies', icon: 'reloj', font: 'Bungee', look: 'rayos' }, 420, 200, theme.accents[1], theme.accents[0], 9))
    poster('tablero', 420, 200, (ctx) => {
      ctx.strokeStyle = '#3f62a0'
      ctx.lineWidth = 7
      ctx.lineJoin = 'round'
      ctx.beginPath()
      ctx.moveTo(40, 40)
      ctx.lineTo(40, 165)
      ctx.lineTo(210, 165)
      ctx.stroke()
      ctx.strokeStyle = '#c93f35'
      ctx.beginPath()
      ;[[46, 60], [90, 84], [124, 74], [160, 128], [205, 158]].forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
      ctx.stroke()
      icon(ctx, 'cara', 205, 48, 62, 0.2)
      ;['MORAL DEL', 'EQUIPO'].forEach((t, i) => lettering(ctx, t, 318, 92 + i * 46, { font: '"Luckiest Guy"', size: 38, fill: 0xe0574a, side: 0x5d2420, tilt: -0.03, jump: 0.04 }))
    })
    poster('kanban', 420, 200, (ctx) => paintKanban(ctx, 420, 200))
    theme.posters.forEach((spec, i) => poster(`afiche${i}`, 250, 330, (ctx) => paintPoster(ctx, spec, 250, 330, [theme.accents[2], theme.prop[0], theme.accents[1], 0xf3e4c4][i % 4], [0xf3e4c4, theme.accents[2], 0xf3e4c4, theme.prop[0]][i % 4], i)))
    poster('reunion', 620, 232, (ctx) => paintBoard(ctx, theme.slide[0], theme.slide[1], 620, 232, shade(theme.accents[1], -0.35), 0xfff4dc, null, '"Luckiest Guy"'))
    poster('menu', 420, 210, (ctx) => paintBoard(ctx, 'TINTO, TINTO U OTRO TINTO', 'Azúcar: consultar presupuesto', 420, 210, 0x2f3b36, 0xf6dc9a, 'taza', 'Righteous'))
    poster('bugs', 420, 258, (ctx) => paintBoard(ctx, 'BUGS ABIERTOS: 1.024', 'Cerrados hoy: 0', 420, 258, 0x27424a, 0xc9dc8a, 'bug', 'Bungee'))
    poster('logo', 660, 190, (ctx) => paintSign(ctx, { text: 'ACME DE TODO', tag: 'Sociedad Anónima y Cansada', icon: 'corazon', font: '"Alfa Slab One"', look: 'cinta' }, 660, 190, theme.accents[0], theme.accents[2], 2))
    theme.graffiti.forEach((text, i) => poster(`muro${i}`, 340, 210, (ctx) => {
      ctx.translate(170, 105)
      ctx.rotate(-0.07)
      const rows = text.split('\n'), font = (['"Luckiest Guy"', 'Lobster', 'Bungee'] as const)[i % 3]
      let size = Math.min(110, 160 / rows.length)
      ctx.font = `${size}px ${font}`
      size *= Math.min(1, 270 / Math.max(...rows.map((r) => ctx.measureText(r).width)))
      rows.forEach((row, k) => lettering(ctx, row, 0, (k - (rows.length - 1) / 2) * size * 1.1, { font, size, fill: [0xfff4dc, theme.accents[2]][(i + k) % 2], side: shade(theme.accents[i % 2], -0.2), depth: 0.18, jump: 0.05 }))
    }))
    poster('sol', 200, 300, (ctx) => paintPoster(ctx, { text: 'SE BUSCA SENIOR JUNIOR', note: '15 años de experiencia', icon: 'ojo' }, 200, 300, 0xf3e4c4, theme.accents[0], 0))
  }

  private mesh(kit: Kit) {
    const geometry = kit.build(), group = new THREE.Group()
    group.add(new THREE.Mesh(geometry, this.fill), new THREE.Mesh(geometry, this.line))
    return group
  }

  private raise(roof: Roof, index: number) {
    const { level, theme } = this, { rng } = this.scene
    const s: Scene = { ...this.scene, kit: new Kit(), prints: new Prints(), halos: new Halos(this.theme.glow) }
    const { kit, prints, halos } = s
    const wall = theme.walls[(index * 5 + 1) % theme.walls.length], top = theme.roofs[(index * 5 + 1) % theme.roofs.length], trim = theme.trims[index % theme.trims.length]
    const { x0, x1, y } = roof, w = x1 - x0, shadow = this.shadowTone(top)
    const building: Building = { roof, group: new THREE.Group(), rise: null, chunk: null, slabs: null, cloth: null, bounce: 0 }
    const before = this.level.roofs[index - 1], joined = before && Math.abs(before.x1 - x0) < 0.02

    if (roof.kind === 'awning') this.awning(building, s)
    else {
      const crumble = roof.kind === 'crumble', base = crumble ? y - 0.42 : y
      kit.box(x0, x1, y - DEEP, base, BACK, FRONT, { front: wall, top: crumble ? shade(wall, -0.45) : top, side: shade(wall, -0.18) }, { ink: 1.4, skip: 'bk' })
      if (!crumble) {
        kit.box(x0 - 0.12, x1 + 0.12, y - 0.42, y - 0.02, FRONT, FRONT + 0.22, { front: trim, top: shade(trim, 0.3) }, { ink: 1.1 })
        kit.panel(x0, x1, y - 0.62, y - 0.42, FRONT + 0.004, shade(wall, -0.45))
        for (let x = x0 + 2.2; x < x1 - 0.6; x += 2.8) kit.floor([[x, FRONT], [x + 0.045, FRONT], [x + 0.045, BACK], [x, BACK]], y + 0.006, shade(top, -0.16))
        kit.floor([[x0, -3.4], [x1, -3.4], [x1, -3.46], [x0, -3.46]], y + 0.006, shade(top, -0.16))
        if (!joined) kit.floor([[x0, FRONT], [x0 + 0.3, FRONT], [x0 + 0.3, BACK], [x0, BACK]], y + 0.008, theme.hazard[0], 0.5)
        kit.floor([[x1 - 0.3, FRONT], [x1, FRONT], [x1, BACK], [x1 - 0.3, BACK]], y + 0.008, theme.hazard[0], 0.5)
        kit.box(x0, x1, y, y + 0.55, BACK, BACK + 0.25, { front: shade(top, -0.2), top: shade(top, 0.25) })
      }
      this.facade(s, roof, wall, index)
      if (roof.kind === 'interior') this.interior(building, s, roof, wall, index)
      else if (!crumble) this.furnish(s, roof, shadow, index)
      if (crumble) this.slabs(building, s, roof, top)
      if (theme.rain && roof.kind === 'roof') {
        for (let i = 0; i < w / 5; i++) halos.floor(x0 + rng.range(1, w - 1), y + 0.02, rng.range(-4, 1.4), rng.range(2.2, 4.6), rng.range(0.7, 1.7), rng.pick(theme.accents), 0.3, 0)
      }
    }
    const inside = roof.kind === 'interior', tone = (x: number) => (inside ? shadeAt(theme, roof, x) : shadow), high = inside ? this.ceiling(index) : y
    for (const b of level.blocks) if (!b.thrown && b.x0 >= x0 && b.x0 < x1) obstacle(s, b, y, 'block', tone(b.x0), high)
    for (const b of level.beams) if (!b.thrown && b.x0 >= x0 && b.x0 < x1) obstacle(s, b, y, 'beam', tone(b.x0), high)
    if (roof.change) this.sticky(building, roof)

    building.group.add(...this.mesh(kit).children)
    const words = new THREE.Mesh(prints.build(), this.print)
    words.renderOrder = 4
    building.group.add(words, halos.mesh())
    if (roof.change) building.group.position.y = roof.change.y - roof.y
    this.buildings.push(building)
    this.group.add(building.group)
  }

  private facade(s: Scene, roof: Roof, wall: number, index: number) {
    const { kit, prints, halos, rng, theme, ink } = s, { x0, x1, y } = roof, w = x1 - x0
    const taken: [number, number, number, number][] = []
    const free = (a: number, b: number, c: number, d: number) => taken.every(([p, q, r, t]) => b < p || a > q || d < r || c > t)

    if (w > 12) {
      const tall = nextSign(s, true), wide = nextSign(s, false)
      const h = rng.range(5.5, 7), tw = h * tall.region.aspect, tx = index % 2 ? x0 + 1.4 : x1 - 1.4 - tw, ty = y - 1.5 - h
      kit.box(tx, tx + tw, ty, ty + h, FRONT, FRONT + 0.34, { front: shade(theme.depth, -0.4), side: tall.color }, {})
      const phase = 0.05 + rng.next() * 0.9
      prints.flat(tall.region, tx + tw / 2, ty + h / 2, FRONT + 0.37, tw, h, phase)
      halos.add(tx + tw / 2, ty + h / 2, FRONT + 0.6, tw * 5, h * 1.7, tall.color, 0.42, phase)
      taken.push([tx - 0.3, tx + tw + 0.3, ty - 0.3, ty + h + 0.3])
      if (w > 20) {
        const sw = rng.range(4.4, 6), sh = sw / wide.region.aspect, sx = x0 + w * rng.range(0.3, 0.55), sy = y - 3.4 - sh - rng.range(0, 1.6)
        kit.box(sx, sx + sw, sy, sy + sh, FRONT, FRONT + 0.26, { front: shade(theme.depth, -0.4), side: wide.color })
        const p = 0.05 + rng.next() * 0.9
        prints.flat(wide.region, sx + sw / 2, sy + sh / 2, FRONT + 0.29, sw, sh, p)
        halos.add(sx + sw / 2, sy + sh / 2, FRONT + 0.5, sw * 2, sh * 3.2, wide.color, 0.4, p)
        taken.push([sx - 0.2, sx + sw + 0.2, sy - 0.2, sy + sh + 0.2])
      }
      const gx = x0 + w * rng.range(0.08, 0.3) + (index % 2 ? 3 : 0), gy = y - rng.range(2.6, 5), size = rng.range(2.6, 3.6)
      if (free(gx - 0.2, gx + size + 0.2, gy - size * 0.6, gy)) {
        prints.flat(s.art[`muro${rng.int(0, theme.graffiti.length - 1)}`], gx + size / 2, gy - size * 0.31, FRONT + 0.02, size, size * 0.62)
        taken.push([gx, gx + size, gy - size * 0.62, gy])
      }
    }

    const cell = rng.range(2.3, 2.9), count = Math.max(1, Math.floor((w - 1) / cell)), margin = (w - count * cell) / 2
    const dark = shade(wall, -0.38), pane = theme.windowsDark, style = rng.int(0, 2)
    for (let r = 0; r < 8; r++) {
      const wy = y - 1.5 - (r + 1) * 3 + 0.5
      if (r % 3 === 1) kit.panel(x0, x1, wy - 0.72, wy - 0.6, FRONT + 0.004, dark)
      for (let c = 0; c < count; c++) {
        const cx = x0 + margin + (c + 0.5) * cell, ww = style === 1 ? 0.55 : 0.68, hh = style === 2 ? 1.6 : 1.4
        if (!free(cx - ww - 0.1, cx + ww + 0.1, wy - 0.1, wy + hh + 0.1)) continue
        const lit = rng.chance(0.38), glass = lit ? rng.pick(theme.windowsLit) : pane
        kit.panel(cx - ww - 0.07, cx + ww + 0.07, wy - 0.07, wy + hh + 0.07, FRONT + 0.006, ink)
        kit.panel(cx - ww, cx + ww, wy, wy + hh, FRONT + 0.01, glass, lit ? 1 : 0.35)
        if (lit) this.tenant(kit, rng, cx, wy, ww, hh, glass, ink)
        else kit.poly([[cx - ww * 0.7, wy + hh * 0.2], [cx - ww * 0.35, wy + hh * 0.2], [cx + ww * 0.45, wy + hh * 0.92], [cx + ww * 0.1, wy + hh * 0.92]], FRONT + 0.014, shade(pane, 0.18), 0.35)
        if (style !== 1) kit.panel(cx - 0.025, cx + 0.025, wy, wy + hh, FRONT + 0.02, ink)
        kit.panel(cx - ww, cx + ww, wy + hh * 0.62, wy + hh * 0.62 + 0.05, FRONT + 0.02, ink)
        kit.box(cx - ww - 0.16, cx + ww + 0.16, wy - 0.2, wy - 0.07, FRONT, FRONT + 0.16, shade(wall, 0.26), { ink: 0.7 })
        if (rng.chance(0.13)) {
          kit.box(cx - 0.5, cx + 0.5, wy - 0.86, wy - 0.24, FRONT, FRONT + 0.5, shade(theme.prop[1], -0.18), { ink: 0.8 })
          for (let k = 0; k < 4; k++) kit.panel(cx - 0.4, cx + 0.4, wy - 0.76 + k * 0.13, wy - 0.71 + k * 0.13, FRONT + 0.51, shade(theme.prop[1], -0.6))
        }
      }
    }
    for (let i = 0; i < w / 7; i++) this.bricks(kit, rng, x0 + rng.range(0.6, w - 2.4), y - rng.range(1, 16), wall)
    if (w > 9) {
      const px = index % 2 ? x1 - 0.55 : x0 + 0.55
      kit.tube([px, y - 0.6, FRONT + 0.16], [px, y - DEEP, FRONT + 0.16], 0.11, 0.11, shade(wall, -0.3), { sides: 6, caps: false })
    }
  }

  private tenant(kit: Kit, rng: Scene['rng'], x: number, y: number, w: number, h: number, light: number, ink: number) {
    const kind = rng.int(0, 5), tone = mixHex(light, ink, 0.62), z = FRONT + 0.014
    if (kind === 0) {
      const at = x + rng.range(-0.25, 0.25)
      kit.poly([[at - 0.26, y], [at + 0.26, y], [at + 0.2, y + h * 0.42], [at - 0.2, y + h * 0.42]], z, tone, 0.7)
      kit.poly(Array.from({ length: 10 }, (_, i) => [at + Math.cos(i * 0.628) * 0.15, y + h * 0.54 + Math.sin(i * 0.628) * 0.17]), z, tone, 0.7)
    }
    if (kind === 1 || kind === 2) for (let i = 0; i < (kind === 1 ? 5 : 9); i++) kit.panel(x - w, x + w, y + h - 0.09 - i * 0.13, y + h - 0.045 - i * 0.13, z, mixHex(light, ink, 0.35), 0.9)
    if (kind === 3) kit.poly([[x - w, y + h], [x - w, y], [x - w * 0.55, y], [x - w * 0.7, y + h * 0.5], [x - w * 0.2, y + h]], z, mixHex(light, 0xc2453c, 0.4), 0.9)
  }

  private bricks(kit: Kit, rng: Scene['rng'], x: number, y: number, wall: number) {
    const tone = shade(wall, rng.chance(0.5) ? -0.24 : 0.16)
    for (let i = 0; i < 6; i++) {
      const a = x + (i % 3) * 0.52 + (i > 2 ? 0.26 : 0), b = y - Math.floor(i / 3) * 0.24
      if (rng.chance(0.75)) kit.panel(a, a + 0.44, b, b + 0.17, FRONT + 0.004, tone)
    }
  }

  private furnish(s: Scene, roof: Roof, shadow: number, index: number) {
    const { rng } = s, busy = [...this.level.beams].filter((b) => b.x0 > roof.x0 && b.x0 < roof.x1)
    const moods: Record<string, string[]> = {
      th: ['garland', 'patio', 'hut', 'vents', 'tank', 'laundry', 'antenna'],
      po: ['hut', 'vents', 'antenna', 'dish', 'laundry', 'tank', 'garland'],
      qa: ['servers', 'solar', 'dish', 'antenna', 'vents', 'servers', 'tank'],
    }
    const names = moods[this.level.team]
    let x = roof.x0 + rng.range(1.2, 2.4), i = index * 3
    while (x < roof.x1 - 3.4) {
      const z = rng.range(-5.6, -4)
      const blocked = busy.some((b) => x < b.x1 + 1 && x + 4 > b.x0 - 1)
      if (!blocked && roof.x1 - x > 9.5 && rng.chance(0.3)) x += billboard(s, x, roof.y, z - 0.6, shadow)
      else {
        const name = names[i++ % names.length]
        const wide = ['garland', 'laundry'].includes(name)
        if (wide && roof.x1 - x < 7.5) x += 0.5
        else x += PROPS[name](s, x + (name === 'tank' ? 1.2 : 0.2), roof.y, z, shadow)
      }
      x += rng.range(0.8, 3)
    }
  }

  // Los pisos de oficina seguidos comparten techo, a la altura del más alto.
  private ceiling(index: number) {
    const { roofs } = this.level
    let a = index, b = index
    while (roofs[a - 1]?.kind === 'interior' && Math.abs(roofs[a - 1].x1 - roofs[a].x0) < 0.02) a--
    while (roofs[b + 1]?.kind === 'interior' && Math.abs(roofs[b + 1].x0 - roofs[b].x1) < 0.02) b++
    return Math.max(...roofs.slice(a, b + 1).map((r) => r.y)) + 4.1
  }

  private interior(building: Building, s: Scene, roof: Roof, wall: number, index: number) {
    const { kit, rng, theme, ink } = s, { x0, x1, y } = roof, { roofs } = this.level, top = this.ceiling(index), w = x1 - x0
    office(s, roof, top)
    kit.box(x0, x1, top, top + 9, BACK, FRONT, { front: wall, top: shade(wall, 0.4), side: shade(wall, -0.18), bottom: shade(wall, 0.2) }, { ink: 1.4 })
    kit.box(x0 - 0.1, x1 + 0.1, top - 0.12, top + 0.26, FRONT - 0.1, FRONT + 0.2, { front: theme.trims[1] }, { ink: 1.1 })
    for (let c = 0; c < Math.floor(w / 3); c++)
      for (let r = 0; r < 2; r++) {
        const cx = x0 + 1.5 + c * 3, wy = top + 1.3 + r * 3.6, lit = rng.chance(0.5), glass = lit ? rng.pick(theme.windowsLit) : theme.windowsDark
        kit.panel(cx - 0.8, cx + 0.8, wy - 0.07, wy + 1.8, FRONT + 0.006, ink)
        kit.panel(cx - 0.72, cx + 0.72, wy, wy + 1.72, FRONT + 0.01, glass, lit ? 1 : 0.3)
        if (lit) this.tenant(kit, rng, cx, wy, 0.72, 1.72, glass, ink)
      }
    const pane = (x: number, high: number, back: number, front: number) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.06, high, front - back), this.glass)
      mesh.position.set(x, y + high / 2, (front + back) / 2)
      mesh.renderOrder = 7
      const teeth = this.jagged(x, y, Math.min(high, 3.9), back, front, rng)
      this.panes.push({ mesh, teeth, x, y: y + Math.min(high, 3.6) / 2, high: Math.min(high, 3.9), broken: false })
      building.group.add(mesh, teeth)
    }
    const next = roofs[index + 1], before = roofs[index - 1]
    for (const x of [x0, x1]) {
      const near = x === x0 ? before : next
      if (near && Math.abs((x === x0 ? near.x1 : near.x0) - x) < 0.02) continue
      pane(x, top - y - 0.2, BACK, FRONT)
      kit.box(x - 0.09, x + 0.09, y, y + 0.09, BACK, FRONT, theme.trims[1], { ink: 0.8 })
      kit.box(x - 0.09, x + 0.09, y, top, BACK + 0.2, BACK + 0.4, theme.trims[1], { ink: 0.8 })
    }
    for (const room of roof.rooms!.slice(1)) if (room.glass) pane(room.x0, 3.4, -1.7, 1.8)
  }

  private slabs(building: Building, s: Scene, roof: Roof, top: number) {
    const { theme } = s, w = roof.x1 - roof.x0, count = Math.round(w / 1.5), width = w / count, kit = new Kit()
    kit.box(-width / 2 + 0.03, width / 2 - 0.03, -0.42, 0, BACK, FRONT, { front: mixHex(top, theme.hazard[0], 0.35), top: mixHex(top, theme.hazard[0], 0.16), side: shade(top, -0.35) }, { ink: 1.1 })
    kit.stroke(-width * 0.3, -0.06, -width * 0.05, -0.26, FRONT + 0.01, 0.05, theme.ink)
    kit.stroke(-width * 0.05, -0.26, width * 0.12, -0.18, FRONT + 0.01, 0.045, theme.ink)
    kit.stroke(width * 0.12, -0.18, width * 0.3, -0.4, FRONT + 0.01, 0.04, theme.ink)
    kit.floor([[-width * 0.3, FRONT], [-width * 0.24, FRONT], [width * 0.1, -1], [width * 0.02, -1]], 0.008, shade(top, -0.45))
    const geometry = kit.build()
    const mesh = new THREE.InstancedMesh(geometry, this.fill, count), line = new THREE.InstancedMesh(geometry, this.line, count)
    line.instanceMatrix = mesh.instanceMatrix
    mesh.frustumCulled = line.frustumCulled = false
    building.slabs = { mesh, count, width, touched: Array(count).fill(-1), fallen: new Float32Array(count) }
    building.group.add(mesh, line)
    this.layout(building, 0, 0)
  }

  private layout(building: Building, dt: number, last: number) {
    const slabs = building.slabs!, { roof } = building, m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler()
    for (let i = 0; i < slabs.count; i++) {
      const x = roof.x0 + (i + 0.5) * slabs.width, touched = slabs.touched[i]
      let y = roof.y, tilt = 0
      if (touched >= 0) {
        if (last > x + 1.2 && slabs.fallen[i] === 0) {
          slabs.fallen[i] = 0.0001
          this.impacts.push({ kind: 'slab', x, y: roof.y, size: 1 })
        }
        if (slabs.fallen[i] > 0) slabs.fallen[i] += dt
        const f = slabs.fallen[i]
        y -= 13 * f * f + (f === 0 ? 0.05 + Math.sin(this.clock * 60 + i) * 0.018 : 0)
        tilt = f * (i % 2 ? 0.9 : -0.7)
      }
      slabs.mesh.setMatrixAt(i, m.compose(new THREE.Vector3(x, y, 0), q.setFromEuler(e.set(tilt * 0.4, 0, tilt)), new THREE.Vector3(1, 1, 1)))
    }
    slabs.mesh.instanceMatrix.needsUpdate = true
  }

  private awning(building: Building, s: Scene) {
    const { kit, theme, ink } = s, { x0, x1, y } = building.roof, w = x1 - x0
    kit.box(x0 + 0.5, x1 - 0.5, y - DEEP, y - 2.4, BACK + 1, FRONT - 0.6, { front: theme.walls[2], top: theme.roofs[2] }, { ink: 1.3 })
    for (const x of [x0 + 0.3, x1 - 0.3]) for (const z of [FRONT - 0.2, -3]) kit.tube([x, y - 2.4, z], [x, y - 0.05, z], 0.07, 0.07, ink, { sides: 6 })
    const cloth = new Kit(), bands = 6
    for (let i = 0; i < bands; i++) {
      const a = x0 + (i / bands) * w, b = x0 + ((i + 1) / bands) * w, c = i % 2 ? 0xffffff : theme.accents[0]
      cloth.box(a, b, y - 0.14, y, -3.2, FRONT, { front: c, top: c, bottom: shade(c, -0.3) }, { ink: 0.9 })
      cloth.poly([[a, y - 0.14], [(a + b) / 2, y - 0.66], [b, y - 0.14]], FRONT, c)
      cloth.stroke(a, y - 0.14, (a + b) / 2, y - 0.66, FRONT + 0.01, 0.05)
      cloth.stroke((a + b) / 2, y - 0.66, b, y - 0.14, FRONT + 0.01, 0.05)
    }
    const group = this.mesh(cloth)
    building.cloth = group.children[0] as THREE.Mesh
    building.group.add(...group.children)
    s.halos.add((x0 + x1) / 2, y - 0.4, FRONT + 0.4, w * 1.8, 4, theme.accents[0], 0.24)
  }

  private wires() {
    const { theme, level } = this, kit = new Kit(), halos = new Halos(theme.glow)
    for (const z of level.zips) {
      const mast = (x: number, y: number, foot: number) => {
        kit.tube([x, foot, -1.5], [x, y + 0.5, -1.5], 0.13, 0.1, theme.obstacle, { sides: 8 })
        kit.tube([x, y + 0.05, -1.6], [x, y + 0.05, 0.1], 0.07, 0.07, theme.obstacle, { sides: 6 })
        kit.ball(x, y + 0.6, -1.5, 0.17, 0.17, 0.17, theme.accents[0], { glow: 1, detail: 8 })
        halos.add(x, y + 0.6, -1.3, 2.4, 2.4, theme.accents[0], 0.6)
      }
      mast(z.x0 - 0.3, z.y0, z.y0 - 3.1)
      const target = level.roofs.find((r) => r.x0 > z.x1)!, end = target.kind === 'interior' ? target.x0 : z.x1 + 2.6
      if (end !== target.x0) mast(end, z.y1 - 0.3, z.y1 - 2.9)
      kit.tube([z.x0 - 0.3, z.y0 + 0.02, 0], [end, z.y1 - 0.3, 0], 0.045, 0.045, theme.accents[2], { sides: 6, glow: 1 })
      halos.add((z.x0 + z.x1) / 2, (z.y0 + z.y1) / 2, 0.1, z.x1 - z.x0, 5, theme.accents[2], 0.12)
    }
    for (const b of level.bars) {
      for (const z of [-0.62, 0.62]) kit.tube([b.x, b.y, z], [b.x, b.y + 13, z], 0.03, 0.03, theme.ink, { sides: 4 })
      kit.tube([b.x, b.y, -0.75], [b.x, b.y, 0.75], 0.075, 0.075, theme.accents[2], { sides: 10, glow: 0.8 })
      kit.box(b.x - 9, b.x + 1.4, b.y + 12.4, b.y + 13.2, -1.1, -0.5, { front: theme.obstacle })
      kit.ball(b.x, b.y, 0.82, 0.15, 0.15, 0.1, theme.accents[0], { glow: 1, detail: 10 })
      halos.add(b.x, b.y, 0.95, 3.4, 3.4, theme.accents[2], 0.55)
    }
    if (kit.empty) return
    this.group.add(this.mesh(kit), halos.mesh())
  }

  private sticky(building: Building, roof: Roof) {
    const change = roof.change!, size = 3.6, x = roof.x0 + 3.2, y = roof.y - 3
    const region = this.atlas.draw(330, 330, (ctx, w, h) => {
      ctx.fillStyle = '#f0c23c'
      ctx.fillRect(0, 0, w, h)
      ctx.fillStyle = 'rgba(200, 120, 0, 0.22)'
      ctx.fillRect(0, 0, w, 46)
      const { size: font, rows } = fitText(ctx, change.text, w * 0.8, h * 0.62, '"Luckiest Guy"')
      rows.forEach((row, i) => lettering(ctx, row, w / 2, h * 0.56 + (i - (rows.length - 1) / 2) * font, { font: '"Luckiest Guy"', size: font, fill: 0xc8443a, side: 0x5d2420, jump: 0.05, tilt: -0.02 }))
    })
    const note = new THREE.Group(), own = new Kit()
    own.box(-size / 2, size / 2, -size / 2, size / 2, -0.04, 0.04, 0xf0c23c, { ink: 1.4 })
    note.add(...this.mesh(own).children)
    const print = new THREE.Mesh(new Prints().flat(region, 0, 0, 0.06, size, size).build(), this.print)
    print.renderOrder = 4
    note.add(print)
    note.position.set(x, y, FRONT + 0.5)
    note.rotation.z = -0.09
    note.visible = false
    note.name = 'nota'
    building.group.add(note)
    if (change.x0 < roof.x0) {
      const ledge = new Kit(), top = this.theme.roofs[2]
      ledge.box(change.x0, roof.x0, roof.y - 1.3, roof.y, BACK, FRONT, { front: this.theme.walls[1], top, side: shade(top, -0.4) }, { ink: 1.3 })
      const mesh = this.mesh(ledge)
      building.chunk = { mesh, t: -1 }
      this.group.add(mesh)
    }
  }

  private prepare(solid: Solid) {
    const high = this.level.beams.includes(solid)
    if (solid.skin === 'pizza') {
      const kit = new Kit(), prints = new Prints(), halos = new Halos()
      if (high) bigPizza(kit, halos)
      else pizzaBoxes(kit, prints, this.art.pizza)
      const group = this.mesh(kit), words = new THREE.Mesh(prints.build(), this.print)
      words.renderOrder = 4
      group.add(words, halos.mesh())
      group.visible = false
      this.group.add(group)
      this.thrown.set(solid, { solid, group, t: -1, hit: 9, from: new THREE.Vector3(), landed: false, high, arc: 3.6 })
      return
    }
    const { look, low: calm, high: loud } = this.theme.bubble
    const { group, badge } = bubble(solid.thrown!.text, look, solid.x1 - solid.x0, solid.y1 - solid.y0, high, high ? loud : calm, this.atlas, { fill: this.fill, line: this.line, print: this.print })
    const spot = new THREE.Mesh(SPOT, SHADE)
    group.visible = spot.visible = false
    this.group.add(group, spot)
    this.thrown.set(solid, { solid, group, badge, spot, t: -1, hit: 9, from: new THREE.Vector3(), landed: false, high, arc: 3.6 })
  }

  private cup(x: number, y: number) {
    const kit = new Kit(), halos = new Halos()
    kit.tube([0, -0.24, 0], [0, 0.2, 0], 0.135, 0.18, 0xffffff, { sides: 14 })
    kit.tube([0, -0.1, 0], [0, 0.09, 0], 0.158, 0.178, 0xe07b2e, { sides: 14, ink: 0.3 })
    kit.tube([0, 0.2, 0], [0, 0.27, 0], 0.2, 0.19, 0x3b2a26, { sides: 14 })
    kit.panel(-0.05, 0.05, -0.05, 0.04, 0.185, 0xf0c23c, 1)
    halos.add(0, 0, -0.1, 1.9, 1.9, 0xffc45e, 0.75)
    const group = this.mesh(kit)
    group.add(halos.mesh())
    group.position.set(x, y, 0)
    this.group.add(group)
    return group
  }

  private checkpoint(x: number, y: number) {
    const kit = new Kit(), { theme } = this
    kit.box(x - 0.09, x + 0.09, y, y + 3, -1.75, -1.6, shade(theme.obstacle, -0.4))
    kit.box(x - 0.35, x + 0.35, y, y + 0.12, -1.95, -1.4, shade(theme.obstacle, -0.2))
    const group = this.mesh(kit)
    const region = this.atlas.draw(300, 96, (ctx, w, h) => {
      ctx.fillStyle = css(theme.ink)
      ctx.beginPath()
      ctx.roundRect(3, 3, w - 6, h - 6, 24)
      ctx.fill()
      lettering(ctx, 'COMMIT', w / 2 - 3, h / 2 + 2, { font: 'Bungee', size: 50, fill: 0x94d6a8, side: 0x2c6a48 })
    })
    const plate = new THREE.Mesh(new Prints().flat(region, x, y + 3.2, -1.45, 2.3, 0.74).build(), this.print)
    plate.renderOrder = 5
    const halo = new Halos().add(x, y + 3.1, -1.3, 5.4, 4, 0x4caf78, 0.7).floor(x, y + 0.03, -0.4, 4.4, 3.4, 0x4caf78, 0.6).mesh()
    halo.visible = false
    group.add(plate, halo)
    this.group.add(group)
    return { group, lamp: halo, t: -1 }
  }

  private popup(x: number, y: number, index: number) {
    const name = `error${index % ERRORS.length}`, group = popup((kit) => this.mesh(kit), this.print, (this.art[name] ??= drawError(this.atlas, index)), index)
    group.position.set(x, y, 0)
    group.visible = false
    this.group.add(group)
    return group
  }

  throw(solid: Solid, x: number, y: number) {
    const it = this.thrown.get(solid)
    if (!it || it.t >= 0) return
    it.t = 0
    it.from.set(x, y + 1.6, 0.4)
    it.group.visible = true
    // Bajo techo se lanza con menos vuelo, para que no atraviese las lámparas.
    it.arc = this.level.roofs.some((r) => r.kind === 'interior' && solid.x0 > r.x0 && solid.x0 < r.x1) ? 0.9 : 3.6
  }

  // Deja la ciudad como la ve quien empieza a correr desde `x`.
  rewind(x: number) {
    this.skyline.sink(0)
    this.debris.reset()
    this.impacts.length = 0
    for (const gear of this.gear) gear.reset(x)
    for (const it of this.thrown.values()) {
      const past = it.solid.thrown!.at < x
      it.t = past ? 99 : -1
      it.landed = past
      it.group.visible = past
      it.hit = 9
      if (it.spot) it.spot.visible = past && !it.high
    }
    for (const b of this.buildings) {
      b.bounce = 0
      b.rise = null
      if (b.slabs) {
        b.slabs.touched.fill(-1)
        b.slabs.fallen.fill(0)
        this.layout(b, 0, -1e9)
      }
      const { change } = b.roof
      if (!change) continue
      const past = change.at < x, note = b.group.getObjectByName('nota')!
      b.group.position.y = past ? 0 : change.y - b.roof.y
      note.visible = past
      note.scale.setScalar(1)
      note.rotation.z = -0.09
      if (b.chunk) {
        b.chunk.t = -1
        b.chunk.mesh.visible = !past
        b.chunk.mesh.position.set(0, 0, 0)
      }
    }
    this.coffees.forEach((c, i) => (c.visible = this.level.coffees[i].x >= x))
    this.bugs.forEach((b) => (b.visible = false))
    this.commits.forEach((c, i) => {
      c.t = -1
      c.lamp.visible = this.level.commits[i] <= x
    })
    for (const p of this.panes) {
      p.broken = p.x < x
      p.mesh.visible = !p.broken
      p.teeth.visible = p.broken
    }
  }

  change(roof: Roof) {
    const b = this.buildings.find((it) => it.roof === roof)!
    b.rise = { from: roof.change!.y - roof.y, t: 0 }
    b.group.getObjectByName('nota')!.visible = true
    if (b.chunk) b.chunk.t = 0
  }

  private pools() {
    const kit = new Kit(), { theme } = this
    for (const { x, y, w } of this.debris.pools) for (const [k, c] of [[1.08, mixHex(theme.depth, theme.roofs[0], 0.35)], [1, mixHex(theme.sky[2], 0xffffff, 0.16)]] as const) {
      const ring = Array.from({ length: 14 }, (_, i) => {
        const a = (i / 14) * Math.PI * 2, r = 1 + Math.sin(a * 3 + x) * 0.14
        return [x + Math.cos(a) * w * 0.62 * r * k, 0.35 - Math.sin(a) * w * 0.34 * r * k] as [number, number]
      })
      kit.floor(ring, y + (k > 1 ? 0.012 : 0.016), c, 0.3)
    }
    if (!kit.empty) this.group.add(new THREE.Mesh(kit.build(), this.fill))
  }

  private jagged(x: number, y: number, high: number, back: number, front: number, rng: Random) {
    const points: number[] = []
    for (const [edge, way] of [[y, 1], [y + high, -1]]) for (let z = back; z < front - 0.1; ) {
      const w = Math.min(front - z, rng.range(0.3, 0.8)), h = rng.range(0.12, 0.6) * way
      points.push(x, edge, z, x, edge, z + w, x + 0.02, edge + h, z + w * rng.range(0.2, 0.8))
      z += w
    }
    const mesh = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(points, 3)), this.glass)
    mesh.renderOrder = 7
    mesh.visible = false
    return mesh
  }

  shatter(x: number, speed = 8) {
    for (const p of this.panes) {
      if (p.broken || Math.abs(p.x - x) > 0.9) continue
      p.broken = true
      p.mesh.visible = false
      p.teeth.visible = true
      // Los pedazos del centro salen con la velocidad del cuerpo; los de los bordes, casi solo caen.
      const base = p.y - Math.min(p.high, 3.6) / 2
      this.debris.burst('shard', 30, p.x + 0.2, base + 0.4, { z: [-0.9, 1], tall: 1.9, vx: speed * 0.95, vy: 3.4, speed: 2.6 })
      this.debris.burst('shard', 24, p.x, base + 0.6, { z: [-2.6, 2], tall: p.high - 0.8, vx: speed * 0.3, vy: 0.8, speed: 1.4 })
      this.impacts.push({ kind: 'glass', x: p.x, y: p.y, size: 1 })
    }
  }

  spring(x: number) {
    const b = this.buildings.find((it) => it.roof.kind === 'awning' && x > it.roof.x0 - 0.5 && x < it.roof.x1 + 0.5)
    if (b) b.bounce = 1
  }

  update(dt: number, player: number, last: number) {
    this.clock += dt
    const t = this.clock
    for (const b of this.buildings) {
      const near = b.roof.x1 > player - 60 && b.roof.x0 < player + 90
      b.group.visible = near
      if (b.rise) {
        b.rise.t += dt
        const u = clamp((b.rise.t - 0.25) / 0.75)
        b.group.position.y = b.rise.from * (1 - outBack(u))
        const note = b.group.getObjectByName('nota')!, k = clamp(b.rise.t / 0.25)
        note.scale.setScalar(1 + (1 - k) * 3)
        note.rotation.z = -0.09 - (1 - k) * 1.2
        if (u >= 1) {
          b.rise = null
          b.group.position.y = 0
          this.impacts.push({ kind: 'thud', x: b.roof.x0 + 2, y: b.roof.y, size: 1.5 })
        }
      }
      if (b.chunk && b.chunk.t >= 0) {
        b.chunk.t += dt
        const f = Math.max(0, b.chunk.t - 0.35)
        b.chunk.mesh.position.set(-f * 0.6, -14 * f * f, 0)
        b.chunk.mesh.visible = f < 2.2
      }
      if (b.slabs && near) {
        for (let i = 0; i < b.slabs.count; i++) {
          if (b.slabs.touched[i] < 0 && player > b.roof.x0 + i * b.slabs.width) b.slabs.touched[i] = t
        }
        this.layout(b, dt, last)
      }
      if (b.cloth && b.bounce > 0) {
        b.bounce = Math.max(0, b.bounce - dt * 1.7)
        const dip = Math.sin((1 - b.bounce) * 19) * b.bounce * 0.5
        for (const child of b.group.children) if ((child as THREE.Mesh).geometry === b.cloth.geometry) child.position.y = -dip
      }
    }
    for (const it of this.thrown.values()) {
      if (it.t < 0) continue
      const { solid, group } = it, cx = (solid.x0 + solid.x1) / 2, cy = (solid.y0 + solid.y1) / 2
      it.t += dt
      const u = clamp(it.t / FLIGHT), landing = u >= 1 && !it.landed
      if (landing) {
        it.landed = true
        this.impacts.push({ kind: solid.skin === 'globo' ? 'globo' : 'thud', x: cx, y: solid.y0, size: it.high ? 0.7 : 1.2 })
      }
      if (solid.skin === 'globo') this.toss(it, u, cx, cy, dt, t)
      else {
        const e = 1 - (1 - u) ** 1.6
        group.position.set(it.from.x + (cx - it.from.x) * e, it.from.y + (cy - it.from.y) * u + Math.sin(Math.PI * u) * it.arc, 0)
        group.rotation.z = (1 - u) * -5.4
        group.scale.setScalar(0.3 + 0.7 * u)
        if (u >= 1) {
          const s = Math.max(0, it.t - FLIGHT), wobble = Math.exp(-s * 6) * Math.sin(s * 26)
          group.scale.set(1 + wobble * 0.13, 1 - wobble * 0.16, 1)
          if (it.high) group.rotation.z = -s * 1.1
          group.position.y = cy + (it.high ? Math.sin(t * 2.4) * 0.05 : -(wobble * 0.16 * (solid.y1 - solid.y0)) / 2)
        }
      }
    }
    for (const gear of this.gear) gear.update(dt, player, this.riders)
    this.coffees.forEach((c, i) => {
      c.children[0].rotation.y = c.children[1].rotation.y = 0.4 + Math.sin(t * 1.8 + i) * 0.5
      c.position.y = this.level.coffees[i].y + Math.sin(t * 2.6 + i) * 0.09
    })
    for (const c of this.commits) if (c.t >= 0) {
      c.t += dt
      c.lamp.visible = true
      c.lamp.scale.setScalar(1)
    }
  }

  // Sube dando una vuelta, se queda un instante de frente para que se lea y cae de golpe.
  private toss(it: Thrown, u: number, cx: number, cy: number, dt: number, t: number) {
    const { solid, group, badge, spot, high } = it, h = solid.y1 - solid.y0, up = clamp(u / APEX), fall = clamp((u - APEX) / (1 - APEX)), peak = cy + it.arc * (high ? 0.5 : 0.72)
    const ease = 1 - (1 - up) ** 2.2, s = Math.max(0, it.t - FLIGHT)
    it.hit += dt
    const wobble = (u >= 1 ? Math.exp(-s * 6.5) * Math.sin(s * 24 + 0.9) : 0) + Math.exp(-it.hit * 7) * Math.sin(it.hit * 27 + 0.6) * 0.8
    const wide = 1 + wobble * 0.14 - fall * (u < 1 ? 0.1 : 0), tall = 1 - wobble * 0.2 + fall * (u < 1 ? 0.18 : 0)
    group.position.set(it.from.x + (cx - it.from.x) * (1 - (1 - u) ** 1.5), u < APEX ? it.from.y + (peak - it.from.y) * Math.sin((up * Math.PI) / 2) : peak + (cy - peak) * fall * fall, 0)
    group.rotation.z = (1 - ease) * -6.28 + Math.sin(up * Math.PI) * 0.16 + wobble * 0.05 + (high && u >= 1 ? Math.sin(t * 1.9) * 0.018 : 0)
    group.scale.set((0.25 + 0.75 * ease) * wide, (0.25 + 0.75 * ease) * tall, 1)
    if (u >= 1) group.position.y += high ? Math.sin(t * 2.4) * 0.05 : ((tall - 1) * h) / 2
    badge!.scale.setScalar(u < 1 ? 0.001 : Math.max(0.001, outBack(clamp((s - 0.06) / 0.26))) * (1 + Math.sin(t * 5) * 0.03))
    badge!.rotation.z = 0.14 + Math.sin(t * 3.1) * 0.07
    spot!.visible = !high && u > 0.25
    spot!.position.set(cx, solid.y0 + 0.02, 0)
    spot!.scale.set(((solid.x1 - solid.x0) / 2) * (0.35 + 0.85 * clamp((u - 0.25) / 0.75)), 1, 0.45 + 0.6 * clamp((u - 0.25) / 0.75))
  }

  nudge(solid: Solid) {
    const it = this.thrown.get(solid)
    if (it?.landed) it.hit = 0
  }

  dispose() {
    this.group.removeFromParent()
    this.group.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return
      o.geometry.dispose()
      if (o instanceof THREE.InstancedMesh) o.dispose()
    })
    this.skyline.dispose()
    this.debris.dispose()
    this.atlas.dispose()
  }
}
