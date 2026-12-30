import * as THREE from 'three'
import { blank, I, type Pose } from '../../anim/pose'
import { inkMaterial, outlineMaterial, shadowMaterial } from '../ink'
import type { BodyData } from './body'
import { ARM_REST, BONES, boneIndex, ELBOW, SHOULDER, WRIST, type BoneName } from './skeleton'
import type { Corner } from './surfaceNets'

const RAD = Math.PI / 180
const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1)
const PELVIS = 0.95

const CONTACTS: [BoneName, Corner, number][] = [
  ['footR', [-0.075, 0, 0.1], 0], ['toeR', [0.12, 0, 0.106], 0], ['toeR', [0.19, 0.012, 0.106], 0],
  ['footL', [-0.075, 0, -0.1], 0], ['toeL', [0.12, 0, -0.106], 0], ['toeL', [0.19, 0.012, -0.106], 0],
  ['shinR', [0.03, 0.5, 0.096], 0.062], ['shinL', [0.03, 0.5, -0.096], 0.062],
  ['hips', [-0.05, 0.9, 0.06], 0.1], ['hips', [-0.05, 0.9, -0.06], 0.1], ['hips', [0.03, 0.95, 0], 0.1],
  ['chest', [-0.06, 1.3, 0.1], 0.1], ['chest', [-0.06, 1.3, -0.1], 0.1], ['chest', [0.05, 1.25, 0], 0.1], ['head', [0, 1.64, 0], 0.13],
  ['handR', [0, 0.95, 0.6], 0.03], ['handL', [0, 0.95, -0.6], 0.03], ['foreR', ELBOW, 0.05], ['foreL', [ELBOW[0], ELBOW[1], -ELBOW[2]], 0.05],
]

const at = (name: BoneName) => BONES[boneIndex(name)].at
const distance = (a: Corner, b: Corner) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
const UPPER = distance(SHOULDER, ELBOW), FORE = distance(ELBOW, WRIST) + 0.075

const REST_BASIS = { R: basis([0, -Math.SQRT1_2, Math.SQRT1_2], [0, Math.SQRT1_2, Math.SQRT1_2]), L: basis([0, -Math.SQRT1_2, -Math.SQRT1_2], [0, -Math.SQRT1_2, Math.SQRT1_2]) }

function basis(d: Corner, n: Corner) {
  const a = new THREE.Vector3(...d), b = new THREE.Vector3(...n)
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(a, b, a.clone().cross(b)))
}

interface Spring { bone: THREE.Bone; rest: THREE.Vector3; length: number; stiff: number; damp: number; heavy: number; drag: number; limit: number; tip: THREE.Vector3; speed: THREE.Vector3; base: THREE.Vector3 }

const q = new THREE.Quaternion(), r = new THREE.Quaternion(), v = new THREE.Vector3(), w = new THREE.Vector3(), u = new THREE.Vector3(), m = new THREE.Matrix4()

let ink: THREE.Material, line: THREE.Material

export type Detail = 'full' | 'light' | 'far'
export interface BodyGeometry { height: number; detail: Record<Detail, THREE.BufferGeometry> }

export function dress(data: BodyData): BodyGeometry {
  const attributes = {
    position: new THREE.BufferAttribute(data.position, 3), normal: new THREE.BufferAttribute(data.normal, 4, true), hull: new THREE.BufferAttribute(data.hull, 4, true),
    color: new THREE.BufferAttribute(data.color, 4, true), skinIndex: new THREE.BufferAttribute(data.skinIndex, 4), skinWeight: new THREE.BufferAttribute(data.skinWeight, 4, true),
  }
  const make = (index: Uint32Array<ArrayBuffer>) => {
    const geometry = new THREE.BufferGeometry()
    for (const [name, attribute] of Object.entries(attributes)) geometry.setAttribute(name, attribute)
    return geometry.setIndex(new THREE.BufferAttribute(index, 1))
  }
  return { height: data.height, detail: { full: make(data.full), light: make(data.light), far: make(data.far) } }
}

