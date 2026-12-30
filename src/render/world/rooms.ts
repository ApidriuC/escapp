import type { Roof, RoomKind } from '../../sim/level'
import { mixHex, shade } from './kit'
import type { Scene } from './props'
import type { Theme } from './themes'

const FRONT = 2.2, BACK = -7, WALL = BACK + 0.2
const HAIR = [0x2b211f, 0x5b2a16, 0x181514, 0xc4512a, 0x7a2f1d, 0xe0b04a], SKIN = [0xf0b48c, 0xb5734a, 0x8a5233, 0xd99a72, 0x6e4126]

type Paint = (s: Scene, x0: number, x1: number, y: number, top: number) => void

const pane = (theme: Theme) => mixHex(theme.windowsLit[2], theme.fog, 0.22)

const COLORS: Record<RoomKind, (theme: Theme) => [wall: number, floor: number]> = {
  abierta: (t) => [mixHex(pane(t), t.prop[0], 0.14), mixHex(t.prop[0], 0xffffff, 0.46)],
  pasillo: (t) => [mixHex(pane(t), t.walls[1], 0.36), mixHex(t.trims[0], 0xffffff, 0.35)],
  sala: (t) => [mixHex(pane(t), t.walls[2], 0.5), mixHex(t.walls[2], 0xffffff, 0.42)],
  cafeteria: (t) => [mixHex(pane(t), 0xe09a40, 0.32), mixHex(0xd98a5a, 0xffffff, 0.4)],
  recepcion: (t) => [mixHex(pane(t), t.accents[0], 0.24), mixHex(t.trims[1], 0xffffff, 0.3)],
  servidores: (t) => [mixHex(t.depth, t.walls[2], 0.55), mixHex(t.walls[2], t.depth, 0.3)],
  laboratorio: (t) => [mixHex(0xf4fff8, t.prop[0], 0.1), mixHex(0xeef3ee, t.walls[0], 0.28)],
}

export function person(s: Pick<Scene, 'kit' | 'rng' | 'theme'>, x: number, y: number, z: number, seated: boolean, way = 1) {
  const { kit, rng, theme } = s, shirt = rng.pick([...theme.prop, theme.accents[2], theme.trims[0]]), skin = rng.pick(SKIN), hair = rng.pick(HAIR), pants = shade(theme.walls[2], -0.3)
  const hip = seated ? y + 0.52 : y + 0.92, lean = 0.05 * way
  kit.tube([x, hip, z], [x + lean, hip + 0.52, z], 0.17, 0.2, shirt, { sides: 9 })
  kit.tube([x + lean, hip + 0.5, z], [x + lean * 1.4, hip + 0.64, z], 0.06, 0.055, skin, { sides: 6, ink: 0.4 })
  kit.ball(x + lean * 1.8, hip + 0.76, z, 0.135, 0.155, 0.135, skin, { detail: 9 })
  kit.ball(x + lean * 1.8 - 0.035 * way, hip + 0.82, z, 0.15, 0.135, 0.15, hair, { detail: 9, ink: 0.8 })
  if (seated) {
    kit.tube([x, hip, z + 0.08], [x + 0.42 * way, hip, z + 0.1], 0.09, 0.075, pants, { sides: 6 })
    kit.tube([x + 0.42 * way, hip, z + 0.1], [x + 0.42 * way, y + 0.05, z + 0.1], 0.07, 0.055, pants, { sides: 6 })
  } else for (const d of [-0.08, 0.08]) kit.tube([x, hip, z + d], [x, y, z + d * 1.4], 0.085, 0.06, pants, { sides: 6 })
  const reach = seated ? 0.36 : 0.24
  kit.tube([x + lean, hip + 0.42, z + 0.16], [x + 0.16 * way, hip + 0.16, z + 0.24], 0.055, 0.05, shirt, { sides: 6 })
  kit.tube([x + 0.16 * way, hip + 0.16, z + 0.24], [x + reach * way + 0.05 * way, hip + 0.24, z + 0.18], 0.045, 0.045, skin, { sides: 6 })
}

