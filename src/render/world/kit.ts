import * as THREE from 'three'

export type Faces = { front: number; top?: number; side?: number; bottom?: number; back?: number }
export interface BoxOptions { glow?: number; ink?: number; skip?: string }

const cache = new Map<number, [number, number, number]>()
const channels = (hex: number) => {
  let c = cache.get(hex)
  if (!c) {
    const color = new THREE.Color(hex)
    c = [color.r, color.g, color.b]
    cache.set(hex, c)
  }
  return c
}

export const shade = (hex: number, amount: number) => {
  const c = new THREE.Color(hex)
  if (amount < 0) c.multiplyScalar(1 + amount)
  else c.lerp(new THREE.Color(0xffffff), amount)
  return c.getHex()
}

export const mixHex = (a: number, b: number, t: number) => new THREE.Color(a).lerp(new THREE.Color(b), t).getHex()

export class Kit {
  private position: number[] = []
  private normal: number[] = []
  private hull: number[] = []
  private color: number[] = []
  private glow: number[] = []
  private index: number[] = []
  private matrix: THREE.Matrix4 | null = null
  private spin = new THREE.Matrix3()
  private p = new THREE.Vector3()

  get empty() {
    return this.index.length === 0
  }

  place(matrix: THREE.Matrix4 | null) {
    this.matrix = matrix
    if (matrix) this.spin.setFromMatrix4(matrix)
    return this
  }

  private vertex(x: number, y: number, z: number, nx: number, ny: number, nz: number, hx: number, hy: number, hz: number, c: number, glow: number) {
    const { p } = this
    if (this.matrix) {
      p.set(x, y, z).applyMatrix4(this.matrix)
      this.position.push(p.x, p.y, p.z)
      p.set(nx, ny, nz).applyMatrix3(this.spin).normalize()
      this.normal.push(p.x, p.y, p.z)
      const size = Math.hypot(hx, hy, hz)
      p.set(hx, hy, hz).applyMatrix3(this.spin).normalize().multiplyScalar(size)
      this.hull.push(p.x, p.y, p.z)
    } else {
      this.position.push(x, y, z)
      this.normal.push(nx, ny, nz)
      this.hull.push(hx, hy, hz)
    }
    this.color.push(...channels(c))
    this.glow.push(glow)
    return this.position.length / 3 - 1
  }

