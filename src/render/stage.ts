import * as THREE from 'three'
import { ACTING } from '../anim/acting'
import { Animator, damp } from '../anim/animator'
import { CLIPS } from '../anim/clips'
import { set } from '../anim/pose'
import { Runner } from '../anim/runner'
import { HERO, TEAMS } from '../game/looks'
import type { TeamId } from '../sim/level'
import { LEVELS } from '../sim/levels'
import type { Sim } from '../sim/sim'
import type { BodyData, Look } from './character/body'
import { Actor, dress, Figure, type BodyGeometry } from './character/figure'
import { carve } from './character/workshop'
import { Crew } from './crew'
import { Fx, Onomatopoeia, Rain } from './fx'
import { mood } from './ink'
import { Rig } from './rig'
import { City } from './world/city'
import { Sky } from './world/sky'
import { THEMES, type Theme } from './world/themes'

export type Graphics = 'auto' | 'high' | 'saver'

const LOOKS = [HERO, ...Object.values(TEAMS).flat()]
export const sculptAll = (progress: (share: number) => void) => carve(LOOKS, matchMedia('(pointer: coarse)').matches ? 1.22 : 1, progress)

// Cae sobre la tecla, se encoge, sale en mortal y queda suspendido en pleno salto.
const LEAP = [
  [CLIPS.leap, 1.2], [ACTING.crouch, 0.3], [CLIPS.leap, 0], [CLIPS.front, 0.14], [CLIPS.front, 0.3], [CLIPS.front, 0.45],
  [CLIPS.front, 0.6], [CLIPS.front, 0.75], [CLIPS.front, 0.9], [CLIPS.leap, 0.2], [CLIPS.leap, 0.32], [CLIPS.leap, 0.44],
] as const

const point = new THREE.Vector3()

export class Stage {
  readonly renderer: THREE.WebGLRenderer
  readonly scene = new THREE.Scene()
  readonly rig = new Rig()
  readonly fx = new Fx()
  readonly words = new Onomatopoeia()
  readonly rain = new Rain()
  readonly anim = new Animator()
  readonly set = new THREE.Group()
  hero!: { figure: Figure; actor: Actor; runner: Runner }
  city!: City
  crew!: Crew
  readonly sky = new Sky()
  theme!: Theme
  storm = 0
  frames = 0
  slow = 0
  private readonly bodies = new Map<Look, BodyGeometry>()
  private pixelRatio = 1
  private ceiling = 2
  private graphics: Graphics = 'auto'
  private frugal = false
  private flashes = 3
  private probe = { frames: 0, time: 0 }
  private cast: { figure: Figure; runner: Runner }[] = []
  private spots: THREE.Vector3[] = []
  private readonly frustum = new THREE.Frustum()
  private readonly lens = new THREE.Matrix4()
  private readonly ball = new THREE.Sphere(new THREE.Vector3(), 3.4)
  private readonly page = { w: 1, h: 1 }

