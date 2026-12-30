import * as THREE from 'three'
import type { Level } from '../../sim/level'
import { inkMaterial, outlineMaterial } from '../ink'
import { Kit, shade } from './kit'
import { createRandom, type Random } from './random'
import type { Theme } from './themes'

type Rest = 'flat' | 'side' | 'box' | 'up'
interface Kind { size: number; mass: number; bounce: number; rest: Rest; build: (kit: Kit) => void }
export type Bit = 'shard' | 'sheet' | 'ball' | 'cup' | 'can' | 'carton' | 'splinter' | 'clay' | 'leaf' | 'chair' | 'cone'

interface Piece {
  kind: Bit
  x: number; y: number; z: number
  vx: number; vy: number; vz: number
  rx: number; ry: number; rz: number
  wx: number; wy: number; wz: number
  scale: number
  color: THREE.Color
  awake: boolean
  touched: number
  home?: [x: number, y: number, z: number, rx: number, ry: number, rz: number]
}
export interface Mover { x: number; y: number; z: number; vx?: number }
export interface Splash { x: number; y: number; force: number }

const FILL = inkMaterial({ glow: true, rim: 0.1, from: 0.7 })
const LINE = outlineMaterial(0.8)
const prism = (kit: Kit, points: [number, number][], thick: number, c: number) => {
  const m = new THREE.Matrix4().makeRotationX(-Math.PI / 2)
  kit.place(m)
  kit.poly(points, thick / 2, c, 0.35)
  kit.place(new THREE.Matrix4().makeRotationX(Math.PI / 2))
  kit.poly(points.map(([x, y]) => [x, -y] as [number, number]).reverse(), thick / 2, c, 0.35)
  kit.place(null)
}

const KINDS: Record<Bit, Kind> = {
  shard: { size: 0.12, mass: 0.5, bounce: 0.34, rest: 'flat', build: (k) => prism(k, [[-0.5, -0.34], [0.42, -0.5], [0.12, 0.6]], 0.05, 0xffffff) },
  sheet: { size: 0.05, mass: 0.12, bounce: 0, rest: 'flat', build: (k) => {
    k.box(-0.16, 0.16, -0.006, 0.006, -0.21, 0.21, { front: 0xffffff }, { ink: 0.7 })
    k.place(new THREE.Matrix4().makeRotationX(-Math.PI / 2))
    for (let i = 0; i < 4; i++) k.panel(-0.11, i === 3 ? 0.02 : 0.11, 0.11 - i * 0.08, 0.13 - i * 0.08, 0.008, 0x8d8a86)
    k.place(null)
  } },
  ball: { size: 0.09, mass: 0.25, bounce: 0.4, rest: 'box', build: (k) => k.ball(0, 0, 0, 0.1, 0.085, 0.1, 0xffffff, { detail: 6, ink: 0.7 }) },
  cup: { size: 0.075, mass: 0.35, bounce: 0.35, rest: 'side', build: (k) => {
    k.tube([0, -0.11, 0], [0, 0.11, 0], 0.06, 0.082, 0xffffff, { sides: 9, ink: 0.7 })
    k.tube([0, -0.04, 0], [0, 0.05, 0], 0.074, 0.082, 0xb87a4a, { sides: 9, ink: 0 })
  } },
  can: { size: 0.07, mass: 0.4, bounce: 0.45, rest: 'side', build: (k) => {
    k.tube([0, -0.1, 0], [0, 0.1, 0], 0.07, 0.07, 0xffffff, { sides: 9, ink: 0.7 })
    k.tube([0, 0.1, 0], [0, 0.115, 0], 0.055, 0.05, 0xcfd2d2, { sides: 9, ink: 0 })
  } },
  carton: { size: 0.2, mass: 0.7, bounce: 0.22, rest: 'box', build: (k) => {
    k.box(-0.22, 0.22, -0.18, 0.18, -0.2, 0.2, { front: 0xffffff }, { ink: 0.9 })
    k.panel(-0.04, 0.04, -0.18, 0.18, 0.202, 0xd9c29a)
  } },
  splinter: { size: 0.05, mass: 0.5, bounce: 0.3, rest: 'flat', build: (k) => k.box(-0.34, 0.3, -0.03, 0.03, -0.07, 0.06, { front: 0xffffff }, { ink: 0.8 }) },
  clay: { size: 0.08, mass: 0.7, bounce: 0.2, rest: 'flat', build: (k) => k.box(-0.16, 0.14, -0.04, 0.04, -0.12, 0.13, { front: 0xffffff }, { ink: 0.8 }) },
  leaf: { size: 0.03, mass: 0.1, bounce: 0, rest: 'flat', build: (k) => prism(k, [[-0.16, 0], [0, -0.07], [0.17, 0], [0, 0.07]], 0.01, 0xffffff) },
  chair: { size: 0.36, mass: 1, bounce: 0, rest: 'up', build: (k) => {
    k.box(-0.24, 0.22, 0.4, 0.49, -0.24, 0.24, 0xffffff)
    k.box(-0.31, -0.23, 0.5, 1.02, -0.22, 0.22, 0xffffff)
    k.tube([0, 0.08, 0], [0, 0.4, 0], 0.035, 0.035, 0x2b2827, { sides: 6, ink: 0.6 })
    k.box(-0.25, 0.25, 0.03, 0.09, -0.045, 0.045, 0x2b2827, { ink: 0.6 })
    k.box(-0.045, 0.045, 0.03, 0.09, -0.25, 0.25, 0x2b2827, { ink: 0.6 })
  } },
  cone: { size: 0.17, mass: 0.8, bounce: 0.3, rest: 'side', build: (k) => {
    k.box(-0.19, 0.19, -0.27, -0.22, -0.19, 0.19, 0x3a3533, { ink: 0.8 })
    k.tube([0, -0.22, 0], [0, 0.3, 0], 0.13, 0.03, 0xffffff, { sides: 10, ink: 0.8 })
    k.tube([0, -0.05, 0], [0, 0.08, 0], 0.103, 0.079, 0xf7f1e4, { sides: 10, ink: 0 })
  } },
}
const NAMES = Object.keys(KINDS) as Bit[]
const near = (v: number, step: number) => Math.round(v / step) * step
const GRAVITY = 17