  box(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, faces: Faces | number, options: BoxOptions = {}) {
    const f = typeof faces === 'number' ? { front: faces } : faces
    const { glow = 0, ink = 1, skip = '' } = options
    const top = f.top ?? shade(f.front, 0.16), side = f.side ?? shade(f.front, -0.12), bottom = f.bottom ?? shade(f.front, -0.4), back = f.back ?? f.front
    const k = ink / Math.sqrt(3)
    const quad = (n: [number, number, number], corners: [number, number, number][], c: number) => {
      const ids = corners.map(([x, y, z]) =>
        this.vertex(x ? x1 : x0, y ? y1 : y0, z ? z1 : z0, n[0], n[1], n[2], (x ? 1 : -1) * k, (y ? 1 : -1) * k, (z ? 1 : -1) * k, c, glow))
      this.index.push(ids[0], ids[1], ids[2], ids[0], ids[2], ids[3])
    }
    if (!skip.includes('f')) quad([0, 0, 1], [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]], f.front)
    if (!skip.includes('t')) quad([0, 1, 0], [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]], top)
    if (!skip.includes('r')) quad([1, 0, 0], [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]], side)
    if (!skip.includes('l')) quad([-1, 0, 0], [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]], side)
    if (!skip.includes('b')) quad([0, -1, 0], [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]], bottom)
    if (!skip.includes('k')) quad([0, 0, -1], [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]], back)
    return this
  }

  panel(x0: number, x1: number, y0: number, y1: number, z: number, c: number, glow = 0) {
    const a = this.vertex(x0, y0, z, 0, 0, 1, 0, 0, 0, c, glow), b = this.vertex(x1, y0, z, 0, 0, 1, 0, 0, 0, c, glow)
    const d = this.vertex(x1, y1, z, 0, 0, 1, 0, 0, 0, c, glow), e = this.vertex(x0, y1, z, 0, 0, 1, 0, 0, 0, c, glow)
    this.index.push(a, b, d, a, d, e)
    return this
  }

  poly(points: [number, number][], z: number, c: number, glow = 0) {
    const ids = points.map(([x, y]) => this.vertex(x, y, z, 0, 0, 1, 0, 0, 0, c, glow))
    for (let i = 1; i < ids.length - 1; i++) this.index.push(ids[0], ids[i], ids[i + 1])
    return this
  }

  floor(points: [number, number][], y: number, c: number, glow = 0) {
    const ids = points.map(([x, z]) => this.vertex(x, y, z, 0, 1, 0, 0, 0, 0, c, glow))
    for (let i = 1; i < ids.length - 1; i++) this.index.push(ids[0], ids[i], ids[i + 1])
    return this
  }

  stroke(x0: number, y0: number, x1: number, y1: number, z: number, width: number, c = 0x1b1614, glow = 0) {
    const l = Math.hypot(x1 - x0, y1 - y0) || 1, nx = (-(y1 - y0) / l) * width * 0.5, ny = ((x1 - x0) / l) * width * 0.5
    return this.poly([[x0 - nx, y0 - ny], [x1 - nx, y1 - ny], [x1 + nx, y1 + ny], [x0 + nx, y0 + ny]], z, c, glow)
  }

  tube(a: [number, number, number], b: [number, number, number], r0: number, r1: number, c: number, options: { sides?: number; glow?: number; ink?: number; caps?: boolean } = {}) {
    const { sides = 10, glow = 0, ink = 1, caps = true } = options
    const from = new THREE.Vector3(...a), axis = new THREE.Vector3(...b).sub(from), length = axis.length()
    axis.normalize()
    const u = new THREE.Vector3(Math.abs(axis.y) > 0.9 ? 1 : 0, Math.abs(axis.y) > 0.9 ? 0 : 1, 0).cross(axis).normalize(), w = axis.clone().cross(u)
    const rings: number[][] = []
    for (const [t, r, end] of [[0, r0, -1], [1, r1, 1]]) {
      rings.push(Array.from({ length: sides }, (_, i) => {
        const angle = (i / sides) * Math.PI * 2, cu = Math.cos(angle), su = Math.sin(angle)
        const n = u.clone().multiplyScalar(cu).addScaledVector(w, su)
        const p = from.clone().addScaledVector(axis, t * length).addScaledVector(n, r)
        const h = n.clone().addScaledVector(axis, end * 0.7).normalize().multiplyScalar(ink)
        return this.vertex(p.x, p.y, p.z, n.x, n.y, n.z, h.x, h.y, h.z, c, glow)
      }))
    }
    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides
      this.index.push(rings[0][i], rings[0][j], rings[1][j], rings[0][i], rings[1][j], rings[1][i])
    }
    if (caps) {
      for (const [t, r, end] of [[0, r0, -1], [1, r1, 1]]) {
        const ids = Array.from({ length: sides }, (_, i) => {
          const angle = (i / sides) * Math.PI * 2
          const n = u.clone().multiplyScalar(Math.cos(angle)).addScaledVector(w, Math.sin(angle))
          const p = from.clone().addScaledVector(axis, t * length).addScaledVector(n, r)
          const h = n.addScaledVector(axis, end * 0.7).normalize().multiplyScalar(ink)
          return this.vertex(p.x, p.y, p.z, axis.x * end, axis.y * end, axis.z * end, h.x, h.y, h.z, c, glow)
        })
        for (let i = 1; i < sides - 1; i++) this.index.push(...(end > 0 ? [ids[0], ids[i], ids[i + 1]] : [ids[0], ids[i + 1], ids[i]]))
      }
    }
    return this
  }

  ball(x: number, y: number, z: number, rx: number, ry: number, rz: number, c: number, options: { glow?: number; ink?: number; detail?: number } = {}) {
    const { glow = 0, ink = 1, detail = 10 } = options
    const rows = Math.max(5, Math.round(detail * 0.7)), first = this.position.length / 3
    for (let i = 0; i <= rows; i++) {
      const v = (i / rows) * Math.PI
      for (let j = 0; j <= detail; j++) {
        const u = (j / detail) * Math.PI * 2
        const nx = Math.sin(v) * Math.cos(u), ny = Math.cos(v), nz = Math.sin(v) * Math.sin(u)
        this.vertex(x + nx * rx, y + ny * ry, z + nz * rz, nx, ny, nz, nx * ink, ny * ink, nz * ink, c, glow)
      }
    }
    for (let i = 0; i < rows; i++)
      for (let j = 0; j < detail; j++) {
        const a = first + i * (detail + 1) + j, b = a + detail + 1
        this.index.push(a, a + 1, b, b, a + 1, b + 1)
      }
    return this
  }

  build() {
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(this.position, 3))
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(this.normal, 3))
    geometry.setAttribute('hull', new THREE.Float32BufferAttribute(this.hull, 3))
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(this.color, 3))
    geometry.setAttribute('glow', new THREE.Float32BufferAttribute(this.glow, 1))
    geometry.setIndex(this.index)
    geometry.computeBoundingSphere()
    return geometry
  }
}
