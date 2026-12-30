import * as THREE from 'three'
import { ANKLE, ARM_REST, boneIndex, BONES, ELBOW, HIP, KNEE, SHOULDER, TOE, WRIST, type BoneName } from './skeleton'
import { capsule, ellipsoid, length, meshFromSdf, smax, smin, type Corner, type MeshData, type Sdf } from './surfaceNets'

type Rgb = [number, number, number]

export type Extra = 'headphones' | 'pack' | 'badge' | 'clipboard' | 'megaphone' | 'whistle' | 'tablet' | 'notes' | 'magnifier' | 'net' | 'confetti' | 'pen' | 'laptop'

export interface Look {
  height: number
  girth: number
  top: { kind: 'hoodie' | 'blazer' | 'coat' | 'polo' | 'turtleneck'; color: number; trim: number; inner: number }
  legs: number
  shoes: { color: number; sole: number; accent: number }
  skin: number
  hair: { kind: 'messy' | 'bob' | 'bun' | 'short' | 'curly' | 'tail' | 'bald' | 'cap' | 'party'; color: number; accent?: number }
  glasses?: number
  beard?: boolean
  lips?: number
  extras: Extra[]
}

const rgb = (hex: number): Rgb => {
  const linear = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
  return [linear((hex >> 16) / 255), linear(((hex >> 8) & 255) / 255), linear((hex & 255) / 255)]
}
const clamp = (v: number, min = 0, max = 1) => Math.min(max, Math.max(min, v))
const ramp = (v: number, from: number, to: number) => {
  const t = clamp((v - from) / (to - from))
  return t * t * (3 - 2 * t)
}
const box = (x: number, y: number, z: number, hx: number, hy: number, hz: number, r: number) => {
  const dx = Math.abs(x) - hx + r, dy = Math.abs(y) - hy + r, dz = Math.abs(z) - hz + r
  return length(Math.max(dx, 0), Math.max(dy, 0), Math.max(dz, 0)) + Math.min(Math.max(dx, dy, dz), 0) - r
}
const link = (x: number, y: number, z: number, a: Corner, ra: number, b: Corner, rb: number) =>
  capsule(x, y, z, a[0], a[1], a[2], ra, b[0], b[1], b[2], rb)

const S = SHOULDER, E = ELBOW, W = WRIST, H = HIP, K = KNEE, A = ANKLE
const DIAGONAL = Math.SQRT1_2
const alongArm = (y: number, z: number) => (S[1] - y) * DIAGONAL + (z - S[2]) * DIAGONAL
const WRIST_AT = alongArm(W[1], W[2])

const trunk = (g: number): Sdf => (x, y, z) => {
  let d = ellipsoid(x, y, z, 0.002, 1.255, 0, 0.122 + g * 0.35, 0.2, 0.178 + g * 0.25)
  d = smin(d, ellipsoid(x, y, z, 0.004 + g * 0.5, 1.04, 0, 0.112 + g, 0.165, 0.146 + g * 0.9), 0.1)
  return smin(d, capsule(x, y, z, -0.012, 1.4, 0.03, 0.066, -0.012, 1.383, 0.15, 0.07), 0.07)
}

const folds = (x: number, y: number, z: number) =>
  Math.sin(y * 46 + Math.sin(x * 17 + z * 9) * 1.7) * 0.0035 + Math.sin(y * 21 - z * 30 + x * 11) * 0.003

function top(look: Look): Sdf {
  const { kind } = look.top, body = trunk(look.girth)
  const loose = kind === 'hoodie' ? 0.018 : kind === 'coat' ? 0.016 : kind === 'blazer' ? 0.01 : 0.004
  const hem = kind === 'coat' ? 0.62 : kind === 'blazer' ? 0.83 : 0.875
  const sleeveEnd = kind === 'polo' ? 0.2 : WRIST_AT + 0.012
  return (x, y, zs) => {
    const z = Math.abs(zs), t = alongArm(y, z)
    let d = body(x, y, z) - loose
    if (kind === 'coat' || kind === 'blazer') {
      const skirt = ellipsoid(x, y, z, 0, 0.93, 0, 0.128 + look.girth + (0.95 - y) * 0.14, 0.4, 0.165 + look.girth * 0.8 + (0.95 - y) * 0.16)
      d = smin(d, smax(skirt, y - 1.05, 0.03), 0.05)
    }
    const bulk = kind === 'hoodie' ? 0.012 : kind === 'polo' ? 0.012 : 0.004
    const slouch = kind === 'hoodie' ? ramp(t, 0.36, 0.48) * ramp(t, 0.545, 0.5) * 0.012 : 0
    const sleeve = smin(link(x, y, z, S, 0.066 + bulk, E, 0.05 + bulk), link(x, y, z, E, 0.051 + bulk, W, 0.041 + bulk * 0.6), 0.025) - slouch
    d = smin(d, sleeve, 0.045)
    if (kind === 'hoodie') {
      d = smin(d, box(x - 0.118 - look.girth, y - 0.985, z, 0.03, 0.062, 0.1, 0.025), 0.012)
      d -= ramp(y, 0.905, 0.925) * ramp(y, 0.98, 0.93) * 0.008
    }
    if (kind === 'turtleneck') d = smin(d, capsule(x, y, z, -0.014, 1.42, 0, 0.066, 0, 1.488, 0, 0.062), 0.02)
    if (kind === 'blazer' || kind === 'coat' || kind === 'polo') {
      const collar = Math.abs(length(x + 0.014, (y - 1.436) * 1.3, z) - 0.083) - 0.012
      d = smin(d, smax(collar, Math.abs(y - 1.445 + x * 0.35) - 0.026, 0.01), 0.012)
    }
    d += folds(x, y, z) * (kind === 'turtleneck' || kind === 'polo' ? 0.5 : 1)
    d = smax(d, hem - y, 0.014)
    return smax(d, t - sleeveEnd, 0.01)
  }
}

