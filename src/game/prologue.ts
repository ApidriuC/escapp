import { ease } from '../anim/animator'
import { trot } from '../render/world/popup'
import type { TeamId } from '../sim/level'
import { LEVELS } from '../sim/levels'
import type { Director } from './director'

const DESK = -7
const LINES: Record<TeamId, { when: string; excuse: string; chase: string }> = {
  th: { when: 'Viernes, 4:58 p. m.', excuse: '¡Uy, se me cayó el internet!', chase: '¡Que no se escape, falta la foto!' },
  po: { when: 'Miércoles, 9:47 p. m.', excuse: 'Claro, crea un ticket. ¡Chao!', chase: '¡Ya está creado! ¡Y es urgente!' },
  qa: { when: 'Domingo, 5:12 a. m.', excuse: '¡En mi máquina funciona!', chase: '¡Entonces nos llevamos tu máquina!' },
}
const STRETCH = { armR: 168, armL: 160, elbR: 16, elbL: 24, abdR: 26, abdL: 26, head: -14, chest: -6, mouth: 0.7 }

function closeUp(d: Director) {
  d.cut({ x: DESK + 0.42, y: 1.02, tall: 2.6, wide: 2.9, yaw: -0.62, pitch: 0.1 })
  d.pan({ x: DESK + 0.3, tall: 2.3, wide: 2.7 }, 0.5)
}

function middle(d: Director, room: number) {
  const { x0, x1 } = d.stage.city.level.roofs[0].rooms![room]
  return (x0 + x1) / 2
}

async function enter(d: Director, text: string, seconds: number) {
  const [, lead, second, third] = d.cast
  ;[lead, second, third].forEach((p, i) => p.at(DESK - 5.4 - i * 1.2, 0, [0.3, -0.8, 0.9][i]).run(7.4))
  await d.until(() => lead.x > DESK - 1.75)
  lead.act('talk')
  second.act('cheer')
  void d.until(() => third.x > DESK - 3.4).then(() => third.act('wave'))
  d.say(lead, text, seconds)
}

function scare(d: Director) {
  d.hero.extra = {}
  d.hero.act('startle', { blend: 0.1 })
  d.sound('hint')
  d.stage.fx.burst({ frame: 'line', x: DESK + 0.1, y: 1.5, z: 0.5, count: 9, size: 0.07, stretch: 5, speed: 5, fan: 2.6, life: 0.3, along: true, colors: [0xffffff] })
  d.stage.rig.kick(0.8)
}

async function party(d: Director) {
  const { stage, sets } = d, [hero, lead, second, third] = d.cast, x = middle(d, 1)
  const early = d.inset('antes', 0.62, 0.5, 0.42)
  d.say(hero, 'Dos minuticos más y soy libre…', 1.8)
  await d.wait(2)
  early.leave()

  d.add(sets.feast(stage.theme), x, 0, -0.3)
  lead.at(x - 1.75, 0, 0.1).act('scold', { rate: 0.8 })
  second.at(x + 1.75, 0, 0, 180).act('clap', { rate: 0.7 })
  third.at(x + 0.9, 0, -1.7, -60).act('idle')
  d.ui.caption('Mientras tanto, en Talento Humano…')
  d.cut({ x, y: 1.45, tall: 3.6, wide: 4.9, yaw: -0.14 })
  d.pan({ tall: 3.2, wide: 4.6, yaw: 0.06 }, 0.6)
  d.say(lead, 'Cierren las puertas: hoy hay integración', 1.6)
  await d.wait(1.55)
  second.act('cheer')
  d.say(second, '¡Hasta las once de la noche!', 1.2)
  await d.wait(1.2)
  third.act('cheer')
  lead.act('cheer', { rate: 0.9 })
  d.say(third, '¡Yo traje el karaoke!', 1.2, true)
  d.fiesta(x, 1.4, 26)
  await d.wait(1.2)

  d.ui.caption(null)
  d.cut({ x: DESK + 0.2, y: 1.3, tall: 3.1, wide: 3.5, yaw: -0.34, pitch: 0.06 })
  const five = d.inset('cinco', 0.6, 0.52, 0.4, -0.05)
  d.sound('bell')
  hero.extra = STRETCH
  d.say(hero, '¡Cinco en punto! ¡Chao!', 1)
  await d.wait(1.05)
  five.leave()
  const banner = d.add(sets.sorpresa(), DESK - 0.6, 5.4, -2.7)
  d.pan({ x: DESK - 0.8, y: 1.65, tall: 4.2, wide: 5, yaw: -0.12 }, 5)
  d.sound('throw')
  void stage.anim.run(0.32, (t) => (banner.position.y = 5.4 - 2.75 * t), ease.in).then(() => {
    d.sound('slab')
    stage.rig.jolt(0.35)
    d.fiesta(DESK - 0.6, 2.2, 60)
  })
  await enter(d, '¡Sorpresaaa! ¡Nadie se va sin su pizza!', 1.9)
  await d.wait(0.25)
  scare(d)
  await d.wait(1.45)
}

