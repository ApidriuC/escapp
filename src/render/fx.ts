import * as THREE from 'three'
import { mood } from './ink'
import { Atlas, type Region } from './world/atlas'
import { paintBurst } from './world/signage'

const FRAMES = ['puff', 'star', 'line', 'shard', 'card', 'ring', 'drop', 'spark', 'note', 'bolt', 'heart', 'check', 'slice', 'pixel', 'llaves', 'punto'] as const
export type Frame = (typeof FRAMES)[number]
const COLUMNS = 4, CELL = 128, MAX = 620

// Rojo es el relleno, que toma el color de cada partícula; lo opaco sin rojo queda como tinta.
function drawFrames() {
  const canvas = document.createElement('canvas')
  canvas.width = COLUMNS * CELL
  canvas.height = Math.ceil(FRAMES.length / COLUMNS) * CELL
  const ctx = canvas.getContext('2d')!
  const shape = (points: [number, number][]) => {
    ctx.beginPath()
    points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
    ctx.closePath()
  }
  const inked = (width = 9) => {
    ctx.lineJoin = 'round'
    ctx.lineWidth = width
    ctx.strokeStyle = '#000'
    ctx.stroke()
    ctx.fillStyle = '#f00'
    ctx.fill()
  }
  const paint: Record<Exclude<Frame, 'slice' | 'llaves' | 'punto'>, () => void> = {
    puff() {
      const blobs = [[0, 0, 34], [-26, 8, 22], [26, 6, 23], [-12, -20, 22], [14, -22, 21], [0, 20, 22]]
      ctx.fillStyle = '#000'
      for (const [x, y, r] of blobs) { ctx.beginPath(); ctx.arc(x, y, r + 5, 0, 7); ctx.fill() }
      ctx.fillStyle = '#f00'
      for (const [x, y, r] of blobs) { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill() }
      ctx.strokeStyle = '#000'
      ctx.lineWidth = 4
      ctx.beginPath(); ctx.arc(6, 8, 18, 0.3, 1.9); ctx.stroke()
    },
    star() { shape(Array.from({ length: 16 }, (_, i) => { const r = i % 2 ? 26 : 54, a = (i / 16) * Math.PI * 2; return [Math.cos(a) * r, Math.sin(a) * r] })); inked(8) },
    line() { shape([[-60, 0], [0, -7], [60, 0], [0, 7]]); ctx.fillStyle = '#f00'; ctx.fill() },
    shard() { shape([[-34, 30], [-8, -46], [38, 18]]); inked(7) },
    card() { shape([[-40, -28], [40, -28], [40, 28], [-40, 28]]); inked(7) },
    pixel() { shape([[-38, -38], [38, -38], [38, 38], [-38, 38]]); inked(10) },
    ring() { ctx.strokeStyle = '#f00'; ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(0, 0, 50, 0, 7); ctx.stroke() },
    drop() { shape([[0, -46], [22, 6], [16, 28], [0, 36], [-16, 28], [-22, 6]]); inked(7) },
    spark() { shape([[0, -52], [9, -9], [52, 0], [9, 9], [0, 52], [-9, 9], [-52, 0], [-9, -9]]); ctx.fillStyle = '#f00'; ctx.fill() },
    note() { shape([[-40, -40], [40, -40], [40, 22], [22, 40], [-40, 40]]); inked(7); shape([[40, 22], [22, 22], [22, 40]]); ctx.fillStyle = '#600'; ctx.fill() },
    bolt() { shape([[6, -54], [-24, 8], [-4, 8], [-12, 54], [26, -12], [4, -12]]); inked(7) },
    heart() { ctx.beginPath(); ctx.moveTo(0, 42); ctx.bezierCurveTo(-70, -10, -34, -56, 0, -20); ctx.bezierCurveTo(34, -56, 70, -10, 0, 42); inked(8) },
    check() { ctx.lineCap = 'round'; ctx.lineJoin = 'round'; for (const [w, c] of [[26, '#000'], [15, '#f00']] as const) { ctx.lineWidth = w; ctx.strokeStyle = c; ctx.beginPath(); ctx.moveTo(-34, 2); ctx.lineTo(-10, 28); ctx.lineTo(36, -28); ctx.stroke() } },
  }
  const slice = () => {
    shape([[-40, -34], [40, -34], [0, 50]])
    inked(8)
    ctx.fillStyle = '#a00'
    ctx.beginPath(); ctx.roundRect(-46, -46, 92, 20, 10); ctx.fill(); ctx.lineWidth = 6; ctx.stroke()
    ctx.fillStyle = '#700'
    for (const [x, y, r] of [[-15, -10, 9], [15, -8, 9], [0, 16, 8]]) { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill() }
  }
  const code = (text: string) => {
    ctx.font = '92px Bungee'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.lineJoin = 'round'
    ctx.lineWidth = 16
    ctx.strokeStyle = '#000'
    ctx.strokeText(text, 0, 6, 104)
    ctx.fillStyle = '#f00'
    ctx.fillText(text, 0, 6, 104)
  }
  FRAMES.forEach((name, i) => {
    ctx.save()
    ctx.translate((i % COLUMNS) * CELL + CELL / 2, Math.floor(i / COLUMNS) * CELL + CELL / 2)
    if (name === 'slice') slice()
    else if (name === 'llaves') code('{ }')
    else if (name === 'punto') code(';')
    else paint[name]()
    ctx.restore()
  })
  const texture = new THREE.CanvasTexture(canvas)
  texture.minFilter = THREE.LinearMipmapLinearFilter
  return texture
}

