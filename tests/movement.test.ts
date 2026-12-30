import { describe, expect, test } from 'vitest'
import { Course } from '../src/sim/level'
import { Sim, type Action, type SimEvent } from '../src/sim/sim'

const course = () => new Course({ id: 'prueba', name: 'Prueba', team: 'th', cruise: 8.3, pressure: 0, penalty: 1, startLead: 1.5 })

function act(sim: Sim, x: number, action: Action | null, seconds = 1.2) {
  while (sim.x < x && !sim.over) sim.step()
  sim.drain()
  if (action) sim.press(action)
  sim.advance(seconds)
  return sim.drain()
}
const types = (events: SimEvent[]) => events.map((e) => e.type)

describe('carrera y salto', () => {
  test('corre a la velocidad del nivel sin tocar nada', () => {
    const sim = new Sim(course().roof(200).finish(190))
    sim.advance(5)
    expect(sim.mode).toBe('run')
    expect(sim.x).toBeCloseTo(8.3 * 5, 0)
  })

  test('un salto cae limpio y deja seguir corriendo', () => {
    const sim = new Sim(course().roof(200).finish(190)), events = act(sim, 10, 'up')
    expect(types(events)).toEqual(['jump', 'land'])
    expect(sim.mode).toBe('run')
  })

  test('el salto apretado un poco antes de aterrizar no se pierde', () => {
    const sim = new Sim(course().roof(200).finish(190))
    act(sim, 10, 'up', 0.6)
    expect(sim.mode).toBe('air')
    sim.press('up')
    sim.advance(0.2)
    expect(types(sim.drain())).toEqual(['land', 'jump'])
  })

  test('se puede saltar un instante después de salirse del borde', () => {
    const level = course().roof(40).gap(4).roof(60).finish(50), sim = new Sim(level), edge = level.roofs[0].x1
    while (sim.mode === 'run') sim.step()
    expect(sim.x).toBeGreaterThan(edge - 0.1)
    sim.advance(0.05)
    sim.press('up')
    sim.advance(1)
    expect(types(sim.drain())).toContain('jump')
    expect(sim.mode).toBe('run')
  })

  test('sin saltar el vacío, cae', () => {
    const sim = new Sim(course().roof(40).gap(6, -0.2).roof(60).finish(50))
    sim.advance(6)
    expect(sim.mode).toBe('fall')
  })
})

describe('obstáculos', () => {
  const box = () => course().roof(120).block(50, 0.95, 1.2, 'caja').finish(110)
  const pipe = () => course().roof(120).beam(50, 2.2, 'ducto').finish(110)

  test('la caja se pasa con la mano si se salta cerca', () => {
    const events = act(new Sim(box()), 24.5, 'up')
    expect(types(events)).toContain('vault')
    expect(types(events)).not.toContain('trip')
  })

  test('la caja lo tumba si no hace nada, y pierde ventaja', () => {
    const sim = new Sim(box()), events = act(sim, 24, null)
    expect(types(events)).toContain('trip')
    expect(sim.lead).toBeCloseTo(0.8, 1)
    expect(sim.fails).toBe(1)
  })

  test('la viga se pasa deslizándose y golpea si va de pie', () => {
    expect(types(act(new Sim(pipe()), 24.6, 'down'))).toEqual(['slide'])
    expect(types(act(new Sim(pipe()), 24, null))).toContain('knock')
  })

  test('no se levanta mientras siga debajo de la viga', () => {
    const sim = new Sim(course().roof(120).beam(50, 9, 'ducto').finish(110))
    act(sim, 25, 'down', 0.9)
    expect(sim.mode).toBe('slide')
    sim.advance(0.8)
    expect(sim.mode).toBe('run')
    expect(sim.fails).toBe(0)
  })

  test('el muro alto se trepa saltando y lo estrella si no salta', () => {
    const wall = () => course().roof(60).step(2.8).roof(60).finish(50)
    const good = new Sim(wall()), bad = new Sim(wall())
    expect(types(act(good, 34, 'up'))).toContain('climb')
    expect(good.y).toBeCloseTo(2.8, 3)
    expect(types(act(bad, 34, null, 2))).toContain('slam')
    expect(bad.lead).toBeLessThan(good.lead)
  })

  test('las ventanas de error se cierran barriéndolas o cayéndoles encima', () => {
    const level = () => course().roof(120).bug(60, 1).finish(110)
    const slide = new Sim(level())
    while (slide.bugAt(0) - slide.x > 1.6) slide.step()
    slide.press('down')
    slide.advance(0.5)
    expect(slide.squashed.has(0)).toBe(true)
    const careless = new Sim(level())
    careless.advance(5)
    expect(careless.fails).toBe(1)
  })
})