function chair(s: Scene, x: number, y: number, z: number, color: number, way = 1) {
  const { kit, ink } = s
  kit.box(x - 0.24, x + 0.24, y + 0.42, y + 0.5, z - 0.24, z + 0.24, color)
  kit.box(way > 0 ? x - 0.28 : x + 0.2, way > 0 ? x - 0.2 : x + 0.28, y + 0.5, y + 1.02, z - 0.22, z + 0.22, color)
  kit.tube([x, y + 0.08, z], [x, y + 0.42, z], 0.04, 0.04, ink, { sides: 5 })
  kit.box(x - 0.22, x + 0.22, y, y + 0.07, z - 0.05, z + 0.05, ink, { ink: 0.6 })
}

function screen(s: Scene, x: number, y: number, z: number, w: number, h: number, color: number) {
  const { kit } = s
  kit.box(x - w / 2, x + w / 2, y, y + h, z - 0.05, z, { front: 0x24211f })
  kit.panel(x - w / 2 + 0.05, x + w / 2 - 0.05, y + 0.05, y + h - 0.05, z + 0.006, color, 1)
  for (let i = 0; i < 4; i++) kit.panel(x - w / 2 + 0.11, x - w / 2 + 0.11 + w * (0.25 + ((i * 7) % 5) * 0.1), y + h - 0.14 - i * h * 0.17, y + h - 0.1 - i * h * 0.17, z + 0.01, shade(color, -0.55), 1)
}

function plant(s: Scene, x: number, y: number, z: number, size = 1) {
  const { kit, rng, theme } = s
  kit.tube([x, y, z], [x, y + 0.42 * size, z], 0.17 * size, 0.23 * size, theme.prop[2], { sides: 10 })
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2, r = rng.range(0.16, 0.36) * size
    kit.ball(x + Math.cos(a) * r, y + rng.range(0.6, 1.15) * size, z + Math.sin(a) * r, 0.15 * size, 0.28 * size, 0.15 * size, rng.pick([0x5f8f52, 0x7da862, 0x44714a]), { detail: 7, ink: 0.8 })
  }
}

let turn = 0

function poster(s: Scene, x: number, y: number, h: number) {
  const { kit, prints, ink } = s, region = s.art[`afiche${turn++ % s.theme.posters.length}`], w = h * region.aspect
  kit.panel(x - w / 2 - 0.05, x + w / 2 + 0.05, y - 0.05, y + h + 0.05, WALL + 0.02, ink)
  prints.flat(region, x, y + h / 2, WALL + 0.035, w, h)
}

function window(s: Scene, x: number, y: number, w: number, h: number) {
  const { kit, theme, ink } = s, z = WALL + 0.015
  kit.panel(x, x + w, y, y + h, z, ink)
  kit.panel(x + 0.07, x + w - 0.07, y + 0.07, y + h * 0.55, z + 0.008, theme.sky[3], 0.9)
  kit.panel(x + 0.07, x + w - 0.07, y + h * 0.55, y + h - 0.07, z + 0.008, theme.sky[2], 0.9)
  for (let i = 0; i < 4; i++) kit.panel(x + 0.07 + (i * (w - 0.14)) / 4, x + 0.07 + ((i + 0.8) * (w - 0.14)) / 4, y + 0.07, y + h * (0.2 + ((i * 5) % 4) * 0.09), z + 0.012, theme.far[i % 4], 0.5)
  kit.panel(x + w / 2 - 0.03, x + w / 2 + 0.03, y, y + h, z + 0.02, ink)
  kit.box(x - 0.1, x + w + 0.1, y - 0.1, y, WALL, WALL + 0.22, theme.trims[1], { ink: 0.7 })
}