const hood: Sdf = (x, y, z) => {
  let d = ellipsoid(x, y, z, -0.108, 1.405, 0, 0.075, 0.07, 0.13)
  const ring = length(length(x + 0.018, (y - 1.448 + x * 0.42) * 0.4, z) - 0.098, (y - 1.448 + x * 0.42) * 1.1, 0) - 0.03
  d = smin(d, ring, 0.04)
  return smax(d, -ellipsoid(x, y, z, -0.055, 1.52, 0, 0.09, 0.085, 0.085), 0.02) + folds(x, y, z)
}

function legs(look: Look): Sdf {
  const g = look.girth
  return (x, y, zs) => {
    const z = Math.abs(zs)
    let d = ellipsoid(x, y, z, 0.002 + g * 0.3, 0.945, 0, 0.112 + g * 0.8, 0.105, 0.142 + g * 0.8)
    d = smin(d, ellipsoid(x, y, z, -0.035, 0.89, 0.07, 0.092, 0.095, 0.078), 0.05)
    d = smin(d, link(x, y, z, [H[0], H[1] - 0.03, H[2]], 0.087 + g * 0.3, K, 0.062), 0.045)
    d = smin(d, link(x, y, z, K, 0.062, [A[0], A[1] + 0.03, A[2]], 0.05), 0.03)
    const bunch = ramp(y, 0.26, 0.14)
    d += Math.sin(y * 70 + Math.sin(x * 30) * 1.4) * 0.0045 * (0.35 + bunch) + folds(x, y, z) * 0.7
    return smax(d, 0.105 - y, 0.01)
  }
}

const shoes: Sdf = (x, y, zs) => {
  const z = Math.abs(zs) - A[2] - ramp(x, 0, 0.14) * 0.006
  const waist = 0.042 + ramp(x, -0.02, 0.09) * 0.01 - ramp(x, 0.12, 0.2) * 0.016
  const sole = box(x - 0.052, y - 0.021 - ramp(x, 0.12, 0.2) * 0.012, z, 0.142, 0.021, waist, 0.017)
  let upper = capsule(x, y, z, A[0] - 0.012, 0.085, 0, 0.05, A[0] - 0.004, 0.13, 0, 0.052)
  upper = smin(upper, ellipsoid(x, y, z, -0.042, 0.066, 0, 0.05, 0.05, 0.042), 0.03)
  upper = smin(upper, capsule(x, y, z, 0.02, 0.082, 0, 0.044, 0.132, 0.05, 0, 0.038), 0.04)
  const tongue = capsule(x, y, z, 0.052, 0.13, 0, 0.022, 0.034, 0.165, 0, 0.018)
  return smin(smax(smin(upper, tongue, 0.015), 0.02 - y, 0.01), sole, 0.006)
}

const hands: Sdf = (x, y, zs) => {
  const z = Math.abs(zs), t = alongArm(y, z) - WRIST_AT
  const s = (y - W[1]) * DIAGONAL + (z - W[2]) * DIAGONAL, p = x - W[0]
  let d = capsule(t, p, s, -0.05, 0, 0, 0.028, 0.015, 0, 0, 0.03)
  d = smin(d, ellipsoid(t, p, s, 0.055, 0.002, 0, 0.05, 0.046, 0.026), 0.02)
  for (let i = 0; i < 4; i++) {
    const side = -0.034 + i * 0.022, reach = i === 1 || i === 2 ? 0.012 : 0
    d = smin(d, capsule(t, p, s, 0.085, side, -0.002, 0.0145, 0.12 + reach, side * 1.05, -0.012, 0.013), 0.007)
    d = smin(d, capsule(t, p, s, 0.12 + reach, side * 1.05, -0.012, 0.013, 0.138 + reach, side, -0.034, 0.0115), 0.006)
  }
  return smin(d, capsule(t, p, s, 0.03, 0.036, -0.008, 0.018, 0.082, 0.064, -0.022, 0.0135), 0.014)
}

const face: Sdf = (x, y, zs) => {
  const z = Math.abs(zs)
  let d = ellipsoid(x, y, z, 0.004, 1.632, 0, 0.114, 0.122, 0.1)
  d = smin(d, ellipsoid(x, y, z, 0.034, 1.556, 0, 0.076, 0.064, 0.064), 0.05)
  d = smin(d, capsule(x, y, z, 0.106, 1.622, 0, 0.011, 0.135, 1.592, 0, 0.0185), 0.016)
  d = smin(d, ellipsoid(x, y, z, 0.066, 1.594, 0.042, 0.034, 0.026, 0.03), 0.02)
  d = smin(d, smax(ellipsoid(x, y, z, -0.006, 1.615, 0.106, 0.026, 0.036, 0.016), -ellipsoid(x, y, z, 0.002, 1.615, 0.122, 0.014, 0.022, 0.012), 0.006), 0.01)
  return smin(d, capsule(x, y, z, -0.014, 1.4, 0, 0.054, -0.002, 1.54, 0, 0.052), 0.03)
}

const lock = (x: number, y: number, z: number, from: Corner, to: Corner, r: number) => link(x, y, z, from, r, to, r * 0.25)