export class Debris {
  readonly group = new THREE.Group()
  readonly splashes: Splash[] = []
  private readonly meshes = {} as Record<Bit, { fill: THREE.InstancedMesh; line: THREE.InstancedMesh; max: number }>
  private readonly litter: Piece[] = []
  private readonly loose: Piece[] = []
  private readonly puddles: { x: number; y: number; w: number; wet: boolean }[] = []
  private readonly seen: { x: number; vx: number }[] = []
  private readonly m = new THREE.Matrix4()
  private readonly q = new THREE.Quaternion()
  private readonly e = new THREE.Euler()
  private readonly v = new THREE.Vector3()
  private readonly s = new THREE.Vector3()
  private next = 0

  constructor(private readonly level: Level, private readonly theme: Theme, seed: number) {
    for (const name of NAMES) {
      const kit = new Kit()
      KINDS[name].build(kit)
      const geometry = kit.build(), max = name === 'shard' ? 190 : name === 'sheet' || name === 'splinter' ? 90 : 48
      const fill = new THREE.InstancedMesh(geometry, FILL, max), line = new THREE.InstancedMesh(geometry, LINE, max)
      fill.setColorAt(0, new THREE.Color())
      line.instanceMatrix = fill.instanceMatrix
      fill.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
      fill.count = line.count = 0
      fill.frustumCulled = line.frustumCulled = false
      this.group.add(fill, line)
      this.meshes[name] = { fill, line, max }
    }
    this.scatter(createRandom(seed))
  }

  private scatter(rng: Random) {
    const { theme } = this, busy = [...this.level.blocks, ...this.level.beams]
    for (const roof of this.level.roofs) {
      if (roof.kind === 'awning') continue
      const inside = roof.kind === 'interior', kinds: Bit[] = inside ? ['sheet', 'sheet', 'sheet', 'ball', 'cup', 'chair', 'carton'] : theme.rain ? ['can', 'cup', 'carton', 'cone', 'can'] : ['leaf', 'leaf', 'can', 'sheet', 'carton', 'cone', 'cup']
      for (let x = Math.max(roof.x0 + 2.4, 0); x < roof.x1 - 1.2; x += rng.range(1.5, 4.2)) {
        if (busy.some((b) => x > b.x0 - 1 && x < b.x1 + 1)) continue
        const kind = rng.pick(kinds), big = kind === 'chair' || kind === 'carton' || kind === 'cone', count = kind === 'sheet' || kind === 'leaf' ? rng.int(2, 5) : 1
        for (let i = 0; i < count; i++) {
          const z = big ? rng.pick([-1, 1]) * rng.range(0.62, 1.15) : rng.range(-1.1, 1.3)
          const piece = this.make(kind, x + rng.range(-0.6, 0.6), roof.y + this.stand(kind), z, rng)
          piece.home = [piece.x, piece.y, piece.z, piece.rx, piece.ry, piece.rz]
          this.litter.push(piece)
        }
      }
      if (theme.rain && !inside) for (let x = Math.max(roof.x0 + 4, 2); x < roof.x1 - 3; x += rng.range(6, 13)) this.puddles.push({ x, y: roof.y, w: rng.range(1.3, 2.4), wet: false })
    }
  }