const PAINT: Record<RoomKind, Paint> = {
  abierta(s, x0, x1, y) {
    const { kit, theme, rng, ink } = s
    let i = 0
    for (let x = x0 + 0.9; x < x1 - 2.6; x += 3.5, i++) {
      if (i % 2) window(s, x + 0.2, y + 1.55, 2, 1.7)
      else poster(s, x + 1.1, y + 2, 1.15)
      const z = -4.7, c = theme.prop[i % 4], light = theme.windowsLit[i % theme.windowsLit.length]
      kit.box(x, x + 2.5, y + 0.7, y + 0.78, z - 0.6, z + 0.6, theme.prop[3])
      for (const dx of [0.08, 2.34]) kit.box(x + dx, x + dx + 0.08, y, y + 0.7, z - 0.5, z + 0.5, ink, { ink: 0.6 })
      kit.box(x, x + 2.5, y + 0.7, y + 1.24, z - 0.68, z - 0.6, shade(c, 0.35))
      screen(s, x + 1.75, y + 0.94, z - 0.1, 0.86, 0.52, light)
      kit.box(x + 1.7, x + 1.8, y + 0.78, y + 0.95, z - 0.14, z - 0.08, ink, { ink: 0.5 })
      kit.panel(x + 0.3, x + 0.62, y + 0.78, y + 0.98, z + 0.2, 0xffffff)
      if (rng.chance(0.75)) person(s, x + 0.85, y, z + 0.62, true)
      chair(s, x + 0.82, y, z + 0.62, c)
      if (i % 3 === 1) plant(s, x + 3, y, -5.6)
    }
  },
  pasillo(s, x0, x1, y) {
    const { kit, theme, ink } = s, w = x1 - x0
    kit.panel(x0, x1, y, y + 1.05, WALL + 0.012, shade(COLORS.pasillo(theme)[0], -0.22))
    let i = 0
    for (let x = x0 + 1; x < x1 - 1.8; x += 3.1, i++) {
      const kind = i % 4
      if (kind === 0) {
        kit.panel(x - 0.08, x + 1.28, y, y + 2.46, WALL + 0.02, ink)
        kit.panel(x, x + 1.2, y, y + 2.38, WALL + 0.03, theme.prop[0])
        kit.panel(x + 0.22, x + 0.98, y + 1.4, y + 2.1, WALL + 0.036, pane(theme), 0.8)
        kit.ball(x + 1.05, y + 1.05, WALL + 0.08, 0.05, 0.05, 0.05, theme.trims[1], { detail: 6, ink: 0.5 })
      } else if (kind === 1) {
        for (let k = 0; k < 4; k++) {
          kit.box(x + k * 0.52, x + k * 0.52 + 0.5, y, y + 1.95, WALL, WALL + 0.45, theme.prop[(k + 2) % 4], { ink: 0.9 })
          for (let r = 0; r < 3; r++) kit.panel(x + k * 0.52 + 0.12, x + k * 0.52 + 0.38, y + 1.6 + r * 0.08, y + 1.63 + r * 0.08, WALL + 0.456, ink)
          kit.panel(x + k * 0.52 + 0.4, x + k * 0.52 + 0.44, y + 0.9, y + 1.1, WALL + 0.456, ink)
        }
      } else if (kind === 2) {
        poster(s, x + 0.9, y + 1.5, 1.3)
        kit.tube([x + 2.2, y, -6.2], [x + 2.2, y + 0.95, -6.2], 0.2, 0.2, 0xffffff, { sides: 10 })
        kit.tube([x + 2.2, y + 0.95, -6.2], [x + 2.2, y + 1.45, -6.2], 0.18, 0.2, 0x8fd8ff, { sides: 10, glow: 0.4 })
      } else {
        kit.box(x, x + 0.34, y + 1, y + 1.7, WALL, WALL + 0.16, 0xff3b3b)
        plant(s, x + 1.4, y, -6, 1.15)
      }
    }
    kit.floor([[x0, -1.7], [x1, -1.7], [x1, -1.95], [x0, -1.95]], y + 0.016, theme.accents[0], 0.4)
    kit.floor([[x0, 1.7], [x1, 1.7], [x1, 1.5], [x0, 1.5]], y + 0.016, theme.accents[0], 0.4)
    if (w > 14) person(s, x0 + w * 0.62, y, -4.8, false, -1)
  },
  sala(s, x0, x1, y) {
    const { kit, prints, halos, theme, ink } = s, cx = (x0 + x1) / 2, w = Math.min(5.4, (x1 - x0) * 0.42)
    kit.box(cx - w / 2 - 0.1, cx + w / 2 + 0.1, y + 1.45, y + 3.6, WALL, WALL + 0.12, { front: 0x24211f })
    prints.flat(s.art.reunion, cx, y + 2.525, WALL + 0.14, w, 2)
    halos.add(cx, y + 2.4, WALL + 0.4, w * 1.7, 5, theme.accents[1], 0.3)
    const long = Math.min(8, (x1 - x0) * 0.6), z = -4.2
    kit.box(cx - long / 2, cx + long / 2, y + 0.72, y + 0.84, z - 0.75, z + 0.75, { front: theme.prop[3], top: shade(theme.prop[3], 0.35) })
    for (const d of [-0.36, 0.36]) kit.box(cx + long * d - 0.12, cx + long * d + 0.12, y, y + 0.72, z - 0.3, z + 0.3, ink, { ink: 0.6 })
    for (let i = 0, x = cx - long / 2 + 0.6; x < cx + long / 2 - 0.2; x += 1.45, i++) {
      if (i % 3 !== 2) person(s, x, y, z - 1.05, true, i % 2 ? -1 : 1)
      chair(s, x, y, z + 1.12, theme.prop[i % 3], i % 2 ? -1 : 1)
      if (i % 2) kit.tube([x + 0.3, y + 0.84, z + 0.2], [x + 0.3, y + 1.02, z + 0.2], 0.06, 0.075, 0xffffff, { sides: 8, ink: 0.7 })
      else kit.box(x, x + 0.44, y + 0.84, y + 0.87, z + 0.1, z + 0.42, 0xffffff, { ink: 0.5 })
    }
    for (const side of [x0 + 1.4, x1 - 3.2]) window(s, side, y + 1.5, 1.8, 1.9)
  },
  cafeteria(s, x0, x1, y) {
    const { kit, prints, halos, theme, ink } = s, w = x1 - x0, counter = Math.min(6, w * 0.45), a = x0 + 1
    kit.box(a, a + counter, y, y + 1, -6.1, -5.3, { front: theme.prop[2], top: 0xffffff })
    for (let x = a + 0.1; x < a + counter - 0.2; x += 0.5) kit.panel(x, x + 0.06, y + 0.12, y + 0.86, -5.294, shade(theme.prop[2], -0.3))
    kit.box(a + 0.5, a + 1.4, y + 1, y + 1.85, -6, -5.5, 0xd9e4ee)
    kit.panel(a + 0.62, a + 1.28, y + 1.5, y + 1.72, -5.494, theme.accents[1], 1)
    kit.tube([a + 0.95, y + 1, -5.42], [a + 0.95, y + 1.17, -5.42], 0.06, 0.075, 0xffffff, { sides: 8 })
    for (let i = 0; i < 4; i++) kit.tube([a + 2 + i * 0.34, y + 1, -5.7], [a + 2 + i * 0.34, y + 1.2, -5.7], 0.08, 0.1, theme.prop[i], { sides: 8 })
    const mw = 3.2
    kit.panel(a + counter / 2 - mw / 2 - 0.08, a + counter / 2 + mw / 2 + 0.08, y + 2.1, y + 3.78, WALL + 0.02, ink)
    prints.flat(s.art.menu, a + counter / 2, y + 2.94, WALL + 0.04, mw, 1.52)
    const b = a + counter + 0.6
    kit.box(b, b + 1.5, y, y + 2.5, WALL, WALL + 1, theme.prop[0])
    kit.panel(b + 0.12, b + 1, y + 0.75, y + 2.3, WALL + 1.01, 0x1f1d1c)
    for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) kit.panel(b + 0.18 + k * 0.2, b + 0.32 + k * 0.2, y + 0.85 + r * 0.36, y + 1.08 + r * 0.36, WALL + 1.02, [theme.accents[0], theme.accents[2], theme.prop[2], theme.accents[1]][(r + k) % 4], 0.9)
    halos.add(b + 0.7, y + 1.5, WALL + 1.2, 3.4, 3.4, theme.accents[1], 0.32)
    for (let x = b + 3.2; x < x1 - 1.2; x += 3.6) {
      kit.tube([x, y + 0.72, -4.4], [x, y + 0.8, -4.4], 0.62, 0.62, 0xffffff, { sides: 16 })
      kit.tube([x, y, -4.4], [x, y + 0.72, -4.4], 0.06, 0.06, ink, { sides: 6 })
      chair(s, x - 0.95, y, -4.4, theme.prop[2])
      chair(s, x + 0.95, y, -4.4, theme.prop[0], -1)
      person(s, x - 0.95, y, -4.3, true)
      window(s, x - 0.9, y + 1.6, 1.8, 1.7)
    }
  },
  recepcion(s, x0, x1, y) {
    const { kit, prints, halos, theme, ink } = s, cx = x0 + (x1 - x0) * 0.42
    kit.box(cx - 2, cx + 2, y, y + 1.12, -5.4, -4.6, { front: theme.accents[0], top: 0xffffff })
    kit.panel(cx - 1.85, cx + 1.85, y + 0.2, y + 0.26, -4.594, 0xffffff, 1)
    person(s, cx - 0.4, y + 0.12, -5.9, false)
    screen(s, cx + 0.7, y + 1.14, -5, 0.8, 0.5, theme.windowsLit[0])
    kit.box(cx - 2.2, cx + 2.2, y + 2.2, y + 3.5, WALL, WALL + 0.1, { front: shade(theme.depth, -0.2) })
    prints.flat(s.art.logo, cx, y + 2.85, WALL + 0.12, 4.2, 1.2, 0.33)
    halos.add(cx, y + 2.85, WALL + 0.4, 7, 4, theme.accents[0], 0.4, 0.33)
    const b = x1 - 4.4
    kit.box(b, b + 2.6, y + 0.12, y + 0.5, -5.6, -4.6, theme.prop[0])
    kit.box(b, b + 2.6, y + 0.5, y + 1.05, -5.8, -5.4, theme.prop[0])
    for (const dx of [0, 2.4]) kit.box(b + dx, b + dx + 0.2, y + 0.12, y + 0.72, -5.7, -4.6, shade(theme.prop[0], -0.15))
    kit.box(b - 0.1, b + 2.7, y, y + 0.12, -5.6, -4.7, ink, { ink: 0.4 })
    plant(s, x0 + 0.9, y, -5.6, 1.5)
    plant(s, x1 - 1, y, -5.8, 1.5)
  },
  servidores(s, x0, x1, y, top) {
    const { kit, theme, rng, halos } = s
    let i = 0
    for (let x = x0 + 0.5; x < x1 - 1.2; x += 1.32, i++) {
      if (i % 6 === 5) continue
      const c = i % 2 ? 0x333a42 : 0x2b3138, h = 2.7
      kit.box(x, x + 1.24, y, y + h, -6.2, -5, { front: c, top: shade(c, 0.4), side: shade(c, -0.2) })
      for (let r = 0; r < 9; r++) {
        kit.panel(x + 0.1, x + 1.14, y + 0.18 + r * 0.27, y + 0.36 + r * 0.27, -4.994, shade(c, 0.13))
        for (let k = 0; k < 4; k++) if (rng.chance(0.7)) kit.panel(x + 0.17 + k * 0.13, x + 0.25 + k * 0.13, y + 0.23 + r * 0.27, y + 0.3 + r * 0.27, -4.988, rng.pick(theme.accents), 1)
      }
      if (i % 3 === 1) halos.add(x + 0.6, y + 1.4, -4.6, 4.6, 4.6, theme.accents[i % 2], 0.2)
    }
    for (const [k, h] of [0.55, 0.8].entries()) kit.tube([x0, top - h, -4.6 + k * 0.4], [x1, top - h, -4.6 + k * 0.4], 0.09, 0.09, [theme.accents[0], theme.prop[2]][k], { sides: 6, caps: false, glow: 0.35 })
    kit.floor([[x0, -4.4], [x1, -4.4], [x1, -4.2], [x0, -4.2]], y + 0.016, theme.accents[0], 0.9)
  },
  laboratorio(s, x0, x1, y) {
    const { kit, prints, halos, theme, ink } = s
    let i = 0
    for (let x = x0 + 0.9; x < x1 - 2.8; x += 4.1, i++) {
      if (i % 2) window(s, x + 0.4, y + 1.6, 2, 1.7)
      else {
        kit.panel(x - 0.02, x + 2.72, y + 1.52, y + 3.22, WALL + 0.02, ink)
        prints.flat(s.art.bugs, x + 1.35, y + 2.37, WALL + 0.04, 2.64, 1.62)
      }
      kit.box(x, x + 3, y + 0.86, y + 0.96, -5.4, -4.2, { front: 0xffffff, top: 0xffffff })
      kit.box(x + 0.1, x + 0.9, y, y + 0.86, -5.3, -4.3, theme.prop[i % 4])
      kit.box(x + 2.8, x + 2.9, y, y + 0.86, -5.3, -4.3, ink, { ink: 0.6 })
      kit.tube([x + 0.5, y + 0.96, -4.7], [x + 0.5, y + 1.5, -4.7], 0.2, 0.2, 0xbdf7dc, { sides: 12, glow: 0.4 })
      kit.ball(x + 0.5, y + 1.15, -4.55, 0.12, 0.09, 0.09, 0xcf6a5a, { detail: 8, glow: 0.4 })
      kit.tube([x + 0.5, y + 1.5, -4.7], [x + 0.5, y + 1.58, -4.7], 0.21, 0.21, ink, { sides: 12, ink: 0.4 })
      halos.add(x + 0.5, y + 1.2, -4.3, 1.8, 1.8, theme.accents[1], 0.5)
      for (let k = 0; k < 3; k++) screen(s, x + 1.25 + k * 0.5, y + 0.98, -4.6, 0.36, 0.58, theme.windowsLit[k % theme.windowsLit.length])
      if (i % 2 === 0) person(s, x + 1.7, y, -5.9, false, i % 4 ? -1 : 1)
    }
  },
}