const VERTEX = /* glsl */ `
attribute vec3 spot;
attribute vec4 look;
attribute vec4 tint;
varying vec2 vUv;
varying vec4 vTint;
void main() {
  float row = floor(look.w / ${COLUMNS}.0), column = look.w - row * ${COLUMNS}.0;
  vec2 grid = vec2(${COLUMNS}.0, ${Math.ceil(FRAMES.length / COLUMNS)}.0);
  vUv = (vec2(column, grid.y - 1.0 - row) + uv) / grid;
  vTint = tint;
  vec4 view = viewMatrix * vec4(spot, 1.0);
  float c = cos(look.z), s = sin(look.z);
  view.xy += mat2(c, s, -s, c) * (position.xy * look.xy);
  gl_Position = projectionMatrix * view;
}
`
const FRAGMENT = /* glsl */ `
uniform sampler2D uMap;
uniform vec3 uInkColor;
varying vec2 vUv;
varying vec4 vTint;
void main() {
  vec4 texel = texture2D(uMap, vUv);
  float a = texel.a * vTint.a;
  if (a < 0.01) discard;
  gl_FragColor = vec4(mix(uInkColor, vTint.rgb, texel.r / max(texel.a, 0.01)), a);
  #include <colorspace_fragment>
}
`

interface Particle {
  frame: number
  x: number; y: number; z: number
  vx: number; vy: number; vz: number
  gravity: number; drag: number
  w: number; h: number; grow: number
  turn: number; spin: number; flutter: number
  life: number; age: number
  r: number; g: number; b: number; alpha: number
  floor: number
}

export interface Burst {
  frame: Frame
  x: number; y: number; z?: number
  count?: number
  spread?: number
  speed?: number
  angle?: number
  fan?: number
  gravity?: number
  drag?: number
  size?: number
  stretch?: number
  grow?: number
  life?: number
  spin?: number
  flutter?: number
  colors: number[]
  alpha?: number
  drift?: number
  floor?: number
  along?: boolean
}

