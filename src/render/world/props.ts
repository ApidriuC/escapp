import type { Solid } from '../../sim/level'
import type { Halos, Prints, Region } from './atlas'
import { Kit, shade } from './kit'
import type { Random } from './random'
import type { Theme } from './themes'

export interface Scene {
  kit: Kit
  prints: Prints
  halos: Halos
  rng: Random
  theme: Theme
  ink: number
  signs: { region: Region; color: number; tall: boolean }[]
  art: Record<string, Region>
}

export const SHADOW = { x: 0.34, z: -0.42 }

export function dropShadow({ kit }: Scene, x0: number, x1: number, z0: number, z1: number, y: number, h: number, color: number) {
  const dx = SHADOW.x * h, dz = SHADOW.z * h
  kit.floor([[x0, z1], [x1, z1], [x1 + dx, z1 + dz], [x1 + dx, z0 + dz], [x0 + dx, z0 + dz], [x0, z0]], y + 0.014, color)
}

export function stripes(kit: Kit, x0: number, x1: number, y0: number, y1: number, z: number, [light, dark]: [number, number]) {
  kit.panel(x0, x1, y0, y1, z, light, 0.85)
  const h = y1 - y0, step = h * 1.5
  for (let x = x0; x < x1; x += step * 1.35) {
    const a = Math.max(x0, x), b = Math.min(x1, x + step * 0.7)
    if (b - a < 0.02) continue
    kit.poly([[a, y0], [b, y0], [Math.min(x1, b + h * 0.6), y1], [Math.min(x1, a + h * 0.6), y1]], z + 0.006, dark)
  }
}

const crate = (s: Scene, b: Solid) => {
  const { kit, theme, ink } = s, w = b.x1 - b.x0, base = 0xc98a4a
  kit.box(b.x0, b.x1, b.y0, b.y1, -1.2, 1.15, { front: base, top: shade(base, 0.35), side: shade(base, -0.22) }, { ink: 1.25 })
  for (const t of [0.06, 0.94]) kit.panel(b.x0 + w * t - 0.05, b.x0 + w * t + 0.05, b.y0, b.y1, 1.156, shade(base, -0.28))
  kit.stroke(b.x0 + 0.12, b.y0 + 0.1, b.x1 - 0.12, b.y1 - 0.22, 1.158, 0.07, shade(base, -0.28))
  kit.stroke(b.x0 + 0.12, b.y0 + 0.36, b.x1 - 0.12, b.y0 + 0.36, 1.16, 0.022, ink)
  stripes(kit, b.x0, b.x1, b.y1 - 0.15, b.y1, 1.165, theme.hazard)
}

const cooler = (s: Scene, b: Solid) => {
  const { kit, theme, ink } = s, c = theme.obstacle, cx = (b.x0 + b.x1) / 2, cy = b.y0 + (b.y1 - b.y0) * 0.44, r = Math.min(b.x1 - b.x0, b.y1 - b.y0) * 0.34
  kit.box(b.x0, b.x1, b.y0, b.y1, -1.2, 1.15, { front: c, top: shade(c, 0.4), side: shade(c, -0.25) }, { ink: 1.25 })
  const ring = (radius: number, color: number, z: number) => kit.poly(Array.from({ length: 18 }, (_, i) => [cx + Math.cos((i / 18) * Math.PI * 2) * radius, cy + Math.sin((i / 18) * Math.PI * 2) * radius]), z, color)
  ring(r + 0.035, ink, 1.155)
  ring(r, shade(c, -0.55), 1.16)
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4
    kit.poly([[cx, cy], [cx + Math.cos(a) * r * 0.92, cy + Math.sin(a) * r * 0.92], [cx + Math.cos(a + 0.75) * r * 0.86, cy + Math.sin(a + 0.75) * r * 0.86]], 1.165, shade(c, 0.45))
  }
  ring(r * 0.2, ink, 1.17)
  stripes(kit, b.x0, b.x1, b.y1 - 0.15, b.y1, 1.17, theme.hazard)
}