export class Figure {
  readonly root = new THREE.Group()
  readonly bones = {} as Record<BoneName, THREE.Bone>
  readonly mesh: THREE.SkinnedMesh
  readonly shade: THREE.ShaderMaterial
  private readonly mount = new THREE.Group()
  private readonly outline: THREE.SkinnedMesh
  private readonly cast: THREE.SkinnedMesh | null = null
  private readonly springs: Spring[]
  private readonly scale: number
  private fresh = true
  readonly grips: { side: 'R' | 'L'; target: THREE.Vector3; weight: number }[] = []

  constructor(private readonly body: BodyGeometry, shadow = true) {
    ink ??= inkMaterial({ rim: 0.95 })
    line ??= outlineMaterial(1)
    this.scale = body.height
    const list = BONES.map(({ name, parent, at: spot }) => {
      const bone = new THREE.Bone()
      this.bones[name] = bone
      const from = parent ? at(parent) : ([0, 0, 0] as Corner)
      bone.position.set(spot[0] - from[0], spot[1] - from[1], spot[2] - from[2])
      if (parent) this.bones[parent].add(bone)
      return bone
    })
    this.mount.add(this.bones.hips)
    this.mount.scale.setScalar(this.scale)
    this.root.add(this.mount)
    this.root.updateMatrixWorld(true)
    const inverses = BONES.map(({ at: s }) => new THREE.Matrix4().makeTranslation(-s[0], -s[1], -s[2]))
    const skeleton = new THREE.Skeleton(list, inverses)
    const identity = new THREE.Matrix4()
    const make = (material: THREE.Material, order: number) => {
      const mesh = new THREE.SkinnedMesh(body.detail.full, material)
      mesh.bind(skeleton, identity)
      mesh.bindMode = THREE.DetachedBindMode
      mesh.frustumCulled = false
      mesh.matrixAutoUpdate = false
      mesh.renderOrder = order
      this.root.add(mesh)
      return mesh
    }
    this.mesh = make(ink, 2)
    this.outline = make(line, 2)
    this.shade = shadowMaterial()
    if (shadow) this.cast = make(this.shade, 1)
    this.detail = 'full'
    // Las mallas ya salen en coordenadas de mundo desde los huesos: su propia matriz debe quedar neutra.
    for (const child of this.root.children) if (child instanceof THREE.SkinnedMesh) child.updateMatrixWorld = () => child.matrixWorld.identity()

    const spring = (name: BoneName, rest: Corner, stiff: number, damp: number, heavy: number, drag: number, limit: number): Spring => {
      const direction = new THREE.Vector3(...rest)
      return { bone: this.bones[name], rest: direction.clone().normalize(), length: direction.length(), stiff, damp, heavy, drag, limit, tip: new THREE.Vector3(), speed: new THREE.Vector3(), base: new THREE.Vector3() }
    }
    this.springs = [
      spring('hood', [-0.09, -0.03, 0], 700, 26, 0.4, 0.3, 0.6),
      spring('pack', [-0.08, -0.22, 0], 1500, 48, 0.4, 0.1, 0.32),
      spring('badge', [0.02, -0.14, 0], 26, 3.2, 1, 1.5, 1.9),
      spring('tail', [-0.06, -0.24, 0], 70, 6, 1, 2.2, 1.7),
    ]
  }

  set detail(level: Detail) {
    this.mesh.geometry = this.outline.geometry = this.body.detail[level]
    if (this.cast) this.cast.geometry = this.body.detail[level === 'full' ? 'light' : level]
  }

  set seen(on: boolean) {
    this.mesh.visible = this.outline.visible = on
    if (this.cast) this.cast.visible = on
  }

