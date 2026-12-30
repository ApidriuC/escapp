import { describe, expect, test } from 'vitest'
import { Course } from '../src/sim/level'
import { LEVELS } from '../src/sim/levels'
import { Sim, type Action } from '../src/sim/sim'
import { locate, type StuntId } from '../src/sim/stunts'

const zone = (id: StuntId = 'asta', ...keys: Action[]) =>
  new Course({ id: 'prueba', name: 'Prueba', team: 'th', cruise: 8.3, pressure: 0, penalty: 1, startLead: 1.5 }).roof(70).stunt(id, ...(keys.length ? keys : (['left', 'right', 'up'] as Action[]))).gap(4).roof(90).finish(80)

function enter(level = zone()) {
  const sim = new Sim(level)
  while (!sim.offer) sim.step()
  sim.drain()
  return sim
}
const types = (sim: Sim) => sim.drain().map((e) => e.type)

describe('zonas de combo', () => {
  test('la combinación completa se vuelve un parkour que cruza solo', () => {
    const sim = enter()
    for (const key of ['left', 'right', 'up'] as const) {
      sim.press(key)
      sim.advance(0.15)
    }
    expect(sim.armed).toBe(true)
    expect(sim.mode).toBe('run')
    sim.advance(5)
    expect(types(sim)).toEqual(['match', 'match', 'armed', 'stunt', 'roll', 'stuntDone'])
    expect(sim.style).toBe(300)
    expect(sim.lead).toBeCloseTo(2.4, 1)
    expect(sim.fails).toBe(0)
  })

  test('una tecla equivocada reinicia la cuenta sin castigo', () => {
    const sim = enter()
    sim.press('left')
    sim.press('left')
    expect(sim.combo).toBe(1)
    sim.press('up')
    expect(sim.combo).toBe(0)
    sim.advance(0.1)
    expect(sim.mode).toBe('air')
    sim.advance(1)
    expect(sim.lead).toBe(1.5)
  })

  test('quien la ignora puede pasar con un salto normal', () => {
    const level = zone(), sim = enter(level)
    while (sim.x < level.roofs[0].x1 - 0.5) sim.step()
    sim.press('up')
    sim.advance(1.2)
    expect(sim.stunts).toBe(0)
    expect(sim.mode).toBe('run')
    expect(sim.x).toBeGreaterThan(level.roofs[1].x0)
  })

  test('a medias no lanza nada', () => {
    const level = zone(), sim = enter(level)
    sim.press('left')
    sim.press('right')
    while (sim.x < level.stunts[0].at + 0.2) sim.step()
    expect(types(sim)).toEqual(['match', 'match', 'miss'])
    expect(sim.offer).toBeNull()
  })

  test('durante el parkour no lo pueden atrapar', () => {
    const sim = enter()
    for (const key of ['left', 'right', 'up'] as const) sim.press(key)
    while (sim.mode !== 'stunt') sim.step()
    sim.lead = 0.0001
    sim.level.pressure = 0.05
    sim.advance(1)
    expect(sim.mode).toBe('stunt')
  })
})

describe('recorrido de cada parkour', () => {
  const all = LEVELS.flatMap((level) => level.stunts.map((stunt) => ({ name: `${level.id}: ${stunt.id}`, level, stunt })))

  test.each(all)('$name va del borde al suelo sin saltos bruscos', ({ stunt }) => {
    let before = locate(stunt, 0)
    expect(Math.hypot(before.x - stunt.at, before.y - stunt.y)).toBeLessThan(0.02)
    for (let t = 1 / 120; t <= stunt.span; t += 1 / 120) {
      const now = locate(stunt, t)
      expect(Math.hypot(now.x - before.x, now.y - before.y) * 120).toBeLessThan(24)
      before = now
    }
    expect(before.x).toBeCloseTo(stunt.x1, 0)
    expect(before.y).toBeCloseTo(stunt.y1, 0)
  })

  test.each(all)('$name tiene la pista libre y cae en un sitio despejado', ({ level, stunt }) => {
    const solids = [...level.blocks, ...level.beams]
    expect(solids.filter((s) => s.x1 > stunt.from && s.x0 < stunt.at)).toEqual([])
    const roof = level.roofs.find((r) => stunt.x1 >= r.x0 && stunt.x1 < r.x1)!
    expect(stunt.x1 - roof.x0).toBeGreaterThan(1)
    expect(roof.x1 - stunt.x1).toBeGreaterThan(8)
    expect(solids.filter((s) => s.x1 > stunt.x1 - 0.8 && s.x0 < stunt.x1 + 7)).toEqual([])
  })

  test('la primera flecha nunca es saltar ni deslizarse', () => {
    for (const { stunt } of all) expect(['left', 'right']).toContain(stunt.keys[0])
  })
})
