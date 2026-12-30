import * as THREE from 'three'
import type { AudioEngine } from '../audio/engine'
import type { Stage } from '../render/stage'
import type { Ui } from '../ui/ui'
import type { InsetName } from '../render/world/signage'
import type { Puppet } from './puppet'
import { Sets } from './sets'

interface Frame { x: number; y: number; z?: number; tall: number; wide: number; yaw?: number; pitch?: number; roll?: number }

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
export const PALE = [0xfff6e8, 0xe8dfd2]

export class Director {
  rate = 1
  cast: Puppet[] = []
  live: ((dt: number) => void)[] = []
  shot: Frame = { x: 0, y: 1, tall: 5, wide: 5 }
  pace = 4
  readonly sets = new Sets()
  protected waiting: { ready: () => boolean; go: () => void }[] = []
  protected fast = false
  private readonly pinned = new THREE.Group()

  constructor(readonly stage: Stage, readonly ui: Ui, readonly audio: AudioEngine) {
    stage.renderer.initTexture(this.sets.atlas.texture)
    stage.scene.add(stage.rig.camera)
    stage.rig.camera.add(this.pinned)
  }

  get hero() {
    return this.cast[0]
  }

  wait(seconds: number) {
    return this.stage.anim.wait(seconds)
  }

  until(ready: () => boolean) {
    return new Promise<void>((go) => this.waiting.push({ ready, go }))
  }

  cut(frame: Frame, flash = true) {
    const { rig } = this.stage
    this.shot = frame
    rig.cut({ ...frame, size: rig.fit(frame.tall, frame.wide) })
    if (flash && !this.fast) this.ui.flash()
  }

  pan(frame: Partial<Frame>, pace = 3) {
    this.shot = { ...this.shot, ...frame }
    this.pace = pace
  }

  sound(name: string, options = {}) {
    if (!this.fast) this.audio.play(name, options)
  }

  say(who: Puppet, text: string, seconds: number, shout = false) {
    who.say(seconds * 0.85)
    if (this.fast) return
    const index = this.cast.indexOf(who) - 1
    this.audio.voice(index < 0 ? 'hero' : this.stage.crew.team, Math.max(0, index), text, 0)
    this.ui.bubble(text, () => {
      const head = who.figure.point('head')
      return this.stage.project(head.x, head.y + 0.28, head.z)
    }, seconds, { shout })
  }

  add<T extends THREE.Object3D>(object: T, x = 0, y = 0, z = 0) {
    object.position.set(x, y, z)
    this.stage.set.add(object)
    return object
  }

  boom(x: number, y: number, force: number, count = 14) {
    this.stage.fx.burst({ frame: 'puff', x, y: y + 0.15, z: 0.7, count, spread: 1.6, size: 0.6, speed: 4.6, fan: 3, life: 0.6, grow: 0.8, drag: 4, colors: PALE })
    this.stage.rig.jolt(force)
  }

  // Recuadro pegado a la pantalla; u y v van de -1 a 1 y el tamaño es una fracción del alto.
  inset(name: InsetName, u: number, v: number, size: number, tilt = 0.06) {
    const mesh = this.sets.inset(name), { camera } = this.stage.rig
    let t = 0, leaving = 0
    this.pinned.add(mesh)
    this.live.push((dt) => {
      t += dt
      const high = Math.tan((camera.fov * Math.PI) / 360) * 2, wide = high * camera.aspect, side = Math.min(size * 2 * high, (wide * size * 2) / 0.8)
      if (leaving) leaving += dt
      const pop = clamp(t / 0.3), k = side * (1 + 2.7 * (pop - 1) ** 3 + 1.7 * (pop - 1) ** 2) * clamp(1 - leaving / 0.16)
      mesh.scale.setScalar(Math.max(0.0001, k))
      mesh.position.set(clamp(u * wide, -wide + side * 0.66, wide - side * 0.66), clamp(v * high, -high + side * 0.54, high - side * 0.54), -2)
      mesh.rotation.z = tilt + Math.sin(t * 2.4) * 0.012 + (1 - pop) * 0.5
    })
    return { mesh, leave: () => (leaving ||= 0.001) }
  }

  fiesta(x: number, y: number, count = 40) {
    this.stage.fx.burst({ frame: 'note', x, y, z: 0.5, count, spread: 2.4, size: 0.16, speed: 7, angle: Math.PI / 2, fan: 2.4, gravity: 8, drag: 1.4, spin: 8, flutter: 1, life: 1.7, floor: 0.06, colors: [0xf0c23c, 0xe0574a, 0x4fa3a8, 0x94c79a, 0xfff4dc] })
  }

  protected unpin() {
    for (const o of this.pinned.children) (o as THREE.Mesh).geometry.dispose()
    this.pinned.clear()
  }
}