  apply(pose: Pose) {
    const { bones } = this
    const turn = (bone: THREE.Bone, z: number, x = 0, y = 0) => {
      bone.quaternion.setFromAxisAngle(Z, z * RAD)
      if (x) bone.quaternion.multiply(r.setFromAxisAngle(X, x * RAD))
      if (y) bone.quaternion.multiply(r.setFromAxisAngle(Y, y * RAD))
    }
    bones.hips.quaternion.setFromAxisAngle(Y, pose[I.turn] * RAD)
      .multiply(r.setFromAxisAngle(Z, -(pose[I.spin] + pose[I.lean]) * RAD))
      .multiply(r.setFromAxisAngle(Y, pose[I.whirl] * RAD))
      .multiply(r.setFromAxisAngle(X, pose[I.side] * RAD))
    turn(bones.spine, -pose[I.spine], pose[I.bend] * 0.4, pose[I.twist] * 0.4)
    turn(bones.chest, -pose[I.chest], pose[I.bend] * 0.6, pose[I.twist] * 0.6)
    turn(bones.neck, -pose[I.neck], pose[I.nod] * 0.4, pose[I.look] * 0.35)
    turn(bones.head, -pose[I.head], pose[I.nod] * 0.6, pose[I.look] * 0.65)
    bones.jaw.scale.set(1, 1 + pose[I.mouth] * 4.6, 1 + pose[I.mouth] * 0.2)
    bones.eyes.scale.set(1, Math.max(0.08, 1 + pose[I.eyes]), 1)
    bones.brows.position.y = at('brows')[1] - at('head')[1] + pose[I.brows] * 0.018

    for (const side of ['R', 'L'] as const) {
      const s = side === 'R' ? 1 : -1, rest = ARM_REST[side]
      const get = (name: string) => pose[I[(name + side) as keyof typeof I]]
      bones[`arm${side}`].quaternion.setFromAxisAngle(Z, get('arm') * RAD)
        .multiply(r.setFromAxisAngle(X, -s * get('abd') * RAD))
        .multiply(r.setFromAxisAngle(Y, s * get('rot') * RAD))
        .multiply(rest)
      const bend = (bone: THREE.Bone, angle: number) => bone.quaternion.copy(rest).invert().multiply(r.setFromAxisAngle(Z, angle * RAD)).multiply(rest)
      bend(bones[`fore${side}`], get('elb'))
      bend(bones[`hand${side}`], get('wri'))
      turn(bones[`thigh${side}`], get('hip'), -s * get('out'))
      turn(bones[`shin${side}`], -get('kne'))
      turn(bones[`foot${side}`], get('ank'))
      turn(bones[`toe${side}`], get('toe'))
    }

    bones.hips.position.set(pose[I.x], PELVIS + pose[I.y], 0)
    this.mount.position.y = 0
    this.root.updateMatrixWorld(true)
    const fit = pose[I.fit]
    if (fit > 0.001) {
      let low = Infinity
      for (const [name, spot, radius] of CONTACTS) {
        const from = at(name)
        v.set(spot[0] - from[0], spot[1] - from[1], spot[2] - from[2]).applyMatrix4(bones[name].matrixWorld)
        low = Math.min(low, v.y - radius * this.scale)
      }
      this.mount.position.y = (this.root.position.y - low + pose[I.lift]) * fit
      this.root.updateMatrixWorld(true)
    }
    for (const grip of this.grips) this.reach(grip.side, grip.target, grip.weight)
    this.grips.length = 0
  }

  grab(side: 'R' | 'L', x: number, y: number, z: number, weight: number) {
    if (weight > 0.01) this.grips.push({ side, target: new THREE.Vector3(x, y, z), weight })
  }

