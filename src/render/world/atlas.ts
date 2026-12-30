import * as THREE from 'three'
import { FOG, mood } from '../ink'

export interface Region { u0: number; v0: number; u1: number; v1: number; aspect: number }

export class Atlas {
  readonly canvas = document.createElement('canvas')
  // Se sube tal cual y el color se convierte en el sombreador: convertirlo al subirlo congela el juego una décima de segundo.
  readonly texture: THREE.CanvasTexture
  private readonly ctx: CanvasRenderingContext2D
  private line: { x: number; w: number; y: number }[]

  constructor(readonly size = 2048, readonly height = size) {
    this.line = [{ x: 0, w: size, y: 0 }]
    this.canvas.width = size
    this.canvas.height = height
    this.ctx = this.canvas.getContext('2d')!
    this.texture = new THREE.CanvasTexture(this.canvas)
    this.texture.anisotropy = 4
    this.texture.generateMipmaps = true
    this.texture.minFilter = THREE.LinearMipmapLinearFilter
  }

  // Guarda el perfil de lo ya dibujado y pone cada recuadro donde quede más arriba.
  private spot(w: number, h: number) {
    let best: { x: number; y: number } | null = null
    this.line.forEach(({ x }, i) => {
      if (x + w > this.size) return
      let y = 0
      for (let k = i; k < this.line.length && this.line[k].x < x + w; k++) y = Math.max(y, this.line[k].y)
      if (y + h <= this.height && (!best || y < best.y)) best = { x, y }
    })
    if (!best) throw new Error('No caben más dibujos en la hoja')
    const { x, y } = best as { x: number; y: number }
    const rest = this.line.flatMap((it) => {
      const end = it.x + it.w, parts = []
      if (it.x < x) parts.push({ x: it.x, w: Math.min(end, x) - it.x, y: it.y })
      if (end > x + w) parts.push({ x: Math.max(it.x, x + w), w: end - Math.max(it.x, x + w), y: it.y })
      return parts
    })
    this.line = [...rest, { x, w, y: y + h }].sort((p, q) => p.x - q.x)
    return { x: x + 3, y: y + 3 }
  }

  draw(w: number, h: number, paint: (ctx: CanvasRenderingContext2D, w: number, h: number) => void): Region {
    const { x, y } = this.spot(w + 6, h + 6)
    const { ctx } = this
    ctx.save()
    ctx.translate(x, y)
    ctx.beginPath()
    ctx.rect(0, 0, w, h)
    ctx.clip()
    paint(ctx, w, h)
    ctx.restore()
    return { u0: x / this.size, v0: 1 - (y + h) / this.height, u1: (x + w) / this.size, v1: 1 - y / this.height, aspect: w / h }
  }

  get used() {
    return Math.max(...this.line.map((it) => it.y)) / this.height
  }

  dispose() {
    this.texture.dispose()
  }
}

export const css = (hex: number) => `#${hex.toString(16).padStart(6, '0')}`

export function wrap(ctx: CanvasRenderingContext2D, text: string, width: number) {
  const rows: string[] = []
  let row = ''
  for (const word of text.split(' ')) {
    const next = row ? `${row} ${word}` : word
    if (row && ctx.measureText(next).width > width) {
      rows.push(row)
      row = word
    } else row = next
  }
  return [...rows, row]
}

// Busca el tamaño de letra más grande con el que el texto cabe en el recuadro.
export function fitText(ctx: CanvasRenderingContext2D, text: string, w: number, h: number, font: string, largest = 200) {
  for (let size = largest; size > 12; size -= 4) {
    ctx.font = `${size}px ${font}`
    const rows = wrap(ctx, text, w)
    if (rows.length * size * 1.02 <= h && rows.every((r) => ctx.measureText(r).width <= w)) return { size, rows }
  }
  ctx.font = `12px ${font}`
  return { size: 12, rows: [text] }
}

const VERTEX = /* glsl */ `
attribute float phase;
varying vec2 vUv;
varying vec3 vWorld;
varying float vPhase;
varying float vDistance;
void main() {
  vUv = uv;
  vPhase = phase;
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  vec4 view = viewMatrix * world;
  vDistance = -view.z;
  gl_Position = projectionMatrix * view;
}
`

const FRAGMENT = /* glsl */ `
uniform sampler2D uMap;
uniform float uTime;
varying vec2 vUv;
varying vec3 vWorld;
varying float vPhase;
varying float vDistance;
${FOG}
void main() {
  vec4 texel = texture2D(uMap, vUv);
  if (texel.a < 0.01) discard;
  float buzz = 1.0;
  if (vPhase > 0.0) {
    float t = uTime * (0.7 + fract(vPhase * 7.3)) + vPhase * 40.0;
    buzz = 1.0 - 0.75 * step(0.965, fract(sin(floor(t * 11.0)) * 43.7)) * step(0.6, fract(vPhase * 3.7));
  }
  vec3 color = haze(sRGBTransferEOTF(texel).rgb * buzz, vWorld, vDistance * 0.7);
  gl_FragColor = vec4(color, texel.a);
  #include <colorspace_fragment>
}
`