export function shadeAt(theme: Theme, roof: Roof, x: number) {
  const room = roof.rooms!.find((r) => x < r.x1) ?? roof.rooms![0]
  return mixHex(COLORS[room.kind](theme)[1], theme.ink, 0.34)
}

export function office(s: Scene, roof: Roof, top: number) {
  const { kit, halos, theme, ink } = s, rooms = roof.rooms!
  rooms.forEach((room, i) => {
    const { x0, x1, kind } = room, { y } = roof, [wall, floor] = COLORS[kind](theme), dark = kind === 'servidores'
    kit.box(x0, x1, y + 0.001, top, BACK, WALL, { front: wall }, { skip: 'btk', ink: 0 })
    kit.panel(x0, x1, y, y + 0.14, WALL + 0.014, shade(wall, -0.42))
    kit.panel(x0, x1, top - 0.34, top, WALL + 0.014, shade(wall, -0.26))
    kit.floor([[x0, FRONT], [x1, FRONT], [x1, BACK], [x0, BACK]], y + 0.01, floor)
    for (let x = x0 + 1.7; x < x1 - 0.2; x += 1.7) kit.floor([[x, FRONT], [x + 0.035, FRONT], [x + 0.035, BACK], [x, BACK]], y + 0.013, shade(floor, -0.14))
    for (const z of [-3.2, -1, 1.2]) kit.floor([[x0, z], [x1, z], [x1, z - 0.035], [x0, z - 0.035]], y + 0.013, shade(floor, -0.14))
    PAINT[kind](s, x0, x1, y, Math.min(top, y + 4.1))
    const count = Math.max(1, Math.round((x1 - x0) / 5.4)), step = (x1 - x0) / count
    for (let k = 0; k < count; k++) {
      const x = x0 + (k + 0.5) * step, drop = Math.max(0.16, top - y - 4.1 + 0.16), lamp = dark ? theme.accents[0] : 0xffffff
      if (drop > 0.5) for (const dx of [-0.8, 0.8]) kit.tube([x + dx, top - drop, -1.6], [x + dx, top, -1.6], 0.02, 0.02, ink, { sides: 4, ink: 0 })
      kit.box(x - 1, x + 1, top - drop - 0.14, top - drop, -1.95, -1.25, lamp, { glow: 1, ink: 0.7 })
      halos.add(x, top - drop - 0.5, -0.6, 7, 5.4, dark ? theme.accents[0] : theme.windowsLit[2], dark ? 0.2 : 0.26)
      halos.floor(x, y + 0.03, -0.6, 4.6, 3.6, dark ? theme.accents[0] : 0xffffff, 0.16)
    }
    if (i === 0) return
    // Entre salas queda el marco de la puerta: el muro se corta por delante para que se vea al corredor.
    const frame = theme.trims[1]
    kit.box(x0 - 0.09, x0 + 0.09, y, top, BACK, -1.9, { front: shade(wall, -0.1), side: shade(wall, -0.24) }, { ink: 0.9 })
    kit.box(x0 - 0.13, x0 + 0.13, y, y + 3.55, -1.9, -1.66, frame, { ink: 0.9 })
    kit.box(x0 - 0.13, x0 + 0.13, y + 3.4, y + 3.6, -1.9, 1.9, frame, { ink: 0.9 })
    kit.box(x0 - 0.07, x0 + 0.07, y + 3.6, top, -1.9, 1.7, { front: shade(wall, -0.16), side: shade(wall, -0.24) }, { ink: 0.8 })
  })
}