const planter = (s: Scene, b: Solid) => {
  const { kit, rng, theme } = s, pot = 0xd9663f, w = b.x1 - b.x0
  kit.box(b.x0, b.x1, b.y0, b.y0 + 0.56, -1.2, 1.15, { front: pot, top: 0x5a3426, side: shade(pot, -0.25) }, { ink: 1.25 })
  stripes(kit, b.x0, b.x1, b.y0 + 0.42, b.y0 + 0.56, 1.165, theme.hazard)
  for (let i = 0; i < 9; i++) {
    const x = b.x0 + w * rng.range(0.08, 0.92), z = rng.range(-1, 1), r = rng.range(0.16, 0.27)
    kit.ball(x, b.y0 + 0.56 + rng.range(0.06, 0.2), z, r, r * 0.9, r, rng.pick([0x5f8f52, 0x7da862, 0x44714a]), { detail: 7, ink: 0.8 })
  }
}

const desk = (s: Scene, b: Solid) => {
  const { kit, theme, ink } = s, wood = theme.prop[3]
  kit.box(b.x0, b.x1, b.y1 - 0.13, b.y1, -1.3, 1.2, { front: wood, top: shade(wood, 0.35), side: shade(wood, -0.2) }, { ink: 1.2 })
  kit.box(b.x0 + 0.06, b.x0 + 0.44, b.y0, b.y1 - 0.13, -1.1, 1.05, shade(wood, -0.3), { ink: 1 })
  kit.box(b.x1 - 0.12, b.x1 - 0.04, b.y0, b.y1 - 0.13, -1.1, 1.05, shade(wood, -0.3), { ink: 1 })
  for (const y of [0.24, 0.5]) kit.panel(b.x0 + 0.16, b.x0 + 0.34, b.y0 + y, b.y0 + y + 0.03, 1.06, ink)
  stripes(kit, b.x0, b.x1, b.y1 - 0.13, b.y1, 1.21, theme.hazard)
}

const rack = (s: Scene, b: Solid) => {
  const { kit, theme, rng } = s, c = 0x353c44
  kit.box(b.x0, b.x1, b.y0, b.y1, -1.2, 1.15, { front: c, top: shade(theme.obstacle, 0.2), side: shade(c, -0.2) }, { ink: 1.25 })
  const rows = 4
  for (let i = 0; i < rows; i++) {
    const y = b.y0 + 0.08 + i * ((b.y1 - b.y0 - 0.26) / rows)
    kit.panel(b.x0 + 0.07, b.x1 - 0.07, y, y + 0.13, 1.156, shade(c, 0.18))
    for (let k = 0; k < 4; k++) kit.panel(b.x0 + 0.14 + k * 0.12, b.x0 + 0.2 + k * 0.12, y + 0.04, y + 0.09, 1.162, rng.pick(theme.accents), 1)
  }
  stripes(kit, b.x0, b.x1, b.y1 - 0.15, b.y1, 1.165, theme.hazard)
}

const legs = (s: Scene, b: Solid, floor: number) => {
  for (const x of [b.x0 + 0.12, b.x1 - 0.12]) s.kit.box(x - 0.07, x + 0.07, floor, b.y1, -1.72, -1.56, shade(s.theme.obstacle, -0.45))
}

const duct = (s: Scene, b: Solid, floor: number) => {
  const { kit, theme, ink } = s, c = theme.obstacle
  legs(s, b, floor)
  kit.box(b.x0, b.x1, b.y0, b.y1, -1.55, 1.25, { front: c, top: shade(c, 0.4), side: shade(c, -0.25), bottom: shade(c, -0.5) }, { ink: 1.3 })
  for (let x = b.x0 + 0.42; x < b.x1 - 0.2; x += 0.44) kit.panel(x, x + 0.045, b.y0 + 0.2, b.y1, 1.256, shade(c, -0.4))
  kit.panel(b.x0 + 0.1, b.x1 - 0.1, b.y1 - 0.2, b.y1 - 0.16, 1.257, shade(c, 0.5))
  kit.stroke(b.x0, b.y0 + 0.2, b.x1, b.y0 + 0.2, 1.26, 0.03, ink)
  stripes(kit, b.x0, b.x1, b.y0, b.y0 + 0.2, 1.262, theme.hazard)
}