export class Fx {
  readonly mesh: THREE.InstancedMesh | THREE.Mesh
  private readonly live: Particle[] = []
  private readonly spot: THREE.InstancedBufferAttribute
  private readonly look: THREE.InstancedBufferAttribute
  private readonly tint: THREE.InstancedBufferAttribute
  private readonly geometry = new THREE.InstancedBufferGeometry()
  private readonly color = new THREE.Color()

  constructor() {
    const plane = new THREE.PlaneGeometry(1, 1)
    this.geometry.index = plane.index
    this.geometry.setAttribute('position', plane.getAttribute('position'))
    this.geometry.setAttribute('uv', plane.getAttribute('uv'))
    const make = (n: number) => new THREE.InstancedBufferAttribute(new Float32Array(MAX * n), n).setUsage(THREE.DynamicDrawUsage)
    this.spot = make(3)
    this.look = make(4)
    this.tint = make(4)
    this.geometry.setAttribute('spot', this.spot)
    this.geometry.setAttribute('look', this.look)
    this.geometry.setAttribute('tint', this.tint)
    this.geometry.instanceCount = 0
    this.mesh = new THREE.Mesh(this.geometry, new THREE.ShaderMaterial({
      uniforms: { uMap: { value: drawFrames() }, uInkColor: mood.uInkColor }, vertexShader: VERTEX, fragmentShader: FRAGMENT, transparent: true, depthWrite: false,
    }))
    this.mesh.frustumCulled = false
    this.mesh.renderOrder = 8
  }

  burst(b: Burst) {
    const { count = 1, spread = 0.2, speed = 2, angle = Math.PI / 2, fan = Math.PI, size = 0.4, stretch = 1, life = 0.6 } = b
    for (let i = 0; i < count && this.live.length < MAX; i++) {
      const a = angle + (Math.random() - 0.5) * fan, v = speed * (0.45 + Math.random() * 0.75), s = size * (0.65 + Math.random() * 0.7)
      this.color.set(b.colors[Math.floor(Math.random() * b.colors.length)])
      this.live.push({
        frame: FRAMES.indexOf(b.frame),
        x: b.x + (Math.random() - 0.5) * spread, y: b.y + (Math.random() - 0.5) * spread, z: (b.z ?? 0) + (Math.random() - 0.5) * spread,
        vx: Math.cos(a) * v + (b.drift ?? 0), vy: Math.sin(a) * v, vz: (Math.random() - 0.5) * v * 0.7,
        gravity: b.gravity ?? 0, drag: b.drag ?? 1.5, w: s * stretch, h: s, grow: b.grow ?? 0,
        turn: b.along ? a : Math.random() * 6.3, spin: (Math.random() - 0.5) * 2 * (b.spin ?? 0), flutter: b.flutter ?? 0,
        life: life * (0.7 + Math.random() * 0.6), age: 0, r: this.color.r, g: this.color.g, b: this.color.b, alpha: b.alpha ?? 1, floor: b.floor ?? -1e9,
      })
    }
  }

  clear() {
    this.live.length = 0
  }

  update(dt: number) {
    const { live, spot, look, tint } = this
    let n = 0
    if (!live.length && !this.geometry.instanceCount) return
    for (let i = 0; i < live.length; i++) {
      const p = live[i]
      p.age += dt
      if (p.age >= p.life) continue
      const k = Math.exp(-p.drag * dt)
      p.vx *= k
      p.vy = p.vy * k - p.gravity * dt
      p.vz *= k
      p.x += (p.vx + Math.sin(p.age * 7 + i) * p.flutter) * dt
      p.y += p.vy * dt
      p.z += p.vz * dt
      if (p.y < p.floor) {
        p.y = p.floor
        p.vy *= -0.3
        p.vx *= 0.6
        p.spin *= 0.5
      }
      p.turn += p.spin * dt
      const u = p.age / p.life, size = 1 + p.grow * u, fade = u > 0.7 ? (1 - u) / 0.3 : 1
      const flap = p.flutter ? 0.35 + 0.65 * Math.abs(Math.cos(p.age * 6 + i)) : 1
      spot.setXYZ(n, p.x, p.y, p.z)
      look.setXYZW(n, p.w * size * (p.frame === 0 ? Math.sqrt(fade) : 1), p.h * size * flap * (p.frame === 0 ? Math.sqrt(fade) : 1), p.turn, p.frame)
      tint.setXYZW(n, p.r, p.g, p.b, p.alpha * (p.frame === 0 ? 1 : fade))
      live[n++] = p
    }
    live.length = n
    this.geometry.instanceCount = n
    spot.needsUpdate = look.needsUpdate = tint.needsUpdate = true
  }
}