async function change(d: Director) {
  const { stage, sets } = d, [hero, lead, second, third] = d.cast, x = middle(d, 1) - 5.4
  const done = d.inset('final', 0.62, 0.5, 0.42)
  d.say(hero, 'Listo. Quedó perfecto. No se toca más', 1.9)
  await d.wait(1.1)
  hero.extra = STRETCH
  await d.wait(1)
  done.leave()

  d.add(sets.board(), x, 0.35, -1.9)
  lead.at(x - 1.9, 0, 0.3).act('talk')
  second.at(x + 1.5, 0, 0.1, 180).act('phone')
  third.at(x + 2.5, 0, -0.6, 180).act('idle')
  d.ui.caption('En la sala de al lado…')
  d.cut({ x, y: 1.86, tall: 4.6, wide: 5.6, yaw: -0.1 })
  d.pan({ tall: 4.2, wide: 5.2, yaw: 0.05 }, 0.6)
  d.say(lead, '¿Y si el botón fuera… una experiencia?', 1.6)
  await d.wait(1.6)
  second.act('talk')
  d.say(second, '¡Con inteligencia artificial!', 1.2)
  await d.wait(1.2)
  third.act('cheer')
  d.say(third, '¡Y para mañana a las ocho!', 1.2, true)
  stage.fx.burst({ frame: 'note', x, y: 2.2, z: 0.4, count: 26, spread: 3, size: 0.28, speed: 5, fan: 3, gravity: 6, spin: 5, flutter: 1, life: 1.4, floor: 0.06, colors: [0xf0c23c, 0xe58f86, 0x8fc7cf, 0x94c79a] })
  d.sound('paper')
  await d.wait(1.2)

  d.ui.caption(null)
  hero.extra = {}
  d.cut({ x: DESK - 0.4, y: 1.35, tall: 3.5, wide: 4.4, yaw: -0.24, pitch: 0.05 })
  await enter(d, '¿Tienes un minutico? Es un cambio chiquito', 1.9)
  await d.wait(0.2)
  scare(d)
  await d.wait(0.75)
  lead.act('cheer', { rate: 0.7 })
  const list = sets.ribbon(8.4, 0.72)
  d.add(list.root, lead.x + 0.2, 2.2, -0.75)
  d.sound('paper')
  d.sound('swoosh')
  d.pan({ x: DESK + 1.2, y: 1.5, tall: 4.6, wide: 7.4, yaw: 0.02 }, 3)
  await stage.anim.run(1.1, list.open, ease.inOut)
  stage.words.say('fuf', DESK + 4.6, 3.1, 1.1)
  let falling = 0
  d.live.push((dt) => {
    if (hero.vx <= 0 || list.root.position.y <= 0.4) return
    falling += 9 * dt
    list.root.position.y = Math.max(0.4, list.root.position.y - falling * dt)
    list.root.rotation.z = (list.root.position.y - 2.2) * 0.03
  })
  await d.wait(1)
}