function hair(kind: Look['hair']['kind']): Sdf | null {
  const cap = (grow: number, brow: number): Sdf => (x, y, z) => {
    const d = ellipsoid(x, y, z, -0.008, 1.648, 0, 0.124 + grow, 0.13 + grow, 0.109 + grow)
    return smax(d, brow - y + ramp(x, -0.02, 0.075) * 0.1 - ramp(-x, 0.02, 0.09) * 0.075, 0.012)
  }
  switch (kind) {
    case 'messy': return (x, y, z) => {
      let d = cap(0.004, 1.632)(x, y, z)
      for (const [a, b, r] of MESSY) d = smin(d, lock(x, y, z, a, b, r), 0.018)
      return d + Math.sin(x * 60 + z * 44 + y * 30) * 0.0025
    }
    case 'short': return (x, y, z) => {
      let d = cap(0, 1.64)(x, y, z)
      d = smin(d, capsule(x, y, Math.abs(z), 0.07, 1.75, 0, 0.034, 0.03, 1.765, 0.05, 0.03), 0.04)
      return d + Math.sin(x * 80) * 0.0015
    }
    case 'curly': return (x, y, z) => {
      const d = smax(ellipsoid(x, y, z, -0.028, 1.695, 0, 0.16, 0.148, 0.158), smax(0.05 - (0.124 - x) - (1.71 - y) * 0.2, 1.6 - y, 0.03), 0.03)
      return d - Math.sin(x * 62) * Math.sin(y * 62) * Math.sin(z * 62) * 0.014
    }
    case 'bob': return (x, y, zs) => {
      const z = Math.abs(zs)
      let d = cap(0.01, 1.64)(x, y, z)
      d = smin(d, smax(ellipsoid(x, y, z, -0.032, 1.58, 0.058, 0.095, 0.15, 0.07), x - 0.045 + (y - 1.55) * 0.1, 0.02), 0.03)
      d = smin(d, capsule(x, y, zs, 0.09, 1.742, -0.02, 0.026, 0.085, 1.7, 0.085, 0.02), 0.03)
      return d + Math.sin(z * 70 + y * 12) * 0.002
    }
    case 'bun': return (x, y, z) => smin(cap(0.003, 1.64)(x, y, z), ellipsoid(x, y, z, -0.085, 1.79, 0, 0.056, 0.052, 0.056) + Math.sin(y * 90 + x * 60) * 0.002, 0.018)
    case 'tail': return (x, y, z) => cap(0.004, 1.64)(x, y, z) + Math.sin(z * 60) * 0.0015
    case 'bald': return null
    case 'cap': return (x, y, z) => {
      const dome = smax(ellipsoid(x, y, z, -0.006, 1.662, 0, 0.132, 0.128, 0.118), 1.668 - y, 0.008)
      const visor = smax(ellipsoid(x, y, z, 0.1, 1.68 - (x - 0.1) * 0.16, 0, 0.13, 0.016, 0.088), 0.04 - x, 0.01)
      return Math.min(dome, visor)
    }
    case 'party': return (x, y, z) => smin(cap(0, 1.64)(x, y, z), capsule(x, y, Math.abs(z), 0.06, 1.752, 0, 0.03, -0.03, 1.77, 0.05, 0.028), 0.03)
  }
}

const MESSY: [Corner, Corner, number][] = [
  [[0.06, 1.752, 0.02], [0.165, 1.752, 0.045], 0.036], [[0.05, 1.765, -0.04], [0.15, 1.79, -0.07], 0.036],
  [[0.02, 1.768, 0.055], [0.1, 1.795, 0.125], 0.036], [[0, 1.78, 0], [0.035, 1.856, 0.02], 0.038],
  [[-0.05, 1.77, 0.04], [-0.075, 1.846, 0.075], 0.038], [[-0.05, 1.77, -0.045], [-0.09, 1.835, -0.09], 0.036],
  [[-0.1, 1.72, 0.01], [-0.19, 1.755, 0.01], 0.04], [[-0.1, 1.66, 0.05], [-0.178, 1.64, 0.075], 0.036],
  [[-0.1, 1.66, -0.05], [-0.178, 1.632, -0.075], 0.036], [[-0.08, 1.59, 0], [-0.142, 1.548, 0], 0.036],
  [[-0.02, 1.7, 0.095], [-0.05, 1.655, 0.125], 0.028], [[0.05, 1.725, 0.085], [0.07, 1.67, 0.112], 0.024],
  [[-0.02, 1.7, -0.095], [-0.05, 1.655, -0.125], 0.028], [[0.05, 1.725, -0.085], [0.07, 1.67, -0.112], 0.024],
]

const backpack: Sdf = (x, y, zs) => {
  const z = Math.abs(zs)
  let d = box(x + 0.212, y - 1.19, z, 0.082, 0.205, 0.13, 0.055)
  d = smin(d, box(x + 0.297, y - 1.115, z, 0.028, 0.1, 0.09, 0.025), 0.012)
  return d + folds(x, y, z) * 0.6
}

interface Part {
  mesh: MeshData
  bones: BoneName[]
  ink: number
  paint: (x: number, y: number, z: number) => Rgb
}