export const printMaterial = (atlas: Atlas) =>
  new THREE.ShaderMaterial({ uniforms: { ...mood, uMap: { value: atlas.texture } }, vertexShader: VERTEX, fragmentShader: FRAGMENT, transparent: true, depthWrite: false, side: THREE.DoubleSide })

export class Prints {
  private position: number[] = []
  private uv: number[] = []
  private phase: number[] = []
  private index: number[] = []

  add(region: Region, corners: [THREE.Vector3Like, THREE.Vector3Like, THREE.Vector3Like, THREE.Vector3Like], phase = 0) {
    const first = this.position.length / 3
    for (const c of corners) this.position.push(c.x, c.y, c.z)
    this.uv.push(region.u0, region.v0, region.u1, region.v0, region.u1, region.v1, region.u0, region.v1)
    this.phase.push(phase, phase, phase, phase)
    this.index.push(first, first + 1, first + 2, first, first + 2, first + 3)
    return this
  }

  flat(region: Region, x: number, y: number, z: number, w: number, h: number, phase = 0) {
    return this.add(region, [{ x: x - w / 2, y: y - h / 2, z }, { x: x + w / 2, y: y - h / 2, z }, { x: x + w / 2, y: y + h / 2, z }, { x: x - w / 2, y: y + h / 2, z }], phase)
  }

  build() {
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(this.position, 3))
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2))
    geometry.setAttribute('phase', new THREE.Float32BufferAttribute(this.phase, 1))
    geometry.setIndex(this.index)
    return geometry
  }
}

const HALO_VERTEX = /* glsl */ `
attribute vec3 tint;
attribute float phase;
varying vec2 vUv;
varying vec3 vTint;
uniform float uTime;
varying float vDistance;
void main() {
  vUv = uv * 2.0 - 1.0;
  float t = uTime * (0.7 + fract(phase * 7.3)) + phase * 40.0;
  float buzz = 1.0 - 0.75 * step(0.965, fract(sin(floor(t * 11.0)) * 43.7)) * step(0.6, fract(phase * 3.7));
  vTint = tint * (0.86 + 0.14 * sin(uTime * 2.2 + phase * 30.0)) * mix(1.0, buzz, step(0.001, phase));
  vec4 view = modelViewMatrix * vec4(position, 1.0);
  vDistance = -view.z;
  gl_Position = projectionMatrix * view;
}
`

const HALO_FRAGMENT = /* glsl */ `
varying vec2 vUv;
varying vec3 vTint;
varying float vDistance;
uniform vec2 uFogRange;
void main() {
  float d = clamp(1.0 - length(vUv), 0.0, 1.0);
  float fade = 1.0 - smoothstep(uFogRange.x * 1.5, uFogRange.y, vDistance);
  gl_FragColor = vec4(vTint * d * d * fade, 1.0);
}
`

const HALO = new THREE.ShaderMaterial({ uniforms: mood, vertexShader: HALO_VERTEX, fragmentShader: HALO_FRAGMENT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })

export class Halos {
  private position: number[] = []
  private uv: number[] = []
  private tint: number[] = []
  private phase: number[] = []
  private index: number[] = []

  constructor(private readonly strength = 1) {}

  add(x: number, y: number, z: number, w: number, h: number, color: number, power = 0.5, phase = 0) {
    const first = this.position.length / 3, c = new THREE.Color(color).multiplyScalar(this.strength)
    for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
      this.position.push(x + (u - 0.5) * w, y + (v - 0.5) * h, z)
      this.uv.push(u, v)
      this.tint.push(c.r * power, c.g * power, c.b * power)
      this.phase.push(phase)
    }
    this.index.push(first, first + 1, first + 2, first, first + 2, first + 3)
    return this
  }

  floor(x: number, y: number, z: number, w: number, d: number, color: number, power = 0.35, phase = 0) {
    const first = this.position.length / 3, c = new THREE.Color(color)
    for (const [u, v] of [[0, 1], [1, 1], [1, 0], [0, 0]]) {
      this.position.push(x + (u - 0.5) * w, y, z + (v - 0.5) * d)
      this.uv.push(u, v)
      this.tint.push(c.r * power, c.g * power, c.b * power)
      this.phase.push(phase)
    }
    this.index.push(first, first + 1, first + 2, first, first + 2, first + 3)
    return this
  }

  mesh() {
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(this.position, 3))
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2))
    geometry.setAttribute('tint', new THREE.Float32BufferAttribute(this.tint, 3))
    geometry.setAttribute('phase', new THREE.Float32BufferAttribute(this.phase, 1))
    geometry.setIndex(this.index)
    const mesh = new THREE.Mesh(geometry, HALO)
    mesh.renderOrder = 6
    return mesh
  }
}