const board = (s: Scene, b: Solid, floor: number, region: Region, back: number) => {
  const { kit, prints, theme } = s
  legs(s, b, floor)
  kit.box(b.x0, b.x1, b.y0, b.y1, -1.5, 1.2, { front: back, top: shade(back, 0.3), side: shade(back, -0.3) }, { ink: 1.3 })
  prints.flat(region, (b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2 + 0.1, 1.215, b.x1 - b.x0 - 0.1, b.y1 - b.y0 - 0.26)
  stripes(kit, b.x0, b.x1, b.y0, b.y0 + 0.17, 1.21, theme.hazard)
}

const cables = (s: Scene, b: Solid, floor: number) => {
  const { kit, theme, halos } = s
  legs(s, b, floor)
  kit.box(b.x0, b.x1, b.y0 + 0.16, b.y1, -1.5, 1.2, { front: 0x353c44, top: 0x66717b, side: 0x252a30 }, { ink: 1.3 })
  for (let i = 0; i < 4; i++) {
    const y = b.y0 + 0.36 + i * 0.24
    kit.tube([b.x0 - 0.04, y, 1.24], [b.x1 + 0.04, y, 1.24], 0.075, 0.075, [theme.accents[0], theme.obstacle, theme.accents[1], theme.prop[2]][i], { sides: 6, glow: 0.5 })
  }
  stripes(kit, b.x0, b.x1, b.y0, b.y0 + 0.19, 1.22, theme.hazard)
  halos.add((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, 1.5, 4.4, 3.2, theme.accents[0], 0.2, 0.31)
}

const sofa = (s: Scene, b: Solid) => {
  const { kit, theme } = s, c = theme.prop[2], y = b.y0
  kit.box(b.x0, b.x1, y + 0.1, y + 0.46, -1.25, 1.15, { front: c, top: shade(c, 0.3), side: shade(c, -0.2) }, { ink: 1.2 })
  kit.box(b.x0, b.x0 + 0.36, y + 0.46, b.y1, -1.25, 1.15, { front: shade(c, -0.06), top: shade(c, 0.32), side: shade(c, -0.24) }, { ink: 1.2 })
  for (const z of [-1.25, 0.9]) kit.box(b.x0 + 0.3, b.x1, y + 0.46, y + 0.68, z, z + 0.25, shade(c, 0.1))
  stripes(kit, b.x0, b.x0 + 0.36, b.y1 - 0.14, b.y1, 1.165, theme.hazard)
  stripes(kit, b.x0 + 0.36, b.x1, y + 0.1, y + 0.24, 1.165, theme.hazard)
}

const table = (s: Scene, b: Solid) => {
  const { kit, theme, ink } = s, wood = theme.prop[3]
  kit.box(b.x0, b.x1, b.y1 - 0.15, b.y1, -1.35, 1.25, { front: wood, top: shade(wood, 0.4), side: shade(wood, -0.2) }, { ink: 1.25 })
  for (const x of [b.x0 + 0.2, b.x1 - 0.34]) kit.box(x, x + 0.14, b.y0, b.y1 - 0.15, -1.1, 1.05, ink, { ink: 0.8 })
  kit.box(b.x0 + 0.5, b.x0 + 0.96, b.y1, b.y1 + 0.02, 0.4, 0.8, 0xffffff, { ink: 0.5 })
  kit.tube([b.x1 - 0.5, b.y1, -0.7], [b.x1 - 0.5, b.y1 + 0.14, -0.7], 0.07, 0.085, 0xffffff, { sides: 8, ink: 0.7 })
  stripes(kit, b.x0, b.x1, b.y1 - 0.15, b.y1, 1.26, theme.hazard)
}

const copier = (s: Scene, b: Solid) => {
  const { kit, theme, ink } = s, c = 0xe8e4f4
  kit.box(b.x0, b.x1, b.y0, b.y1 - 0.12, -1.2, 1.15, { front: c, top: shade(c, 0.4), side: shade(c, -0.2) }, { ink: 1.25 })
  kit.box(b.x0 + 0.06, b.x1 - 0.06, b.y1 - 0.12, b.y1, -1.1, 1.05, shade(theme.walls[2], 0.1))
  for (const y of [0.12, 0.32]) {
    kit.panel(b.x0 + 0.08, b.x1 - 0.08, b.y0 + y, b.y0 + y + 0.16, 1.156, shade(c, -0.18))
    kit.panel(b.x0 + 0.4, b.x1 - 0.4, b.y0 + y + 0.1, b.y0 + y + 0.13, 1.16, ink)
  }
  kit.panel(b.x1 - 0.42, b.x1 - 0.12, b.y1 - 0.34, b.y1 - 0.22, 1.16, theme.accents[1], 1)
  kit.box(b.x0 + 0.1, b.x0 + 0.6, b.y0 + 0.52, b.y0 + 0.54, 1.15, 1.5, 0xffffff, { ink: 0.5 })
  stripes(kit, b.x0, b.x1, b.y1 - 0.13, b.y1, 1.165, theme.hazard)
}

const cabinet = (s: Scene, b: Solid) => {
  const { kit, theme, ink } = s, c = theme.walls[2], w = (b.x1 - b.x0) / 2
  for (let i = 0; i < 2; i++) {
    const x = b.x0 + i * w
    kit.box(x, x + w, b.y0, b.y1, -1.2, 1.15, { front: shade(c, 0.25), top: shade(c, 0.5), side: shade(c, -0.1) }, { ink: 1.1 })
    for (const y of [0.1, 0.44]) {
      kit.panel(x + 0.06, x + w - 0.06, b.y0 + y, b.y0 + y + 0.28, 1.156, shade(c, 0.4))
      kit.panel(x + w / 2 - 0.1, x + w / 2 + 0.1, b.y0 + y + 0.17, b.y0 + y + 0.21, 1.16, ink)
    }
  }
  stripes(kit, b.x0, b.x1, b.y1 - 0.13, b.y1, 1.165, theme.hazard)
}

const hung = (s: Scene, b: Solid, top: number) => {
  for (const x of [b.x0 + 0.24, b.x1 - 0.24]) for (const z of [-0.9, 0.7]) s.kit.tube([x, b.y1, z], [x, top, z], 0.025, 0.025, s.ink, { sides: 4, ink: 0 })
}

const lamp = (s: Scene, b: Solid, top: number) => {
  const { kit, halos, theme } = s, c = theme.obstacle
  hung(s, b, top)
  kit.box(b.x0, b.x1, b.y0 + 0.26, b.y1, -1.4, 1.2, { front: c, top: shade(c, 0.35), side: shade(c, -0.2) }, { ink: 1.3 })
  kit.box(b.x0 + 0.08, b.x1 - 0.08, b.y0 + 0.16, b.y0 + 0.28, -1.3, 1.1, theme.windowsLit[2], { glow: 1, ink: 0.6 })
  stripes(kit, b.x0, b.x1, b.y0, b.y0 + 0.18, 1.21, theme.hazard)
  kit.box(b.x0, b.x1, b.y0, b.y0 + 0.17, -1.38, 1.2, { front: theme.hazard[0] }, { ink: 0.8 })
  halos.add((b.x0 + b.x1) / 2, b.y0, 1.4, 4.6, 3.4, theme.windowsLit[2], 0.3)
}

const projector = (s: Scene, b: Solid, top: number) => {
  const { kit, prints, halos, theme } = s
  hung(s, b, top)
  kit.box(b.x0 - 0.12, b.x1 + 0.12, b.y1, b.y1 + 0.16, -1.4, 1.2, shade(theme.obstacle, -0.2), { ink: 1.1 })
  kit.box(b.x0, b.x1, b.y0, b.y1, -1.3, 1.12, { front: 0xffffff, side: 0xd8d2ea }, { ink: 1.2 })
  prints.flat(s.art.reunion, (b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2 + 0.1, 1.14, b.x1 - b.x0 - 0.12, b.y1 - b.y0 - 0.3)
  stripes(kit, b.x0, b.x1, b.y0, b.y0 + 0.17, 1.135, theme.hazard)
  halos.add((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, 1.4, 4.4, 3, theme.accents[1], 0.2)
}

export function obstacle(s: Scene, solid: Solid, floor: number, kind: 'block' | 'beam', shadow: number, top: number) {
  dropShadow(s, solid.x0, solid.x1, -1.2, 1.15, floor, kind === 'block' ? solid.y1 - solid.y0 : 1.6, shadow)
  switch (solid.skin) {
    case 'aire': return cooler(s, solid)
    case 'maceta': return planter(s, solid)
    case 'escritorio': return desk(s, solid)
    case 'servidor': return rack(s, solid)
    case 'sofa': return sofa(s, solid)
    case 'mesa': return table(s, solid)
    case 'copiadora': return copier(s, solid)
    case 'archivador': return cabinet(s, solid)
    case 'lampara': return lamp(s, solid, top)
    case 'proyector': return projector(s, solid, top)
    case 'caja': return crate(s, solid)
    case 'ducto': return duct(s, solid, floor)
    case 'cables': return cables(s, solid, floor)
    case 'valla': return board(s, solid, floor, s.art.cabeza, 0xf2efe6)
    case 'tablero': return board(s, solid, floor, s.art.tablero, 0xf7fbff)
    case 'cartel': return board(s, solid, floor, s.art.kanban, 0xf2efe6)
    case 'neon': {
      board(s, solid, floor, s.art.abierto, 0x2a2624)
      s.halos.add((solid.x0 + solid.x1) / 2, (solid.y0 + solid.y1) / 2, 1.5, 4.6, 3.4, s.theme.accents[1], 0.3, 0.47)
    }
  }
}

type Prop = (s: Scene, x: number, y: number, z: number, shadow: number) => number

const tank: Prop = (s, x, y, z, shadow) => {
  const { kit, theme, ink } = s, c = theme.prop[2]
  dropShadow(s, x - 1.1, x + 1.1, z - 1, z + 1, y, 3.2, shadow)
  for (const [dx, dz] of [[-0.8, 0.7], [0.8, 0.7], [-0.8, -0.7], [0.8, -0.7]]) kit.box(x + dx - 0.07, x + dx + 0.07, y, y + 1.5, z + dz - 0.07, z + dz + 0.07, ink)
  kit.stroke(x - 0.8, y + 0.2, x + 0.8, y + 1.4, z + 0.72, 0.07, ink)
  kit.tube([x, y + 1.45, z], [x, y + 3.5, z], 1.15, 1.15, c, { sides: 16 })
  for (const t of [1.9, 2.6, 3.2]) kit.tube([x, y + t, z], [x, y + t + 0.07, z], 1.19, 1.19, shade(c, -0.4), { sides: 16, ink: 0.4 })
  kit.tube([x, y + 3.5, z], [x, y + 4.4, z], 1.3, 0.08, shade(c, -0.25), { sides: 16 })
  return 2.8
}

const vents: Prop = (s, x, y, z, shadow) => {
  const { kit, theme, rng } = s
  for (let i = 0; i < 3; i++) {
    const h = rng.range(0.5, 1.3), c = theme.prop[i % 4], w = rng.range(0.6, 1)
    dropShadow(s, x + i * 1.25, x + i * 1.25 + w, z - 0.5, z + 0.4, y, h, shadow)
    kit.box(x + i * 1.25, x + i * 1.25 + w, y, y + h, z - 0.5, z + 0.4, c)
    for (let k = 0; k < 3; k++) kit.panel(x + i * 1.25 + 0.1, x + i * 1.25 + w - 0.1, y + h * 0.3 + k * 0.12, y + h * 0.3 + k * 0.12 + 0.05, z + 0.41, shade(c, -0.55))
  }
  return 3.8
}

const antenna: Prop = (s, x, y, z) => {
  const { kit, theme, halos, ink } = s, h = s.rng.range(4, 7)
  kit.tube([x, y, z], [x, y + h, z], 0.07, 0.04, ink, { sides: 5 })
  for (let i = 0; i < 4; i++) {
    const w = 0.9 - i * 0.16, at = y + h - 0.5 - i * 0.5
    kit.tube([x - w, at, z], [x + w, at, z], 0.035, 0.035, ink, { sides: 4 })
  }
  kit.ball(x, y + h, z, 0.13, 0.13, 0.13, theme.accents[0], { glow: 1, detail: 8 })
  halos.add(x, y + h, z + 0.2, 2.2, 2.2, theme.accents[0], 0.7, 0.01 + s.rng.next() * 0.2)
  return 1.6
}

const dish: Prop = (s, x, y, z, shadow) => {
  const { kit, theme } = s
  dropShadow(s, x - 0.5, x + 0.5, z - 0.4, z + 0.4, y, 1.4, shadow)
  kit.tube([x, y, z], [x, y + 0.9, z], 0.09, 0.09, shade(theme.prop[1], -0.4), { sides: 6 })
  kit.tube([x, y + 1, z], [x + 0.45, y + 1.5, z + 0.35], 0.12, 0.85, theme.prop[1], { sides: 16 })
  kit.tube([x + 0.4, y + 1.45, z + 0.32], [x + 0.95, y + 2.05, z + 0.75], 0.03, 0.03, s.ink, { sides: 4 })
  return 2
}

const solar: Prop = (s, x, y, z, shadow) => {
  for (let i = 0; i < 2; i++) {
    const a = x + i * 1.9
    dropShadow(s, a, a + 1.7, z - 0.6, z + 0.5, y, 0.7, shadow)
    s.kit.box(a, a + 1.7, y + 0.45, y + 1.25, z - 0.1, z, { front: 0x35597a, top: 0xb4c4d0 })
    for (let k = 1; k < 4; k++) s.kit.panel(a + k * 0.425 - 0.015, a + k * 0.425 + 0.015, y + 0.45, y + 1.25, z + 0.01, 0x9fc4ff)
    s.kit.panel(a, a + 1.7, y + 0.84, y + 0.87, z + 0.01, 0x9fc4ff)
    s.kit.box(a + 0.2, a + 0.3, y, y + 0.5, z - 0.1, z, s.ink)
    s.kit.box(a + 1.4, a + 1.5, y, y + 0.5, z - 0.1, z, s.ink)
  }
  return 4
}

const laundry: Prop = (s, x, y, z) => {
  const { kit, ink, theme, rng } = s, w = 4.6
  for (const dx of [0, w]) kit.tube([x + dx, y, z], [x + dx, y + 2.5, z], 0.05, 0.05, ink, { sides: 5 })
  kit.stroke(x, y + 2.4, x + w / 2, y + 2.2, z, 0.03)
  kit.stroke(x + w / 2, y + 2.2, x + w, y + 2.4, z, 0.03)
  for (let i = 0; i < 4; i++) {
    const a = x + 0.35 + i * 1.05, c = rng.pick([...theme.prop, theme.accents[2]]), h = rng.range(0.8, 1.15), top = y + 2.3
    if (i % 2) {
      kit.box(a, a + 0.72, top - h, top, z - 0.02, z + 0.02, c)
      kit.box(a - 0.2, a, top - 0.36, top - 0.04, z - 0.02, z + 0.02, c)
      kit.box(a + 0.72, a + 0.92, top - 0.36, top - 0.04, z - 0.02, z + 0.02, c)
    } else kit.box(a, a + 0.8, top - h * 0.8, top, z - 0.02, z + 0.02, c)
  }
  return 5.4
}

const hut: Prop = (s, x, y, z, shadow) => {
  const { kit, theme, rng, halos, ink } = s, c = rng.pick(theme.walls), w = 3.4
  dropShadow(s, x, x + w, z - 1.4, z + 0.8, y, 2.9, shadow)
  kit.box(x, x + w, y, y + 2.9, z - 1.4, z + 0.8, { front: shade(c, 0.16), top: shade(c, 0.45), side: shade(c, -0.1) })
  kit.box(x - 0.15, x + w + 0.15, y + 2.9, y + 3.1, z - 1.5, z + 1, shade(c, 0.35))
  kit.panel(x + 0.62, x + 1.78, y, y + 2.2, z + 0.81, ink)
  kit.panel(x + 0.7, x + 1.7, y, y + 2.12, z + 0.82, theme.prop[0])
  kit.panel(x + 1.48, x + 1.58, y + 0.95, y + 1.12, z + 0.83, 0xffffff)
  kit.box(x + 2.25, x + 2.65, y + 2.05, y + 2.3, z + 0.8, z + 1.05, theme.windowsLit[0], { glow: 1 })
  halos.add(x + 2.45, y + 2, z + 1.2, 3.4, 3.4, theme.windowsLit[0], 0.42)
  return w + 0.8
}

const patio: Prop = (s, x, y, z, shadow) => {
  const { kit, theme, ink } = s, c = theme.accents[0]
  dropShadow(s, x + 0.4, x + 2.6, z - 1, z + 0.8, y, 1.6, shadow)
  kit.tube([x + 1.5, y, z], [x + 1.5, y + 2.5, z], 0.05, 0.05, ink, { sides: 5 })
  kit.tube([x + 1.5, y + 2, z], [x + 1.5, y + 2.75, z], 1.5, 0.06, c, { sides: 10 })
  kit.tube([x + 1.5, y + 0.75, z], [x + 1.5, y + 0.83, z], 0.6, 0.6, theme.prop[1], { sides: 14 })
  for (const dx of [0.45, 2.55]) {
    kit.box(x + dx - 0.25, x + dx + 0.25, y + 0.42, y + 0.5, z - 0.25, z + 0.25, theme.prop[0])
    kit.box(x + dx - 0.21, x + dx - 0.15, y, y + 0.42, z - 0.2, z + 0.2, ink)
    kit.box(x + dx + 0.15, x + dx + 0.21, y, y + 0.42, z - 0.2, z + 0.2, ink)
  }
  return 3.8
}

const servers: Prop = (s, x, y, z, shadow) => {
  const { kit, theme, rng, halos } = s
  dropShadow(s, x, x + 3.4, z - 0.6, z + 0.5, y, 2.2, shadow)
  for (let i = 0; i < 3; i++) {
    const a = x + i * 1.15, c = 0x333a42
    kit.box(a, a + 1.05, y, y + 2.2, z - 0.6, z + 0.5, { front: c, top: shade(c, 0.4) })
    for (let r = 0; r < 8; r++) {
      kit.panel(a + 0.1, a + 0.95, y + 0.18 + r * 0.24, y + 0.32 + r * 0.24, z + 0.51, shade(c, 0.16))
      for (let k = 0; k < 3; k++) if (rng.chance(0.75)) kit.panel(a + 0.16 + k * 0.12, a + 0.23 + k * 0.12, y + 0.22 + r * 0.24, y + 0.28 + r * 0.24, z + 0.52, rng.pick(theme.accents), 1)
    }
  }
  halos.add(x + 1.7, y + 1.1, z + 0.8, 5.4, 4, theme.accents[0], 0.2)
  return 4.2
}

const garland: Prop = (s, x, y, z) => {
  const { kit, halos, theme, ink } = s, w = 6
  for (const dx of [0, w]) kit.tube([x + dx, y, z], [x + dx, y + 2.9, z], 0.05, 0.05, ink, { sides: 5 })
  for (let i = 0; i < 9; i++) {
    const t0 = i / 9, t1 = (i + 1) / 9, sag = (t: number) => y + 2.85 - Math.sin(t * Math.PI) * 0.7
    kit.stroke(x + t0 * w, sag(t0), x + t1 * w, sag(t1), z, 0.03)
    const c = [theme.accents[2], theme.accents[0], theme.accents[1]][i % 3]
    kit.ball(x + (t0 + 0.055) * w, sag(t0 + 0.055) - 0.12, z, 0.09, 0.11, 0.09, c, { glow: 1, detail: 7, ink: 0.7 })
    halos.add(x + (t0 + 0.055) * w, sag(t0 + 0.055) - 0.12, z + 0.1, 1.1, 1.1, c, 0.5)
  }
  return w + 0.8
}

export const PROPS: Record<string, Prop> = { tank, vents, antenna, dish, solar, laundry, hut, patio, servers, garland }

// El letrero usado pasa al final de la fila para que no se repita en la azotea de al lado.
export function nextSign(s: Scene, tall: boolean) {
  const near = s.signs.filter((n) => n.tall === tall).slice(0, tall ? 1 : 3), sign = s.rng.pick(near)
  s.signs.push(...s.signs.splice(s.signs.indexOf(sign), 1))
  return sign
}

export function billboard(s: Scene, x: number, y: number, z: number, shadow: number) {
  const { kit, prints, halos, rng, ink, theme } = s
  const sign = nextSign(s, false), h = rng.range(1.9, 2.6), w = Math.min(7.4, h * sign.region.aspect), base = y + rng.range(1.4, 2.6)
  dropShadow(s, x, x + w, z - 0.2, z + 0.1, y, 2.4, shadow)
  for (const t of [0.12, 0.5, 0.88]) {
    kit.box(x + w * t - 0.07, x + w * t + 0.07, y, base, z - 0.2, z - 0.06, ink)
    kit.stroke(x + w * t, base, x + w * t + 0.5, y, z - 0.22, 0.06)
  }
  kit.box(x - 0.15, x + w + 0.15, base, base + h, z - 0.2, z, { front: shade(theme.depth, -0.35), top: shade(sign.color, 0.2) })
  const phase = 0.05 + rng.next() * 0.9
  prints.flat(sign.region, x + w / 2, base + h / 2, z + 0.03, w, h, phase)
  halos.add(x + w / 2, base + h / 2, z + 0.3, w * 2, h * 3, sign.color, 0.4, phase)
  halos.floor(x + w / 2, y + 0.03, z + 1.8, w * 1.4, 4.4, sign.color, 0.34, phase)
  return w + 1.4
}

const CRUST = 0xd98a3c, CHEESE = 0xffcf4a, PEPPERONI = 0xd9382c

export function bigPizza(kit: Kit, halos: Halos) {
  const r = 1.35
  kit.tube([0, 0, -0.1], [0, 0, 0.1], r, r, CRUST, { sides: 26, ink: 1.6 })
  kit.tube([0, 0, 0.1], [0, 0, 0.14], r * 0.87, r * 0.85, CHEESE, { sides: 26, glow: 0.35, ink: 0.5 })
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI
    kit.stroke(-Math.cos(a) * r * 0.86, -Math.sin(a) * r * 0.86, Math.cos(a) * r * 0.86, Math.sin(a) * r * 0.86, 0.146, 0.045, 0xb86a22)
  }
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) / 8) * Math.PI * 2, d = r * (i % 2 ? 0.62 : 0.42)
    kit.tube([Math.cos(a) * d, Math.sin(a) * d, 0.14], [Math.cos(a) * d, Math.sin(a) * d, 0.18], 0.18, 0.17, PEPPERONI, { sides: 10, ink: 0.6 })
  }
  halos.add(0, 0, -0.3, 5, 5, CHEESE, 0.5)
}