const volumes: Partial<Record<BoneName, Sdf>> = (() => {
  const limb = (a: Corner, ra: number, b: Corner, rb: number, side: number): Sdf => (x, y, z) => link(x, y, z * side, a, ra, b, rb)
  const pair = (side: number) => ({
    arm: limb(S, 0.066, E, 0.052, side), fore: limb(E, 0.052, W, 0.042, side), hand: limb(W, 0.042, [0, W[1] - 0.1, W[2] + 0.1], 0.04, side),
    thigh: limb(H, 0.09, K, 0.062, side), shin: limb(K, 0.062, A, 0.05, side),
    foot: limb([-0.03, 0.05, A[2]], 0.05, [TOE[0] - 0.02, 0.04, A[2]], 0.04, side), toe: limb([TOE[0] + 0.02, 0.03, TOE[2]], 0.04, [0.18, 0.03, TOE[2]], 0.035, side),
  })
  const r = pair(1), l = pair(-1)
  return {
    hips: (x, y, z) => ellipsoid(x, y, z, 0, 0.93, 0, 0.12, 0.1, 0.15),
    spine: (x, y, z) => ellipsoid(x, y, z, 0, 1.09, 0, 0.12, 0.1, 0.15),
    chest: (x, y, z) => ellipsoid(x, y, z, 0, 1.3, 0, 0.13, 0.16, 0.17),
    neck: (x, y, z) => capsule(x, y, z, -0.012, 1.4, 0, 0.05, 0, 1.47, 0, 0.05),
    head: (x, y, z) => ellipsoid(x, y, z, 0.01, 1.62, 0, 0.12, 0.13, 0.1),
    armR: r.arm, foreR: r.fore, handR: r.hand, thighR: r.thigh, shinR: r.shin, footR: r.foot, toeR: r.toe,
    armL: l.arm, foreL: l.fore, handL: l.hand, thighL: l.thigh, shinL: l.shin, footL: l.foot, toeL: l.toe,
  }
})()

const solid = (color: number) => {
  const c = rgb(color)
  return () => c
}

function fromGeometry(source: THREE.BufferGeometry, color: number, bone: BoneName, ink = 0.6, place?: THREE.Matrix4): Part {
  if (place) source.applyMatrix4(place)
  const position = source.getAttribute('position'), normal = source.getAttribute('normal')
  const index = source.index ?? new THREE.BufferAttribute(Uint32Array.from({ length: position.count }, (_, i) => i), 1)
  const part = {
    mesh: { positions: new Float32Array(position.array), normals: new Float32Array(normal.array), indices: new Uint32Array(index.array) },
    bones: [bone], ink, paint: solid(color),
  }
  source.dispose()
  return part
}

const at = (x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz))

// Coloca un objeto en la mano pensado con el brazo colgando: dedos hacia -y y pulgar hacia +x.
const inHand = (side: 'R' | 'L', local: THREE.Matrix4) => {
  const z = side === 'R' ? 1 : -1
  return new THREE.Matrix4()
    .makeTranslation(W[0], W[1], W[2] * z)
    .multiply(new THREE.Matrix4().makeRotationFromQuaternion(ARM_REST[side].clone().invert()))
    .multiply(local)
}

const INK = 0x120d22

function features(look: Look): Part[] {
  const parts: Part[] = []
  const ball = () => new THREE.SphereGeometry(1, 14, 10)
  for (const side of [1, -1]) {
    parts.push(fromGeometry(ball(), 0xffffff, 'eyes', 0.35, at(0.098, 1.636, 0.043 * side, 0, -0.5 * side, 0, 0.016, 0.027, 0.023)))
    parts.push(fromGeometry(ball(), INK, 'eyes', 0, at(0.1125, 1.634, 0.041 * side, 0, -0.4 * side, 0, 0.007, 0.0125, 0.0105)))
    parts.push(fromGeometry(new THREE.CapsuleGeometry(0.0062, 0.036, 3, 8), look.hair.kind === 'bald' ? INK : look.hair.color, 'brows', 0.25, at(0.107, 1.682, 0.045 * side, Math.PI / 2 - 0.12 * side, 0, 0)))
  }
  parts.push(fromGeometry(ball(), look.lips ?? 0x4a1220, 'jaw', 0.2, at(0.1, 1.55, 0, 0, 0, -0.2, 0.012, 0.0085, 0.026)))
  if (look.glasses !== undefined) {
    for (const side of [1, -1]) {
      parts.push(fromGeometry(new THREE.TorusGeometry(0.034, 0.0052, 8, 22), look.glasses, 'head', 0.35, at(0.121, 1.636, 0.042 * side, 0, Math.PI / 2 - 0.42 * side, 0)))
      parts.push(fromGeometry(new THREE.CapsuleGeometry(0.0045, 0.11, 3, 6), look.glasses, 'head', 0.3, at(0.055, 1.642, 0.096 * side, 0, 0.12 * side, Math.PI / 2)))
    }
    parts.push(fromGeometry(new THREE.CapsuleGeometry(0.0045, 0.014, 3, 6), look.glasses, 'head', 0.3, at(0.135, 1.642, 0, Math.PI / 2, 0, 0)))
  }
  return parts
}