async function failure(d: Director) {
  const { stage, sets } = d, [hero, lead, second, third] = d.cast, x = middle(d, 1) - 1
  const green = d.inset('verde', 0.62, 0.5, 0.42)
  d.say(hero, '¡A producción! ¿Qué puede salir mal?', 1.9)
  await d.wait(1.1)
  hero.extra = STRETCH
  await d.wait(1)
  green.leave()

  d.add(sets.table(stage.theme), x, 0, 0)
  const bug = d.add(sets.error(0), x, 0.8, 0.1)
  bug.scale.setScalar(0.001)
  lead.at(x - 1.6, 0, 0.1).act('phone')
  second.at(x + 1.7, 0, 0, 180).act('idle')
  third.at(x + 2.6, 0, -0.8, 180).act('phone')
  d.ui.caption('Tres segundos después, en QA…')
  d.cut({ x, y: 1.4, tall: 3.4, wide: 4.8, yaw: -0.12 })
  d.pan({ tall: 3, wide: 4.4, yaw: 0.05 }, 0.6)
  d.say(lead, 'Le escribí un emoji en la cédula y…', 1.5)
  await d.wait(1.45)
  let clock = 0, loose = false
  d.live.push((dt) => {
    clock += dt
    if (loose) trot(bug, 0.8, clock, true)
  })
  d.sound('hint')
  d.boom(x, 0.9, 0.4, 4)
  stage.words.say('plop', x + 0.9, 2.35, 0.6)
  void stage.anim.run(0.35, (t) => bug.scale.setScalar(t), ease.out).then(() => (loose = true))
  lead.act('stop', { from: 0.05 })
  await d.wait(0.5)
  second.act('cheer')
  d.say(second, '¡Reproducido!', 1, true)
  await d.wait(1)
  third.act('scold')
  d.say(third, 'Van 1.024. Busquemos al autor', 1.4)
  await d.wait(1.4)

  d.ui.caption(null)
  hero.extra = {}
  d.cut({ x: DESK + 0.5, y: 1.3, tall: 3.5, wide: 4.6, yaw: -0.16, pitch: 0.05 })
  const alarm = d.inset('alarma', 0.62, 0.52, 0.4, -0.06)
  d.sound('knock')
  const mob = [1, 2].map((i) => d.add(sets.error(i), DESK + 5.5 + i * 1.3, 0, 0.9))
  let march = 0
  d.live.push((dt) => {
    march += dt
    mob.forEach((it, i) => {
      if (!it.visible) return
      it.position.x = Math.max(DESK + 2.7 + i * 1.25, it.position.x - 2.6 * dt)
      trot(it, 0, march + i, true)
      if (hero.x < it.position.x - 0.4) return
      it.visible = false
      d.sound('cerrar')
      stage.fx.burst({ frame: 'pixel', x: it.position.x, y: 0.6, z: 1, count: 24, spread: 0.7, size: 0.2, speed: 7, fan: 5, gravity: 15, spin: 5, life: 0.85, drift: 3, floor: 0.08, colors: [0xece4d4, 0xb9422f, 0x35597a, 0xffffff] })
      if (!i) stage.words.say('cerrado', it.position.x + 0.4, 2, 1.2)
    })
  })
  await d.wait(0.5)
  scare(d)
  await enter(d, 'Encontramos un bug en lo que subiste. Bueno, 1.024', 2)
  await d.wait(1.5)
  alarm.leave()
  await d.wait(0.3)
}

export async function prologue(d: Director, index: number, team: TeamId) {
  const { stage, ui, sets, cast } = d, { theme } = stage, text = LINES[team], [hero, ...crew] = cast
  stage.city.rewind(-30)
  d.add(sets.desk(theme), DESK)
  const stool = d.add(sets.stool(theme), DESK)
  hero.at(DESK, 0, 0, 0).act('type')
  crew.forEach((p, i) => p.at(DESK - 30 - i, 0))
  ui.caption(text.when)
  closeUp(d)
  d.sound('typing')
  await { th: party, po: change, qa: failure }[team](d)

  ui.card(`Nivel ${index + 1}`, LEVELS[index].name)
  d.say(hero, text.excuse, 1.5)
  hero.extra = {}
  hero.y = 0
  hero.lane = 1.05
  hero.run(7.5)
  d.sound('jump')
  void stage.anim.run(0.5, (t) => {
    stool.rotation.z = t * 1.5
    stool.position.x = DESK - t * 0.5
  }, ease.out)
  d.live.push(() => (d.shot.x = Math.max(d.shot.x, hero.x + 0.4)))
  d.pan({ y: 1.6, tall: 5.4, wide: 6.4, yaw: 0.08 }, 3.2)
  await d.wait(0.5)
  crew.forEach((p, i) => {
    p.lane = [1.05, -1.2, 1.5][i]
    p.run(7.2)
  })
  d.say(crew[0], text.chase, 1.4, true)
  await d.wait(1.5)
}