describe('caídas', () => {
  const drop = () => course().roof(40).gap(4, -4).roof(80).finish(70)

  test('rodar salva una caída alta; caer parado duele', () => {
    const level = drop(), edge = level.roofs[0].x1, soft = new Sim(level), stiff = new Sim(level)
    act(soft, edge - 0.6, 'up', 0.75)
    soft.press('down')
    soft.advance(0.3)
    expect(types(soft.drain())).toContain('roll')
    expect(soft.fails).toBe(0)
    act(stiff, edge - 0.6, 'up', 1.1)
    expect(stiff.fails).toBe(1)
  })

  test('el toldo rebota', () => {
    const level = course().roof(40).gap(3.3, -2.2).roof(6, 'awning').gap(2.4, 1.4).roof(60).finish(50)
    const sim = new Sim(level), events = act(sim, level.roofs[0].x1 - 0.6, 'up', 2.4)
    expect(types(events)).toContain('bounce')
    expect(sim.x).toBeGreaterThan(level.roofs[2].x0)
    expect(sim.fails).toBe(0)
  })
})

describe('trucos', () => {
  const high = () => course().roof(40).gap(4.4, -0.9).roof(200).finish(190)

  test('un truco completo suma estilo y ventaja', () => {
    const level = high(), sim = new Sim(level)
    act(sim, level.roofs[0].x1 - 0.6, 'up', 0.1)
    sim.press('right')
    sim.advance(1)
    const done = sim.drain().find((e) => e.type === 'trickDone')
    expect(done).toMatchObject({ id: 'front', freshness: 1 })
    expect(sim.style).toBe(100)
    expect(sim.lead).toBeGreaterThan(1.5)
  })

  test('repetir el mismo truco vale cada vez menos', () => {
    const sim = new Sim(course().roof(400).finish(390)), worth: number[] = []
    for (let i = 0; i < 4; i++) {
      sim.press('up')
      sim.advance(0.06)
      sim.press('right')
      sim.advance(1.2)
      for (const e of sim.drain()) if (e.type === 'trickDone') worth.push(e.freshness)
    }
    expect(worth).toEqual([1, 0.55, 0.25, 0.1])
  })

  test('no arranca un truco que ya no alcanza a terminar', () => {
    const sim = new Sim(course().roof(200).finish(190))
    act(sim, 10, 'up', 0.55)
    sim.press('right')
    sim.advance(0.4)
    expect(types(sim.drain())).not.toContain('trick')
    expect(sim.fails).toBe(0)
  })
})

describe('persecución', () => {
  test('sin ventaja lo atrapan, pero solo corriendo', () => {
    const sim = new Sim(course().roof(200).finish(190))
    act(sim, 10, 'up', 0.2)
    sim.lead = 0.0001
    sim.level.pressure = 0.1
    sim.advance(0.1)
    expect(sim.mode).toBe('air')
    sim.advance(1)
    expect(sim.mode).toBe('caught')
  })

  test('desde el punto de guardado los perseguidores llegan por el mismo camino', () => {
    const level = course().roof(200).commit(60).finish(190), first = new Sim(level)
    first.advance(6)
    const again = new Sim(level, 0, first.track.slice(-200))
    expect(again.x).toBe(level.commits[0])
    expect(again.track.at(-1)!.t).toBeCloseTo(0, 5)
    expect(again.lead).toBe(1.5)
  })
})