function gadgets(look: Look): Part[] {
  const parts: Part[] = []
  const has = (e: Extra) => look.extras.includes(e)
  const front = 0.128 + look.girth * 1.2
  if (has('headphones')) {
    parts.push(fromGeometry(new THREE.TorusGeometry(0.093, 0.013, 8, 26, Math.PI * 1.25), 0xd0453a, 'neck', 0.7, at(-0.015, 1.452, 0, Math.PI / 2, 0.28, Math.PI * 0.375 + Math.PI / 2)))
    for (const side of [1, -1]) {
      parts.push(fromGeometry(new THREE.CylinderGeometry(0.044, 0.048, 0.036, 18), 0xd0453a, 'neck', 0.8, at(0.052, 1.424, 0.094 * side, Math.PI / 2, 0, 0.3)))
      parts.push(fromGeometry(new THREE.CylinderGeometry(0.03, 0.03, 0.042, 16), 0x26242a, 'neck', 0.3, at(0.052, 1.424, 0.096 * side, Math.PI / 2, 0, 0.3)))
    }
  }
  if (has('badge')) {
    for (const side of [1, -1]) {
      const strap = new THREE.CapsuleGeometry(0.0075, 0.15, 3, 6)
      parts.push(fromGeometry(strap, look.top.trim, 'chest', 0.3, at(front - 0.02, 1.335, 0.042 * side, 0.5 * side, 0, 0.35)))
    }
    parts.push(fromGeometry(new THREE.BoxGeometry(0.008, 0.06, 0.012), look.top.trim, 'badge', 0.3, at(front + 0.022, 1.245, 0)))
    parts.push(fromGeometry(new THREE.BoxGeometry(0.012, 0.1, 0.072), 0xffffff, 'badge', 0.7, at(front + 0.024, 1.17, 0)))
    parts.push(fromGeometry(new THREE.BoxGeometry(0.014, 0.036, 0.034), 0x4fa3a8, 'badge', 0.1, at(front + 0.025, 1.182, 0)))
    parts.push(fromGeometry(new THREE.BoxGeometry(0.014, 0.01, 0.05), INK, 'badge', 0, at(front + 0.025, 1.14, 0)))
  }
  if (has('whistle')) {
    parts.push(fromGeometry(new THREE.TorusGeometry(0.105, 0.006, 6, 24), 0xf0c23c, 'chest', 0.3, at(0.03, 1.375, 0, Math.PI / 2, -0.75, 0)))
    parts.push(fromGeometry(new THREE.SphereGeometry(0.02, 12, 8), 0xf0c23c, 'badge', 0.6, at(front + 0.02, 1.262, 0)))
  }
  if (has('clipboard')) {
    parts.push(fromGeometry(new THREE.BoxGeometry(0.2, 0.27, 0.014), 0x8a4b2a, 'handL', 0.9, inHand('L', at(0.05, -0.16, 0.03))))
    parts.push(fromGeometry(new THREE.BoxGeometry(0.17, 0.225, 0.02), 0xffffff, 'handL', 0.2, inHand('L', at(0.05, -0.168, 0.03))))
    for (let i = 0; i < 4; i++) parts.push(fromGeometry(new THREE.BoxGeometry(0.12, 0.008, 0.023), 0x7a6cff, 'handL', 0, inHand('L', at(0.05, -0.1 - i * 0.04, 0.03))))
  }
  if (has('megaphone')) {
    parts.push(fromGeometry(new THREE.CylinderGeometry(0.1, 0.03, 0.24, 20, 1), 0xffffff, 'handR', 0.9, inHand('R', at(0.15, -0.08, 0.0, 0, 0, -Math.PI / 2))))
    parts.push(fromGeometry(new THREE.CylinderGeometry(0.104, 0.1, 0.024, 20), 0xc2453c, 'handR', 0.8, inHand('R', at(0.272, -0.08, 0.0, 0, 0, -Math.PI / 2))))
    parts.push(fromGeometry(new THREE.CylinderGeometry(0.032, 0.032, 0.07, 14), 0xc2453c, 'handR', 0.8, inHand('R', at(0.01, -0.08, 0.0, 0, 0, -Math.PI / 2))))
  }
  if (has('confetti')) {
    parts.push(fromGeometry(new THREE.CylinderGeometry(0.052, 0.03, 0.3, 16), 0xf0c23c, 'handL', 0.8, inHand('L', at(0.1, -0.08, 0, 0, 0, -Math.PI / 2))))
    parts.push(fromGeometry(new THREE.CylinderGeometry(0.055, 0.052, 0.03, 16), 0xc2453c, 'handL', 0.7, inHand('L', at(0.26, -0.08, 0, 0, 0, -Math.PI / 2))))
  }
  if (has('tablet')) {
    parts.push(fromGeometry(new THREE.BoxGeometry(0.2, 0.28, 0.014), INK, 'handL', 0.9, inHand('L', at(0.05, -0.15, 0.03))))
    parts.push(fromGeometry(new THREE.BoxGeometry(0.172, 0.24, 0.018), 0x8fc7cf, 'handL', 0.1, inHand('L', at(0.05, -0.15, 0.03))))
  }
  if (has('notes')) {
    const colors = [0xf0c23c, 0xe58f86, 0x94c79a, 0x8fc7cf, 0xe09a40]
    const spots: [number, number, number, number, BoneName][] = [
      [front + 0.012, 1.27, 0.07, 0.2, 'chest'], [front + 0.012, 1.17, -0.05, -0.15, 'chest'], [front - 0.002, 1.08, 0.08, 0.1, 'spine'],
      [-0.135 - look.girth * 0.4, 1.3, 0.05, 0.2, 'chest'], [-0.135 - look.girth * 0.4, 1.19, -0.04, -0.2, 'chest'],
    ]
    spots.forEach(([x, y, z, tilt, bone], i) => parts.push(fromGeometry(new THREE.BoxGeometry(0.006, 0.085, 0.085), colors[i], bone, 0.5, at(x, y, z, tilt, 0, x > 0 ? 0.12 : -0.1))))
    parts.push(fromGeometry(new THREE.BoxGeometry(0.004, 0.07, 0.07), 0xf0c23c, 'head', 0.4, at(0.118, 1.712, 0, 0.12, 0, 0.35)))
  }
  if (has('magnifier')) {
    parts.push(fromGeometry(new THREE.CylinderGeometry(0.014, 0.017, 0.17, 10), 0x26242a, 'handR', 0.7, inHand('R', at(0.08, -0.085, 0, 0, 0, -Math.PI / 2))))
    parts.push(fromGeometry(new THREE.TorusGeometry(0.1, 0.014, 10, 28), 0xe8b33f, 'handR', 0.8, inHand('R', at(0.27, -0.085, 0))))
    parts.push(fromGeometry(new THREE.CylinderGeometry(0.092, 0.092, 0.006, 24), 0xc9fbff, 'handR', 0, inHand('R', at(0.27, -0.085, 0, Math.PI / 2))))
  }
  if (has('net')) {
    parts.push(fromGeometry(new THREE.CylinderGeometry(0.013, 0.013, 0.9, 8), 0xb7743f, 'handR', 0.7, inHand('R', at(0.34, -0.085, 0, 0, 0, -Math.PI / 2))))
    parts.push(fromGeometry(new THREE.TorusGeometry(0.17, 0.012, 8, 26), 0xd9d3ff, 'handR', 0.7, inHand('R', at(0.95, -0.085, 0, Math.PI / 2, 0, 0))))
    const bag = new THREE.ConeGeometry(0.165, 0.42, 14, 4, true)
    parts.push(fromGeometry(bag, 0xf4f0e8, 'handR', 0.4, inHand('R', at(0.95, -0.295, 0, Math.PI, 0, 0))))
  }
  if (has('pen')) parts.push(fromGeometry(new THREE.CapsuleGeometry(0.008, 0.11, 3, 8), 0xc2453c, 'head', 0.4, at(0, 1.655, 0.118, 0, 0, Math.PI / 2 - 0.2)))
  if (has('laptop')) {
    parts.push(fromGeometry(new THREE.BoxGeometry(0.3, 0.21, 0.018), 0xc9c4e8, 'handL', 0.9, inHand('L', at(0.02, -0.12, -0.045))))
    parts.push(fromGeometry(new THREE.CylinderGeometry(0.024, 0.024, 0.022, 14), 0x4fa3a8, 'handL', 0, inHand('L', at(0.02, -0.12, -0.045, Math.PI / 2))))
  }
  if (look.hair.kind === 'tail') {
    parts.push({
      mesh: meshFromSdf((x, y, z) => {
        const t = clamp((1.7 - y) / 0.3)
        return ellipsoid(x, y, z, -0.15 - Math.sin(t * 2.6) * 0.03, 1.56, 0, 0.052, 0.17, 0.05) + Math.sin(z * 90 + y * 14) * 0.002
      }, [-0.26, 1.36, -0.08], [-0.05, 1.76, 0.08], 0.011), bones: ['tail'], ink: 0.8, paint: solid(look.hair.color),
    })
    parts.push(fromGeometry(new THREE.TorusGeometry(0.03, 0.014, 8, 14), look.hair.accent ?? 0xc2453c, 'tail', 0.5, at(-0.122, 1.692, 0, 0, Math.PI / 2, 0)))
  }
  if (look.hair.kind === 'party') {
    parts.push(fromGeometry(new THREE.ConeGeometry(0.075, 0.2, 18), look.hair.accent ?? 0xc2453c, 'head', 0.9, at(-0.01, 1.87, 0, 0, 0, 0.1)))
    parts.push(fromGeometry(new THREE.SphereGeometry(0.026, 10, 8), 0xf0c23c, 'head', 0.6, at(-0.02, 1.97, 0)))
  }
  if (has('pack')) {
    parts.push(fromGeometry(new THREE.BoxGeometry(0.006, 0.06, 0.06), 0xf0c23c, 'pack', 0.2, at(-0.327, 1.14, 0.04, 0.2)))
    parts.push(fromGeometry(new THREE.CylinderGeometry(0.03, 0.03, 0.006, 16), 0xd0453a, 'pack', 0.2, at(-0.327, 1.09, -0.035, 0, 0, Math.PI / 2)))
  }
  return parts
}