  private reach(side: 'R' | 'L', target: THREE.Vector3, weight: number) {
    const arm = this.bones[`arm${side}`], fore = this.bones[`fore${side}`]
    const s = side === 'R' ? 1 : -1
    const shoulder = arm.getWorldPosition(new THREE.Vector3())
    const toward = target.clone().sub(shoulder)
    const a = UPPER * this.scale, b = FORE * this.scale
    const d = THREE.MathUtils.clamp(toward.length(), 0.12, a + b - 0.002)
    toward.normalize()
    const bend = Math.acos(THREE.MathUtils.clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1))
    const fold = Math.PI - Math.acos(THREE.MathUtils.clamp((a * a + b * b - d * d) / (2 * a * b), -1, 1))
    // El codo apunta hacia atrás, abajo y afuera.
    const pole = v.set(-0.8, -0.55, 0.5 * s)
    const normal = pole.cross(toward).normalize().clone()
    const upper = toward.clone().applyAxisAngle(normal, -bend)
    const frame = new THREE.Quaternion().setFromRotationMatrix(m.makeBasis(upper, normal, u.crossVectors(upper, normal)))
    const armWorld = frame.multiply(REST_BASIS[side].clone().invert())
    const parent = arm.parent!.getWorldQuaternion(new THREE.Quaternion())
    const local = parent.invert().multiply(armWorld)
    const axis = w.set(0, s * Math.SQRT1_2, Math.SQRT1_2)
    arm.quaternion.slerp(local, weight)
    fore.quaternion.slerp(q.setFromAxisAngle(axis, fold), weight)
    arm.updateMatrixWorld(true)
  }

  settle() {
    this.fresh = true
  }

  swing(dt: number) {
    if (dt <= 0) return
    const steps = Math.max(1, Math.min(6, Math.ceil(dt * 120))), h = Math.min(dt, 0.05) / steps
    for (const s of this.springs) {
      const parent = s.bone.parent!
      const base = u.copy(s.bone.position).applyMatrix4(parent.matrixWorld)
      parent.getWorldQuaternion(q)
      const length = s.length * this.scale
      const goal = w.copy(s.rest).applyQuaternion(q).multiplyScalar(length).add(base)
      if (this.fresh) {
        s.tip.copy(goal)
        s.speed.set(0, 0, 0)
        s.base.copy(base)
      }
      const drift = v.copy(base).sub(s.base).divideScalar(Math.max(dt, 1e-4))
      if (drift.length() > 40) {
        s.tip.copy(goal)
        s.speed.set(0, 0, 0)
      }
      for (let i = 0; i < steps; i++) {
        s.speed.x += ((goal.x - s.tip.x) * s.stiff - (s.speed.x - drift.x) * s.damp - s.speed.x * s.drag) * h
        s.speed.y += ((goal.y - s.tip.y) * s.stiff - (s.speed.y - drift.y) * s.damp - s.speed.y * s.drag - 9.8 * s.heavy) * h
        s.speed.z += ((goal.z - s.tip.z) * s.stiff - (s.speed.z - drift.z) * s.damp) * h
        s.tip.addScaledVector(s.speed, h)
      }
      s.base.copy(base)
      const direction = s.tip.clone().sub(base)
      if (direction.lengthSq() < 1e-6) direction.copy(goal).sub(base)
      direction.normalize()
      const rest = goal.sub(base).normalize(), away = direction.angleTo(rest)
      if (away > s.limit) direction.lerp(rest, 1 - s.limit / away).normalize()
      s.tip.copy(base).addScaledVector(direction, length)
      direction.applyQuaternion(q.invert())
      s.bone.quaternion.setFromUnitVectors(s.rest, direction)
      s.bone.updateMatrixWorld(true)
    }
    this.fresh = false
  }

  point(name: BoneName, out = new THREE.Vector3()) {
    return out.setFromMatrixPosition(this.bones[name].matrixWorld)
  }

  dispose() {
    this.root.removeFromParent()
    this.mesh.skeleton.dispose()
    this.shade.dispose()
  }
}

const SPINS = [I.spin, I.whirl, I.turn]

// Al cambiar de animación guarda la diferencia con la pose anterior y la va apagando: nunca hay un salto.
export class Actor {
  readonly out = blank()
  readonly target = blank()
  private offset = blank()
  private rate = blank()
  private speed = blank()
  private key = ''
  private omega = 25
  private started = false

  constructor(readonly figure: Figure) {}

  drive(key: string, dt: number, blend = 0.22) {
    const { out, target, offset, rate, speed } = this
    if (!this.started) {
      this.started = true
      this.key = key
      out.set(target)
    } else if (key !== this.key) {
      this.key = key
      this.omega = 5 / blend
      for (let d = 0; d < out.length; d++) {
        let gap = out[d] - target[d]
        if (SPINS.includes(d)) gap -= Math.round(gap / 360) * 360
        offset[d] = gap
        rate[d] = THREE.MathUtils.clamp(speed[d] * 0.45, -900, 900)
      }
    }
    const { omega } = this, decay = Math.exp(-omega * dt)
    for (let d = 0; d < out.length; d++) {
      const j = rate[d] + omega * offset[d]
      offset[d] = decay * (offset[d] + j * dt)
      rate[d] = decay * (rate[d] - j * omega * dt)
      const next = target[d] + offset[d]
      if (dt > 0) speed[d] = (next - out[d]) / dt
      out[d] = next
    }
    this.figure.apply(out)
    this.figure.swing(dt)
  }

  cut() {
    this.started = false
    this.offset.fill(0)
    this.rate.fill(0)
    this.speed.fill(0)
    this.figure.settle()
  }
}