  get pools() {
    return this.puddles
  }

  private stand(kind: Bit) {
    return kind === 'chair' ? 0 : kind === 'cone' ? 0.27 : KINDS[kind].size * 0.6
  }

  private tint(kind: Bit, rng: Random) {
    const { prop, accents, windowsLit } = this.theme
    const c = kind === 'shard' ? rng.pick([0xd5e6e8, 0xf4fafa, 0xb7d0d6]) : kind === 'sheet' ? rng.pick([0xfffdf6, 0xf5efe0, windowsLit[0]]) : kind === 'ball' || kind === 'cup' ? 0xfaf5ea
      : kind === 'can' ? rng.pick(accents) : kind === 'carton' ? rng.pick([0xc99f6a, 0xb98c5a]) : kind === 'splinter' ? rng.pick([0xc98f55, 0xa8713f]) : kind === 'clay' ? 0xb8573f
        : kind === 'leaf' ? rng.pick([0xa8783a, 0xc49a4a, 0x7f8a4a]) : kind === 'cone' ? 0xdd6b2f : rng.pick(prop)
    return new THREE.Color(kind === 'chair' ? shade(c, -0.08) : c)
  }

  private make(kind: Bit, x: number, y: number, z: number, rng: Random): Piece {
    return {
      kind, x, y, z, vx: 0, vy: 0, vz: 0, rx: 0, ry: rng.range(0, 6.3), rz: KINDS[kind].rest === 'side' && kind !== 'cone' ? Math.PI / 2 : 0, wx: 0, wy: 0, wz: 0,
      scale: kind === 'shard' ? rng.range(0.24, 0.8) : rng.range(0.85, 1.2), color: this.tint(kind, rng), awake: false, touched: 0,
    }
  }

  // Suelta pedazos nuevos; cuando se llena el cupo se reciclan los más viejos.
  burst(kind: Bit, count: number, x: number, y: number, options: { z?: [number, number]; tall?: number; wide?: number; vx?: number; vy?: number; speed?: number } = {}) {
    const { z = [-0.8, 0.8], tall = 0.4, wide = 0.3, vx = 3, vy = 3, speed = 2 } = options, rng = { range: (a: number, b: number) => a + Math.random() * (b - a), pick: <T>(l: T[]) => l[Math.floor(Math.random() * l.length)] } as Random
    for (let i = 0; i < count; i++) {
      const p = this.make(kind, x + rng.range(-wide, wide), y + rng.range(0, tall), rng.range(z[0], z[1]), rng)
      Object.assign(p, {
        vx: vx * rng.range(0.25, 1.15) + rng.range(-speed, speed), vy: vy * rng.range(0.2, 1.2) + rng.range(-1, 1), vz: Math.sign(p.z || 1) * rng.range(0, speed) * 0.9,
        rx: rng.range(0, 6.3), rz: rng.range(0, 6.3), wx: rng.range(-14, 14), wy: rng.range(-9, 9), wz: rng.range(-14, 14), awake: true, touched: 0.35,
      })
      if (this.loose.length < 230) this.loose.push(p)
      else this.loose[this.next++ % 230] = p
    }
  }

  reset() {
    this.loose.length = this.seen.length = this.splashes.length = 0
    for (const p of this.litter) {
      ;[p.x, p.y, p.z, p.rx, p.ry, p.rz] = p.home!
      p.vx = p.vy = p.vz = p.wx = p.wy = p.wz = p.touched = 0
      p.awake = false
    }
  }

  private floor(x: number) {
    for (const r of this.level.roofs) if (x < r.x1) return x >= r.x0 ? r.y : -1e6
    return -1e6
  }

  private push(p: Piece, who: Mover, vx: number, force: number) {
    const kind = KINDS[p.kind], side = Math.sign(p.z - who.z) || (Math.random() < 0.5 ? 1 : -1), light = 1 - kind.mass * 0.45
    p.vx = vx * (0.34 + Math.random() * 0.42) * force * light + p.vx * 0.3
    p.vz = side * (1.1 + Math.random() * 2.1) * force * (kind.rest === 'up' ? 1.15 : light)
    p.vy = kind.rest === 'up' ? 0 : (1.4 + Math.random() * 2.6) * force * light
    p.wx = (Math.random() - 0.5) * 16
    p.wy = (Math.random() - 0.5) * (kind.rest === 'up' ? 13 : 9)
    p.wz = -(4 + Math.random() * 9) * light
    p.awake = true
    p.touched = 0.4
  }