const BLEND = 0.03

export interface BodyData {
  height: number
  position: Float32Array<ArrayBuffer>
  normal: Int16Array<ArrayBuffer>
  hull: Int16Array<ArrayBuffer>
  color: Uint16Array<ArrayBuffer>
  skinIndex: Uint8Array<ArrayBuffer>
  skinWeight: Uint16Array<ArrayBuffer>
  // Los mismos vértices con cada vez menos triángulos, para cuando el personaje se ve más pequeño.
  full: Uint32Array<ArrayBuffer>
  light: Uint32Array<ArrayBuffer>
  far: Uint32Array<ArrayBuffer>
}

export function sculpt(look: Look, detail = 1): BodyData {
  const cell = 0.0135 * detail
  const { top: shirt, girth } = look
  const color = rgb(shirt.color), trim = rgb(shirt.trim), inner = rgb(shirt.inner), denim = rgb(look.legs)
  const hem = shirt.kind === 'hoodie' ? 0.905 : 0
  const skin = rgb(look.skin), beardTone = rgb(look.hair.kind === 'bald' ? 0x5a3a2a : look.hair.color)
  const parts: Part[] = [
    {
      mesh: meshFromSdf(top(look), [-0.26 - girth, 0.58, -0.68], [0.26 + girth * 2, 1.54, 0.68], cell),
      bones: ['hips', 'spine', 'chest', 'neck', 'armR', 'foreR', 'armL', 'foreL', ...(shirt.kind === 'coat' ? (['thighR', 'thighL'] as BoneName[]) : [])], ink: 1,
      paint: (x, y, zs) => {
        const z = Math.abs(zs), t = alongArm(y, z)
        if (shirt.kind === 'hoodie') return y < hem || t > WRIST_AT - 0.04 ? trim : z < 0.012 && x > 0 && y > 1.36 ? trim : color
        if (shirt.kind === 'blazer' || shirt.kind === 'coat') {
          const opening = shirt.kind === 'coat' ? 0.034 + (y < 1.1 ? 0.02 : 0) : clamp((y - 1.02) * 0.22, 0, 0.075)
          if (x > 0.02 && z < opening) return inner
          if (x > 0.02 && z < opening + 0.026 && y > 1.12) return trim
          return y > 1.432 ? trim : color
        }
        if (shirt.kind === 'polo') return y > 1.42 || t > 0.17 ? trim : color
        return color
      },
    },
    { mesh: meshFromSdf(legs(look), [-0.2, 0.08, -0.26], [0.2 + girth, 1.08, 0.26], cell), bones: ['hips', 'thighR', 'shinR', 'thighL', 'shinL'], ink: 1, paint: (_x, y) => (y < 0.135 ? [denim[0] * 1.9 + 0.02, denim[1] * 1.9 + 0.02, denim[2] * 1.9 + 0.02] : denim) },
    {
      mesh: meshFromSdf(shoes, [-0.13, -0.015, -0.18], [0.23, 0.21, 0.18], 0.0092 * detail), bones: ['shinR', 'footR', 'toeR', 'shinL', 'footL', 'toeL'], ink: 1,
      paint: (x, y) => (y < 0.041 ? rgb(look.shoes.sole) : (x > 0.02 && x < 0.062 && y < 0.1) || y > 0.15 ? rgb(look.shoes.accent) : rgb(look.shoes.color)),
    },
    { mesh: meshFromSdf(hands, [-0.1, 0.84, -0.72], [0.1, 1.08, 0.72], 0.0082 * detail), bones: ['handR', 'handL'], ink: 0.8, paint: () => skin },
    {
      mesh: meshFromSdf(face, [-0.14, 1.36, -0.15], [0.18, 1.78, 0.15], 0.0088 * detail), bones: ['head', 'neck'], ink: 0.9,
      paint: (x, y, z) => {
        if (look.beard && y < 1.585 && y > 1.485 && x > -0.01 && length(x - 0.105, (y - 1.553) * 1.5, z) > 0.03) return beardTone
        return skin
      },
    },
    ...features(look), ...gadgets(look),
  ]
  if (shirt.kind === 'polo') {
    const forearm: Sdf = (x, y, zs) => smax(smin(link(x, y, Math.abs(zs), S, 0.05, E, 0.043), link(x, y, Math.abs(zs), E, 0.043, W, 0.031), 0.02), 0.14 - alongArm(y, Math.abs(zs)), 0.01)
    parts.push({ mesh: meshFromSdf(forearm, [-0.1, 0.94, -0.62], [0.1, 1.42, 0.62], 0.0105 * detail), bones: ['armR', 'foreR', 'armL', 'foreL'], ink: 0.9, paint: () => skin })
  }
  if (shirt.kind === 'hoodie') parts.push({ mesh: meshFromSdf(hood, [-0.22, 1.28, -0.18], [0.14, 1.56, 0.18], 0.0105 * detail), bones: ['chest', 'hood'], ink: 0.9, paint: (x, y) => (x > -0.03 && y > 1.47 ? trim : color) })
  if (look.extras.includes('pack')) {
    parts.push({ mesh: meshFromSdf(backpack, [-0.36, 0.95, -0.18], [-0.1, 1.43, 0.18], 0.0125 * detail), bones: ['pack'], ink: 1, paint: (x, y) => (x < -0.27 && y < 1.21 ? rgb(0x0f5e78) : y > 1.33 ? rgb(0x0f5e78) : rgb(0x17a2b8)) })
    const coat = trunk(girth)
    const strap: Sdf = (x, y, zs) => smax(smax(coat(x, y, zs) - 0.032, -(coat(x, y, zs) - 0.004), 0.006), Math.abs(Math.abs(zs) - 0.098 + (1.42 - y) * 0.06) - 0.02, 0.008) + (y < 1.06 ? 1 : 0)
    parts.push({ mesh: meshFromSdf(strap, [-0.2, 1.04, -0.2], [0.2, 1.54, 0.2], 0.0105 * detail), bones: ['chest', 'spine'], ink: 0.5, paint: solid(0x0f5e78) })
  }
  const crown = hair(look.hair.kind)
  if (crown) {
    const cap = look.hair.kind === 'cap'
    parts.push({ mesh: meshFromSdf(crown, [-0.24, 1.38, -0.21], [0.26, 1.9, 0.21], 0.0098 * detail, look.hair.kind !== 'messy'), bones: ['head'], ink: 0.9, paint: (x, y) => rgb(cap && (x > 0.12 || y < 1.68) ? look.hair.accent! : look.hair.color) })
  }
  return { ...assemble(parts), height: look.height }
}