  constructor(private readonly canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, stencil: true, powerPreference: 'high-performance' })
    this.renderer.autoClearStencil = true
    this.renderer.debug.checkShaderErrors = import.meta.env.DEV
    this.renderer.info.autoReset = false
    this.scene.matrixWorldAutoUpdate = true
    this.scene.add(this.fx.mesh, this.words.group, this.rain.mesh, this.sky.mesh, this.set)
    this.fit()
    addEventListener('resize', () => this.fit())
  }

  dress(data: BodyData[]) {
    LOOKS.forEach((look, i) => this.bodies.set(look, dress(data[i])))
    const figure = new Figure(this.bodies.get(HERO)!), actor = new Actor(figure)
    this.hero = { figure, actor, runner: new Runner(actor) }
    this.scene.add(figure.root)
  }

  body(look: Look) {
    return this.bodies.get(look)!
  }

  portraits() {
    const { renderer } = this, scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(24, 1, 0.1, 60)
    const shoot = (looks: Look[], theme: Theme, w: number, h: number, frame: { y: number; size: number; yaw: number }, spread: number) => {
      this.paint(theme)
      renderer.setPixelRatio(1)
      renderer.setSize(w, h, false)
      renderer.setClearColor(theme.sky[1])
      mood.uResolution.value.set(w, h)
      mood.uInk.value = Math.max(1.4, w / 170)
      mood.uDot.value = Math.max(3, w / 70)
      const cast = looks.map((look, i) => {
        const figure = new Figure(this.body(look), false), actor = new Actor(figure)
        CLIPS.run.sample(0.16 + i * 0.27, actor.target)
        set(actor.target, { mouth: 0.9, brows: 0.8, turn: frame.yaw })
        figure.root.position.set([0, -0.62, 0.62][i] * spread, 0, [0.5, -0.1, -0.35][i])
        actor.drive('foto', 0)
        scene.add(figure.root)
        return figure
      })
      const d = frame.size / 2 / Math.tan((camera.fov * Math.PI) / 360)
      camera.aspect = w / h
      camera.position.set(0, frame.y + 0.1, d)
      camera.lookAt(0, frame.y, 0)
      camera.updateProjectionMatrix()
      renderer.render(scene, camera)
      const url = this.canvas.toDataURL('image/jpeg', 0.9)
      for (const figure of cast) figure.dispose()
      return url
    }
    const teams = LEVELS.map(({ team }) => shoot(TEAMS[team], THEMES[team], 480, 360, { y: 1.22, size: 1.75, yaw: -52 }, 1))
    const faces = LEVELS.map(({ team }) => shoot([TEAMS[team][0]], THEMES[team], 96, 96, { y: 1.6, size: 0.62, yaw: -40 }, 0))
    const hero = shoot([HERO], THEMES.po, 96, 96, { y: 1.63, size: 0.62, yaw: -40 }, 0)
    this.fit()
    return { teams, faces, hero }
  }

  // Tira de cuadros con fondo transparente: se dibuja sobre negro y sobre blanco, y la diferencia da la opacidad.
  leaper(size = 300) {
    const { renderer } = this, scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(20, 1, 0.1, 60)
    const figure = new Figure(this.body(HERO), false), actor = new Actor(figure), width = size * LEAP.length
    const sheet = document.createElement('canvas'), ctx = sheet.getContext('2d', { willReadFrequently: true })!
    sheet.width = width
    sheet.height = size
    this.paint(THEMES.th)
    renderer.setPixelRatio(1)
    renderer.setSize(width, size, false)
    mood.uResolution.value.set(size, size)
    mood.uInk.value = size / 110
    mood.uDot.value = size / 60
    scene.add(figure.root)
    camera.position.set(0, 1.02, 2.5 / 2 / Math.tan((camera.fov * Math.PI) / 360))
    renderer.setScissorTest(true)
    const shoot = (background: number) => {
      renderer.setClearColor(background)
      LEAP.forEach(([clip, time], i) => {
        clip.sample(time, actor.target)
        set(actor.target, { turn: -24, mouth: 0.8, brows: 0.8 })
        actor.cut()
        actor.drive('salto', 0)
        renderer.setViewport(i * size, 0, size, size)
        renderer.setScissor(i * size, 0, size, size)
        renderer.render(scene, camera)
      })
      ctx.drawImage(this.canvas, 0, 0)
      return ctx.getImageData(0, 0, width, size)
    }
    const dark = shoot(0x000000), light = shoot(0xffffff)
    for (let i = 0; i < dark.data.length; i += 4) {
      const alpha = 255 - (light.data[i + 1] - dark.data[i + 1])
      for (let c = 0; c < 3; c++) dark.data[i + c] = alpha ? Math.min(255, (dark.data[i + c] * 255) / alpha) : 0
      dark.data[i + 3] = alpha
    }
    ctx.putImageData(dark, 0, 0)
    renderer.setScissorTest(false)
    figure.dispose()
    this.fit()
    return sheet.toDataURL()
  }

  load(index: number) {
    this.fx.clear()
    this.words.clear()
    this.set.clear()
    this.raise(index)
    const { team } = LEVELS[index]
    if (this.crew?.team === team) return
    this.crew?.dispose()
    this.crew = new Crew(team, TEAMS[team].map((look) => this.body(look)), this.scene)
    this.cast = [this.hero, ...this.crew.members]
    this.spots = this.cast.map(({ figure }) => figure.root.position)
    this.city.riders = this.spots.map(({ x, y, z }) => ({ x, y, z, stunt: null, time: 0 }))
    this.warm()
  }

  raise(index: number) {
    const level = LEVELS[index]
    if (this.city?.level === level) return
    this.city?.dispose()
    this.theme = THEMES[level.team]
    this.paint(this.theme)
    this.sky.paint(this.theme)
    this.city = new City(level, this.theme, 11 + index * 37)
    this.scene.add(this.city.group)
    this.rain.mesh.visible = this.theme.rain
    this.renderer.initTexture(this.city.atlas.texture)
  }

  // Dibuja todo una vez en un solo píxel: así nada se sube a la tarjeta gráfica a mitad de la carrera.
  private warm() {
    const { renderer, scene, rig } = this, before: [THREE.Object3D, boolean, boolean][] = []
    scene.traverse((o) => {
      before.push([o, o.visible, o.frustumCulled])
      o.visible = true
      o.frustumCulled = false
    })
    renderer.setViewport(0, 0, 1, 1)
    renderer.render(scene, rig.camera)
    for (const level of ['light', 'far'] as const) for (const { figure } of this.cast) {
      figure.detail = level
      renderer.render(figure.root, rig.camera)
    }
    for (const [o, visible, culled] of before) [o.visible, o.frustumCulled] = [visible, culled]
    this.fit()
  }

  paint(theme: Theme) {
    mood.uFog.value.set(theme.fog)
    mood.uDepth.value.set(theme.depth)
    mood.uLight.value.set(theme.light)
    mood.uShade.value.set(theme.shade)
    mood.uRim.value.set(theme.rim)
    mood.uInkColor.value.set(theme.ink)
  }

  setGraphics(value: Graphics) {
    this.graphics = value
    this.ceiling = value === 'saver' ? 1 : 2
    this.frugal = value === 'saver'
    this.pixelRatio = Math.min(devicePixelRatio, this.ceiling)
    this.fit()
  }

  fit() {
    const w = Math.max(1, innerWidth), h = Math.max(1, innerHeight)
    this.renderer.setPixelRatio(this.pixelRatio)
    this.renderer.setSize(w, h, false)
    const size = this.renderer.getDrawingBufferSize(mood.uResolution.value)
    // Tinta y trama se miden contra la pantalla para que se vean igual en celular y en computador.
    const short = Math.min(size.x, size.y)
    mood.uInk.value = THREE.MathUtils.clamp(short / 430, 1.3, 4.2)
    mood.uDot.value = THREE.MathUtils.clamp(short / 165, 4, 10)
    this.rig.resize(w / h)
    this.page.w = w
    this.page.h = h
  }

  // Baja un poco la resolución solo si el equipo no llega a 50 cuadros por segundo de forma sostenida.
  private measure(dt: number) {
    if (this.graphics !== 'auto' || dt > 0.2 || document.hidden) return
    this.probe.frames++
    this.probe.time += dt
    if (this.probe.time < 1.5) return
    const rate = this.probe.frames / this.probe.time
    this.probe = { frames: 0, time: 0 }
    this.slow = rate < 50 ? this.slow + 1 : 0
    if (this.slow < 2) return
    this.slow = 0
    if (!this.frugal) {
      this.frugal = true
      return
    }
    if (this.pixelRatio <= 1) return
    this.pixelRatio = Math.max(1, this.pixelRatio * 0.82)
    this.fit()
  }

  update(dt: number, sim: Sim | null) {
    mood.uTime.value += dt
    this.anim.update(dt)
    const { x } = this.hero.figure.root.position
    this.cast.forEach(({ runner }, i) => {
      const rider = this.city.riders[i], spot = this.spots[i]
      rider.stunt = runner.ride.stunt
      rider.time = runner.ride.time
      rider.x = spot.x
      rider.y = spot.y
      rider.z = spot.z
    })
    this.city.update(dt, sim ? sim.x : x, sim ? this.crew.last : -1e9)
    this.city.debris.update(dt, this.spots)
    for (const s of this.city.debris.splashes) this.onImpact('puddle', s.x, s.y, s.force)
    this.city.debris.splashes.length = 0
    for (const hit of this.city.impacts) this.onImpact(hit.kind, hit.x, hit.y, hit.size)
    this.city.impacts.length = 0
    if (this.theme.storm) {
      this.flashes -= dt
      if (this.flashes < 0) {
        this.flashes = 5 + Math.random() * 8
        this.storm = 1
        this.onThunder()
      }
    }
    this.storm = Math.max(0, this.storm - dt * (this.storm > 0.6 ? 3 : 1.5))
    const roof = this.city.level.roofs.find((r) => x < r.x1)
    this.rain.dry.value = damp(this.rain.dry.value, roof?.kind === 'interior' && x > roof.x0 ? 1 : 0, 6, dt)
    this.fx.update(dt)
  }

  onImpact: (kind: 'dust' | 'glass' | 'slab' | 'thud' | 'globo' | 'puddle', x: number, y: number, size: number) => void = () => {}
  onThunder: () => void = () => {}

  render(dt: number) {
    this.rig.apply(dt)
    this.words.update(dt, this.rig.camera)
    this.rain.update(this.rig.camera)
    this.sky.update(this.rig.camera, this.storm * 0.55)
    mood.uFogRange.value.set(30, 175)
    // Píxeles por metro: entre más pequeño se ve un personaje, menos triángulos lleva.
    const density = this.rig.density(mood.uResolution.value.y), detail = density >= (this.frugal ? 260 : 150) ? 'full' : density >= 84 ? 'light' : 'far'
    const { camera } = this.rig
    this.frustum.setFromProjectionMatrix(this.lens.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
    for (const { figure } of this.cast) {
      figure.detail = detail
      this.ball.center.copy(figure.root.position).y += 1
      figure.seen = this.frustum.intersectsSphere(this.ball)
    }
    this.renderer.info.reset()
    this.renderer.render(this.scene, this.rig.camera)
    this.frames++
    this.measure(dt)
  }

  project(x: number, y: number, z = 0) {
    const v = point.set(x, y, z).project(this.rig.camera)
    return { x: ((v.x + 1) / 2) * this.page.w, y: ((1 - v.y) / 2) * this.page.h, visible: v.z < 1 }
  }

  async compile() {
    await this.renderer.compileAsync(this.scene, this.rig.camera)
  }
}

export type { TeamId }