  private move(p: Piece, dt: number) {
    const kind = KINDS[p.kind], light = p.kind === 'sheet' || p.kind === 'leaf'
    p.vy -= GRAVITY * (light ? 0.4 : 1) * dt
    if (light) {
      const k = Math.exp(-2.4 * dt)
      p.vx *= k
      p.vz = p.vz * k + Math.sin(p.x * 3 + p.y * 5) * 2.2 * dt
      p.vy = Math.max(p.vy, -1.9)
    }
    p.x += p.vx * dt
    p.y += p.vy * dt
    p.z += p.vz * dt
    p.rx += p.wx * dt
    p.ry += p.wy * dt
    p.rz += p.wz * dt
    if (p.z < -3.4 || p.z > 2.05) {
      p.z = Math.max(-3.4, Math.min(2.05, p.z))
      p.vz *= -0.3
    }
    const ground = this.floor(p.x) + (kind.rest === 'up' ? 0 : p.kind === 'cone' ? 0.17 : kind.size * 0.6 * Math.min(1, p.scale))
    if (p.y > ground || p.y < ground - 0.8) return
    p.y = ground
    p.vy = p.vy < -1.4 ? -p.vy * kind.bounce : 0
    const drag = Math.exp(-(kind.rest === 'up' ? 1.7 : p.kind === 'can' || p.kind === 'cup' ? 2 : 5.5) * dt)
    p.vx *= drag
    p.vz *= drag
    p.wx *= drag
    p.wy *= drag
    p.wz *= drag
    if (kind.rest !== 'up') {
      const k = 1 - Math.exp(-14 * dt), step = kind.rest === 'flat' ? Math.PI : kind.rest === 'box' ? Math.PI / 2 : 0
      p.rx += (step ? near(p.rx, step) - p.rx : near(p.rx, Math.PI) - p.rx) * k
      p.rz += (step ? near(p.rz, step) - p.rz : near(p.rz - Math.PI / 2, Math.PI) + Math.PI / 2 - p.rz) * k
    }
    if (Math.abs(p.vx) + Math.abs(p.vz) + Math.abs(p.vy) < 0.06) p.awake = false
  }

  update(dt: number, movers: Mover[]) {
    const { meshes, m, q, e, v, s } = this, at = movers[0].x
    movers.forEach((who, i) => {
      const seen = (this.seen[i] ??= { x: who.x, vx: 0 })
      if (dt > 0) seen.vx = Math.max(-14, Math.min(14, (who.x - seen.x) / dt))
      if (Math.abs(who.x - seen.x) > 3) seen.vx = 0
      seen.x = who.x
      if (i === 0) for (const p of this.puddles) {
        const inside = Math.abs(p.x - who.x) < p.w * 0.6 && Math.abs(who.y - p.y) < 0.3
        if (inside && !p.wet) this.splashes.push({ x: who.x, y: p.y, force: Math.min(1, Math.abs(seen.vx) / 9) })
        p.wet = inside
      }
    })
    for (const name of NAMES) meshes[name].fill.count = 0
    for (const list of [this.litter, this.loose]) for (const p of list) {
      if (p.x < at - 24 || p.x > at + 34 || p.y < at - 1e5) continue
      p.touched -= dt
      if (p.touched <= 0) for (let i = 0; i < movers.length; i++) {
        const who = movers[i], vx = this.seen[i].vx
        if (Math.abs(vx) < 1.5 || Math.abs(p.x - who.x - 0.15) > 0.5 || Math.abs(p.z - who.z) > 1.15 || p.y < who.y - 0.3 || p.y > who.y + 1.7) continue
        this.push(p, who, vx, i ? 0.6 : 1)
        break
      }
      if (p.awake && dt > 0) this.move(p, dt)
      const mesh = meshes[p.kind]
      if (mesh.fill.count >= mesh.max || p.y < -900) continue
      m.compose(v.set(p.x, p.y, p.z), q.setFromEuler(e.set(p.rx, p.ry, p.rz)), s.setScalar(p.scale))
      mesh.fill.setMatrixAt(mesh.fill.count, m)
      mesh.fill.setColorAt(mesh.fill.count++, p.color)
    }
    for (const name of NAMES) {
      const { fill, line } = meshes[name]
      line.count = fill.count
      fill.visible = line.visible = fill.count > 0
      if (!fill.count) continue
      fill.instanceMatrix.needsUpdate = true
      fill.instanceColor!.needsUpdate = true
    }
  }

  dispose() {
    for (const name of NAMES) {
      this.meshes[name].fill.geometry.dispose()
      this.meshes[name].fill.dispose()
    }
  }
}