const LIGHT = 2.1, FAR = 3.3

function assemble(parts: Part[]) {
  const vertices = parts.reduce((n, p) => n + p.mesh.positions.length / 3, 0)
  const position = new Float32Array(vertices * 3), normal = new Int16Array(vertices * 4), hull = new Int16Array(vertices * 4), color = new Uint16Array(vertices * 4)
  const full = new Uint32Array(parts.reduce((n, p) => n + p.mesh.indices.length, 0)), skinIndex = new Uint8Array(vertices * 4), skinWeight = new Uint16Array(vertices * 4)
  const light: number[] = [], far: number[] = [], reach = new Float64Array(12), order = new Int32Array(12), pull = new Float64Array(4)
  let v = 0, i = 0
  for (const { mesh, bones, paint, ink } of parts) {
    const { positions, normals } = mesh, tones = new Uint8Array(positions.length / 3), known = new Map<number, number>(), ids = bones.map(boneIndex), away = bones.map(distanceTo)
    for (const index of mesh.indices) full[i++] = index + v
    position.set(positions, v * 3)
    const offset = v
    for (let p = 0; p < positions.length; p += 3, v++) {
      const x = positions[p], y = positions[p + 1], z = positions[p + 2], tone = paint(x, y, z), at = v * 4
      for (let c = 0; c < 3; c++) {
        normal[at + c] = Math.round(normals[p + c] * 32767)
        hull[at + c] = Math.round(normals[p + c] * ink * 32767)
        color[at + c] = Math.round(clamp(tone[c]) * 65535)
      }
      color[at + 3] = 65535
      const key = (color[at] * 65536 + color[at + 1]) * 65536 + color[at + 2]
      let id = known.get(key)
      if (id === undefined) known.set(key, (id = known.size))
      tones[p / 3] = id
      if (bones.length === 1) {
        skinIndex[at] = ids[0]
        skinWeight[at] = 65535
        continue
      }
      for (let k = 0; k < ids.length; k++) {
        const d = away[k](x, y, z)
        let to = k
        for (; to > 0 && reach[to - 1] > d; to--) {
          reach[to] = reach[to - 1]
          order[to] = order[to - 1]
        }
        reach[to] = d
        order[to] = ids[k]
      }
      const near = Math.min(4, ids.length)
      let total = 0
      for (let k = 0; k < near; k++) total += pull[k] = Math.exp((reach[0] - reach[k]) / BLEND)
      // La suma debe dar exactamente uno: con posiciones de mundo, cualquier faltante corre el vértice.
      let left = 65535
      for (let k = near - 1; k >= 0; k--) {
        const weight = k ? Math.round((pull[k] / total) * 65535) : left
        skinIndex[at + k] = order[k]
        skinWeight[at + k] = weight
        left -= weight
      }
    }
    thin(mesh, tones, offset, light, LIGHT)
    thin(mesh, tones, offset, far, FAR)
  }
  return { position, normal, hull, color, skinIndex, skinWeight, full, light: new Uint32Array(light), far: new Uint32Array(far) }
}