const WORDS: Record<string, [text: string, fill: number, burst: number]> = {
  paf: ['¡PAF!', 0xf0c23c, 0xc2453c], clonc: ['¡CLONC!', 0xffffff, 0x3f6f9a], pum: ['¡PUM!', 0xf0c23c, 0xdd5a2c], auch: ['¡AUCH!', 0xffffff, 0xc93f35],
  crash: ['¡CRASH!', 0xffffff, 0x3d8fa0], boing: ['¡BOING!', 0xffffff, 0xdd7a2c], wiii: ['¡WIII!', 0xffffff, 0x3d8fa0], splat: ['¡SPLAT!', 0xffffff, 0x7a9440],
  uf: ['¡UF!', 0xffffff, 0xe07b2e], tras: ['¡TRAS!', 0xf0c23c, 0x3f6f9a], front: ['¡MORTAL!', 0xffffff, 0xc2453c], back: ['¡AL REVÉS!', 0xffffff, 0x3d8fa0], spin: ['¡GIRO!', 0xffffff, 0x3f6f9a],
  plop: ['¡PLOP!', 0xffffff, 0xc2453c], cerrado: ['¡CERRADO!', 0xffffff, 0x3f8a62], nam: ['¡ÑAM!', 0xffffff, 0xc8392f], commit: ['COMMIT', 0xffffff, 0x3f9a68], esc: ['¡ESC!', 0xffffff, 0xc93f35], fuf: ['¡FIUU!', 0x3d8fa0, 0xfff4dc], ya: ['¡YA!', 0xd0453a, 0xf0c23c],
  muro: ['¡FIREWALL!', 0xf0c23c, 0xc2453c], asta: ['¡BUCLE INFINITO!', 0xffffff, 0x3f6f9a], grua: ['¡PUSH --FORCE!', 0xffffff, 0xdd5a2c], dron: ['¡A LA NUBE!', 0xffffff, 0x3d8fa0],
}
export type Word = keyof typeof WORDS

interface Shout { mesh: THREE.Mesh; t: number; life: number; size: number; tilt: number; aspect: number; drift: number }

export class Onomatopoeia {
  readonly group = new THREE.Group()
  private readonly atlas = new Atlas(2048, 2048)
  private readonly regions = new Map<string, Region>()
  private readonly pool: Shout[] = []
  private next = 0

