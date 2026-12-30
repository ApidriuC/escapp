import * as THREE from 'three'
import { CLIPS } from '../src/anim/clips'
import { Runner } from '../src/anim/runner'
import { HERO, TEAMS } from '../src/game/looks'
import { sculpt } from '../src/render/character/body'
import { Actor, dress, Figure } from '../src/render/character/figure'
import { mood } from '../src/render/ink'
import { Bot } from '../src/sim/bot'
import { LEVELS } from '../src/sim/levels'
import { Sim, STEP } from '../src/sim/sim'

const canvas = document.querySelector('canvas')!
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true, stencil: true })
const W = 1400, H = 900
renderer.setSize(W, H)
renderer.setClearColor(0x8d6bd8)
renderer.setScissorTest(true)
mood.uFogRange.value.set(900, 1000)
mood.uGround.value.set(-900, -1000)
mood.uInk.value = 1.6
mood.uDot.value = 3.5

const scene = new THREE.Scene()
const floor = new THREE.Mesh(new THREE.BoxGeometry(400, 0.02, 3), new THREE.MeshBasicMaterial({ color: 0x5b3f9e }))
floor.position.y = -0.011
scene.add(floor)
const camera = new THREE.PerspectiveCamera(20, 1, 0.1, 200)
const looks = [HERO, ...TEAMS.th, ...TEAMS.po, ...TEAMS.qa]
const cache = new Map<number, Figure>()
const figureOf = (i: number) => {
  if (!cache.has(i)) {
    const t = performance.now()
    cache.set(i, new Figure(dress(sculpt(looks[i]))))
    console.log('esculpir', i, Math.round(performance.now() - t), 'ms', cache.get(i)!.mesh.geometry.getAttribute('position').count, 'vértices')
  }
  return cache.get(i)!
}

function cell(i: number, cols: number, rows: number, target: THREE.Vector3, size: number, yaw = 0.12) {
  const w = W / cols, h = H / rows
  renderer.setViewport((i % cols) * w, H - (Math.floor(i / cols) + 1) * h, w, h)
  renderer.setScissor((i % cols) * w, H - (Math.floor(i / cols) + 1) * h, w, h)
  mood.uResolution.value.set(w, h)
  camera.aspect = w / h
  const d = size / 2 / Math.tan((camera.fov * Math.PI) / 360)
  camera.position.set(target.x + Math.sin(yaw) * d, target.y + d * 0.09, target.z + Math.cos(yaw) * d)
  camera.lookAt(target)
  camera.updateProjectionMatrix()
  renderer.render(scene, camera)
}

const api = {
  clip(name: keyof typeof CLIPS, n = 10, cols = 5, who = 0, size = 2.6, yaw = 0.12) {
    scene.children.filter((c) => c !== floor).forEach((c) => scene.remove(c))
    const figure = figureOf(who), actor = new Actor(figure)
    scene.add(figure.root)
    figure.root.position.set(0, 0, 0)
    const clip = CLIPS[name]
    for (let i = 0; i < n; i++) {
      clip.sample(clip.loop ? i / n : (i / (n - 1)) * clip.end, actor.target)
      actor.cut()
      actor.drive('x', 0)
      cell(i, cols, Math.ceil(n / cols), new THREE.Vector3(0, 1, 0), size, yaw)
    }
  },
  cast(yaw = 0.5, size = 2.3, pose: keyof typeof CLIPS = 'run', t = 0.3) {
    scene.children.filter((c) => c !== floor).forEach((c) => scene.remove(c))
    looks.forEach((_, i) => {
      const figure = figureOf(i), actor = new Actor(figure)
      scene.add(figure.root)
      CLIPS[pose].sample(t, actor.target)
      actor.drive('x', 0)
      cell(i, 5, 2, new THREE.Vector3(0, 0.95, 0), size, yaw)
      scene.remove(figure.root)
    })
  },
  moments(level: number, options = {}) {
    const sim = new Sim(LEVELS[level]), bot = new Bot(sim, options), list: string[] = []
    let mode = ''
    while (!sim.over) {
      bot.act()
      sim.step()
      const now = sim.mode + (sim.trick && !sim.trick.done ? '/' + sim.trick.id : '')
      if (now !== mode && now !== 'run') list.push(`${now}@${sim.clock.toFixed(2)}`)
      mode = now
    }
    return list.join(' ')
  },
  play(level: number, from: number, gap = 0.05, n = 24, cols = 8, size = 3.4, options = {}, who = 0, blind = 0) {
    scene.children.filter((c) => c !== floor).forEach((c) => scene.remove(c))
    const figure = figureOf(who), actor = new Actor(figure), runner = new Runner(actor)
    scene.add(figure.root)
    const sim = new Sim(LEVELS[level]), bot = new Bot(sim, options)
    const props: THREE.Object3D[] = []
    const add = (x0: number, x1: number, y0: number, y1: number, color: number) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, 1.6), new THREE.MeshBasicMaterial({ color }))
      mesh.position.set((x0 + x1) / 2, (y0 + y1) / 2, 0)
      scene.add(mesh)
      props.push(mesh)
    }
    floor.visible = false
    for (const r of sim.level.roofs) add(r.x0, r.x1, r.y - 6, r.y - 0.012, 0x5b3f9e)
    for (const b of sim.level.blocks) add(b.x0, b.x1, b.y0, b.y1, 0x35246b)
    for (const b of sim.level.beams) add(b.x0, b.x1, b.y0, b.y1, 0x35246b)
    let shot = 0
    const modes: string[] = []
    for (let t = 0; shot < n && !sim.over; t += STEP * 2) {
      for (let k = 0; k < 2; k++) {
        if (!blind || sim.clock < blind) bot.act()
        sim.step()
      }
      runner.update({ ...pick(sim), trick: sim.trick && !sim.trick.done ? sim.trick : null }, STEP * 2)
      figure.shade.uniforms.uFloor.value = sim.support(sim.x, sim.y + 0.1)?.y ?? -99
      if (sim.clock >= from + shot * gap) {
        modes.push(`${sim.mode}${sim.trick ? '/' + sim.trick.id : ''}`)
        cell(shot, cols, Math.ceil(n / cols), new THREE.Vector3(sim.x + 0.2, sim.y + 1, 0), size)
        shot++
      }
    }
    props.forEach((p) => scene.remove(p))
    floor.visible = true
    return modes.join(' ')
  },
}
const pick = (s: Sim) => ({ mode: s.mode, time: s.time, span: s.span, height: s.height, tilt: s.tilt, x: s.x, y: s.y, vx: s.vx, vy: s.vy })
Object.assign(window, { lab: api })
api.cast()
document.title = 'listo'