// Junta los vértices vecinos del mismo color y la misma cara en uno solo y descarta los triángulos que se aplastan.
function thin({ positions, normals, indices }: MeshData, tones: Uint8Array, offset: number, out: number[], grain: number) {
  const [a, b] = [indices[0] * 3, indices[1] * 3], sample = Math.min(indices.length, 900)
  let edge = Math.hypot(positions[a] - positions[b], positions[a + 1] - positions[b + 1], positions[a + 2] - positions[b + 2]), n = 1
  for (let k = 3; k < sample; k += 3, n++) {
    const p = indices[k] * 3, q = indices[k + 1] * 3
    edge += Math.hypot(positions[p] - positions[q], positions[p + 1] - positions[q + 1], positions[p + 2] - positions[q + 2])
  }
  const count = positions.length / 3, cell = (edge / n) * grain, groups = new Map<number, number>(), group = new Uint32Array(count)
  const sums = new Float64Array(count * 3), size = new Uint32Array(count), best = new Uint32Array(count), least = new Float64Array(count).fill(Infinity)
  for (let i = 0; i < count; i++) {
    const x = positions[i * 3], y = positions[i * 3 + 1], z = positions[i * 3 + 2], nx = normals[i * 3], ny = normals[i * 3 + 1], nz = normals[i * 3 + 2]
    const ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz), side = ax > ay && ax > az ? (nx > 0 ? 0 : 1) : ay > az ? (ny > 0 ? 2 : 3) : nz > 0 ? 4 : 5
    const key = (((Math.floor(x / cell) + 1024) * 2048 + Math.floor(y / cell) + 1024) * 2048 + Math.floor(z / cell) + 1024) * 2048 + tones[i] * 8 + side
    let g = groups.get(key)
    if (g === undefined) groups.set(key, (g = groups.size))
    group[i] = g
    size[g]++
    sums[g * 3] += x
    sums[g * 3 + 1] += y
    sums[g * 3 + 2] += z
  }
  for (let i = 0; i < count; i++) {
    const g = group[i], s = size[g], d = (positions[i * 3] - sums[g * 3] / s) ** 2 + (positions[i * 3 + 1] - sums[g * 3 + 1] / s) ** 2 + (positions[i * 3 + 2] - sums[g * 3 + 2] / s) ** 2
    if (d < least[g]) {
      best[g] = i
      least[g] = d
    }
  }
  for (let k = 0; k < indices.length; k += 3) {
    const p = best[group[indices[k]]], q = best[group[indices[k + 1]]], r = best[group[indices[k + 2]]]
    if (p !== q && q !== r && p !== r) out.push(p + offset, q + offset, r + offset)
  }
}

function distanceTo(name: BoneName): Sdf {
  if (name === 'hood') return (x) => (x < -0.06 ? -0.05 : 0.2)
  const [bx, by, bz] = BONES[boneIndex(name)].at
  return volumes[name] ?? ((x, y, z) => length(x - bx, y - by, z - bz))
}