  constructor() {
    for (const [name, [text, fill, burst]] of Object.entries(WORDS)) {
      const w = 200 + text.length * 40, h = 230
      this.regions.set(name, this.atlas.draw(w, h, (ctx) => paintBurst(ctx, text, w, h, fill, burst)))
    }
    const material = new THREE.ShaderMaterial({
      uniforms: { uMap: { value: this.atlas.texture } }, transparent: true, depthTest: false, depthWrite: false,
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform sampler2D uMap; varying vec2 vUv; void main() { gl_FragColor = texture2D(uMap, vUv); }',
    })
    for (let i = 0; i < 6; i++) {
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), material)
      mesh.renderOrder = 20
      mesh.visible = false
      this.group.add(mesh)
      this.pool.push({ mesh, t: 0, life: 0, size: 1, tilt: 0, aspect: 1, drift: 0 })
    }
  }

  say(word: Word, x: number, y: number, size = 1.3, life = 0.75, drift = 2) {
    const s = this.pool[this.next++ % this.pool.length], region = this.regions.get(word as string)!
    const uv = s.mesh.geometry.getAttribute('uv') as THREE.BufferAttribute
    uv.setXY(0, region.u0, region.v1)
    uv.setXY(1, region.u1, region.v1)
    uv.setXY(2, region.u0, region.v0)
    uv.setXY(3, region.u1, region.v0)
    uv.needsUpdate = true
    Object.assign(s, { t: 0, life, size, tilt: (Math.random() - 0.5) * 0.3, aspect: region.aspect, drift })
    s.mesh.position.set(x, y, 1.6)
    s.mesh.visible = true
  }

  clear() {
    for (const s of this.pool) s.mesh.visible = false
  }

  update(dt: number, camera: THREE.Camera) {
    for (const s of this.pool) {
      if (!s.mesh.visible) continue
      s.t += dt
      if (s.t > s.life) {
        s.mesh.visible = false
        continue
      }
      const pop = Math.min(1, s.t / 0.12), out = Math.max(0, (s.t - s.life + 0.14) / 0.14)
      const k = s.size * (0.3 + 0.7 * (1 + 2.6 * (pop - 1) ** 3 + 1.6 * (pop - 1) ** 2)) * (1 - out)
      s.mesh.scale.set(k * s.aspect, k, 1)
      s.mesh.position.x += s.drift * dt
      s.mesh.position.y += dt * 0.5
      s.mesh.quaternion.copy(camera.quaternion)
      s.mesh.rotateZ(s.tilt + Math.sin(s.t * 40) * 0.03 * (1 - pop))
    }
  }
}

const RAIN_VERTEX = /* glsl */ `
attribute vec3 seed;
uniform float uTime;
uniform vec3 uCenter;
uniform float uDry;
varying float vAlpha;
void main() {
  vec3 room = vec3(46.0, 30.0, 26.0);
  float fall = 24.0 + seed.y * 9.0;
  vec3 base = vec3(seed.x * room.x, seed.y * room.y - uTime * fall, seed.z * room.z);
  base.x -= uTime * 5.0;
  vec3 p = mod(base - uCenter, room) - room * 0.5 + uCenter;
  p.z = seed.z * 24.0 - 15.0;
  p += vec3(0.2, 1.0, 0.0) * position.y * 0.85 + vec3(position.x * 0.022, 0.0, 0.0);
  vAlpha = (0.16 + seed.x * 0.26) * (1.0 - uDry * 0.9);
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}
`

export class Rain {
  readonly mesh: THREE.Mesh
  private readonly center = { value: new THREE.Vector3() }
  // Bajo techo casi no se dibuja: el edificio está cortado por delante y parecería que llueve adentro.
  readonly dry = { value: 0 }

  constructor(count = 900) {
    const plane = new THREE.PlaneGeometry(1, 1), geometry = new THREE.InstancedBufferGeometry()
    geometry.index = plane.index
    geometry.setAttribute('position', plane.getAttribute('position'))
    const seed = new Float32Array(count * 3).map(() => Math.random())
    geometry.setAttribute('seed', new THREE.InstancedBufferAttribute(seed, 3))
    geometry.instanceCount = count
    this.mesh = new THREE.Mesh(geometry, new THREE.ShaderMaterial({
      uniforms: { uTime: mood.uTime, uCenter: this.center, uDry: this.dry }, vertexShader: RAIN_VERTEX, transparent: true, depthWrite: false,
      fragmentShader: 'varying float vAlpha; void main() { gl_FragColor = vec4(0.72, 0.9, 1.0, vAlpha); }',
    }))
    this.mesh.frustumCulled = false
    this.mesh.renderOrder = 9
  }

  update(camera: THREE.Camera) {
    this.center.value.copy(camera.position)
  }
}