export function pizzaBoxes(kit: Kit, prints: Prints, name: Region) {
  const y0 = -0.475
  for (let i = 0; i < 4; i++) {
    const y = y0 + i * 0.205, d = [0, 0.07, -0.05, 0.03][i]
    kit.box(-0.92 + d, 0.92 + d, y, y + 0.2, -0.9 - d, 0.9 - d, { front: i % 2 ? 0xffffff : 0xfff1da, top: 0xffffff, side: 0xc8392f }, { ink: 1.2 })
    prints.flat(name, d, y + 0.1, 0.912 - d, 0.74, 0.18)
  }
  const top = y0 + 0.82
  kit.tube([0.03, top, 0], [0.03, top + 0.06, 0], 0.8, 0.8, CRUST, { sides: 22 })
  kit.tube([0.03, top + 0.06, 0], [0.03, top + 0.09, 0], 0.69, 0.67, CHEESE, { sides: 22, glow: 0.35, ink: 0.4 })
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3, x = 0.03 + Math.cos(a) * 0.42, z = Math.sin(a) * 0.42
    kit.tube([x, top + 0.09, z], [x, top + 0.12, z], 0.13, 0.12, PEPPERONI, { sides: 9, ink: 0.4 })
  }
  kit.box(-0.89, 0.95, top, top + 1.1, -0.98, -0.92, { front: 0xfff1da, back: 0xc8392f }, { ink: 1.2 })
  prints.flat(name, 0.03, top + 0.62, -0.91, 1.3, 0.32)
}
