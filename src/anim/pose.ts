export const DOF = [
  'x', 'y', 'fit', 'lift',
  'lean', 'side', 'turn', 'spin', 'whirl',
  'spine', 'bend', 'chest', 'twist', 'neck', 'head', 'look', 'nod',
  'armR', 'armL', 'abdR', 'abdL', 'rotR', 'rotL', 'elbR', 'elbL', 'wriR', 'wriL',
  'hipR', 'hipL', 'outR', 'outL', 'kneR', 'kneL', 'ankR', 'ankL', 'toeR', 'toeL',
  'mouth', 'eyes', 'brows',
] as const

export type Dof = (typeof DOF)[number]
export type Pose = Float32Array
export type Partial = { [K in Dof]?: number }

export const I = Object.fromEntries(DOF.map((name, i) => [name, i])) as Record<Dof, number>

const PAIRS = DOF.flatMap((name, i) => (name.endsWith('R') ? [[i, DOF.indexOf((name.slice(0, -1) + 'L') as Dof)]] : []))
const ODD = [I.side, I.turn, I.bend, I.twist, I.look, I.whirl]

export const blank = (): Pose => new Float32Array(DOF.length)

export function mirror(pose: Pose) {
  for (const [r, l] of PAIRS) {
    const keep = pose[r]
    pose[r] = pose[l]
    pose[l] = keep
  }
  for (const i of ODD) pose[i] = -pose[i]
  return pose
}

export function set(pose: Pose, values: Partial, weight = 1) {
  for (const name in values) {
    const i = I[name as Dof]
    pose[i] += (values[name as Dof]! - pose[i]) * weight
  }
  return pose
}

export function add(pose: Pose, values: Partial, weight = 1) {
  for (const name in values) pose[I[name as Dof]] += values[name as Dof]! * weight
  return pose
}

export interface Clip {
  loop: boolean
  end: number
  sample(t: number, out: Pose): Pose
}

type Key = [time: number, values: Partial]

// Interpola cada articulación con una curva que pasa por todas las poses y conserva la velocidad entre ellas.
export function clip(keys: Key[], options: { loop?: boolean; base?: Partial } = {}): Clip {
  const { loop = false, base = {} } = options
  const n = keys.length, end = loop ? 1 : keys[n - 1][0]
  const times = keys.map(([t]) => t)
  const values: Pose[] = []
  const known = { ...base }
  if (loop) for (const [, v] of keys) for (const name in v) known[name as Dof] ??= v[name as Dof]
  for (const [, v] of keys) {
    Object.assign(known, v)
    values.push(set(blank(), known))
  }
  const time = (i: number) => (loop ? times[((i % n) + n) % n] + Math.floor(i / n) : times[Math.min(n - 1, Math.max(0, i))])
  const value = (i: number) => values[loop ? ((i % n) + n) % n : Math.min(n - 1, Math.max(0, i))]
  const slope = (i: number, d: number) => {
    const before = value(i - 1)[d], here = value(i)[d], after = value(i + 1)[d]
    if (!loop && (i <= 0 || i >= n - 1)) return 0
    if ((here - before) * (after - here) <= 0) return 0
    return (after - before) / Math.max(1e-5, time(i + 1) - time(i - 1))
  }
  const slopes = Array.from({ length: n }, (_, i) => Float32Array.from(DOF, (_n, d) => slope(i, d)))
  return {
    loop, end,
    sample(t, out) {
      if (loop) t -= Math.floor(t)
      else t = Math.min(end, Math.max(times[0], t))
      let i = n - 1
      while (i > 0 && times[i] > t) i--
      if (loop && t < times[0]) i = -1
      const t0 = time(i), t1 = time(i + 1), h = Math.max(1e-5, t1 - t0)
      const u = Math.min(1, Math.max(0, (t - t0) / h)), u2 = u * u, u3 = u2 * u
      const a = value(i), b = value(i + 1), sa = slopes[((i % n) + n) % n], sb = slopes[loop ? (((i + 1) % n) + n) % n : Math.min(n - 1, i + 1)]
      const ha = 2 * u3 - 3 * u2 + 1, hb = -2 * u3 + 3 * u2, ga = (u3 - 2 * u2 + u) * h, gb = (u3 - u2) * h
      for (let d = 0; d < DOF.length; d++) out[d] = a[d] * ha + b[d] * hb + sa[d] * ga + sb[d] * gb
      return out
    },
  }
}
