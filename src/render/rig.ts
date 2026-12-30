import * as THREE from 'three'
import { damp } from '../anim/animator'

export interface Shot {
  x: number; y: number; z?: number
  size: number
  yaw?: number
  pitch?: number
  roll?: number
}

// Cámara lateral. `size` son los metros de alto que se ven en horizontal; en vertical manda el ancho.
export class Rig {
  readonly camera = new THREE.PerspectiveCamera(30, 1, 0.5, 420)
  steadiness = 1
  private focus = new THREE.Vector3()
  private size = 11
  private yaw = 0.1
  private pitch = 0.13
  private roll = 0
  private shake = 0
  private clock = 0
  private punch = 0

  get portrait() {
    return THREE.MathUtils.clamp((1.15 - this.camera.aspect) / 0.6, 0, 1)
  }

  resize(aspect: number) {
    this.camera.aspect = aspect
    this.camera.updateProjectionMatrix()
  }

  jolt(force: number) {
    this.shake = Math.min(1.3, this.shake + force)
  }

  kick(force: number) {
    this.punch = Math.min(1, this.punch + force)
  }

  follow(shot: Shot, dt: number, speed = 6, liftSpeed = speed) {
    const k = (from: number, to: number, l = speed) => damp(from, to, l, dt)
    this.focus.set(k(this.focus.x, shot.x), k(this.focus.y, shot.y, liftSpeed), k(this.focus.z, shot.z ?? 0))
    this.size = k(this.size, shot.size)
    this.yaw = k(this.yaw, shot.yaw ?? 0.1)
    this.pitch = k(this.pitch, shot.pitch ?? 0.13)
    this.roll = k(this.roll, shot.roll ?? 0)
  }

  // Sigue al corredor sin retraso horizontal: a esta velocidad cualquier retraso se nota.
  track(x: number, shot: Shot, dt: number) {
    this.follow(shot, dt, 4.2, 5)
    this.focus.x = x
  }

  cut(shot: Shot) {
    this.follow(shot, 1e6)
    this.shake = 0
    this.punch = 0
  }

  // Alto visible para que quepan `wide` metros de ancho.
  fit(tall: number, wide: number) {
    return Math.max(tall, wide / this.camera.aspect)
  }

  density(pixels: number) {
    return pixels / this.size
  }

  apply(dt: number) {
    this.clock += dt
    this.shake *= Math.exp(-dt * 5.5)
    this.punch *= Math.exp(-dt * 7)
    const { camera, focus } = this, s = this.shake * this.steadiness, t = this.clock
    const distance = (this.size * (1 - this.punch * 0.07)) / 2 / Math.tan((camera.fov * Math.PI) / 360)
    const cp = Math.cos(this.pitch)
    camera.position.set(focus.x - Math.sin(this.yaw) * cp * distance, focus.y + Math.sin(this.pitch) * distance, focus.z + Math.cos(this.yaw) * cp * distance)
    camera.up.set(0, 1, 0)
    camera.lookAt(focus)
    camera.position.x += Math.sin(t * 71) * s * 0.2
    camera.position.y += Math.sin(t * 83 + 1) * s * 0.24
    camera.rotateZ(this.roll + Math.sin(t * 57) * s * 0.018)
    camera.updateMatrixWorld()
  }
}
