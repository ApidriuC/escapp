import { describe, expect, test } from 'vitest'
import { LEVELS } from '../src/sim/levels'
import { play, random } from './helpers'

describe.each(LEVELS)('$name', (level) => {
  test.each([
    ['a lo seguro', {}],
    ['con trucos', { tricks: true }],
    ['con combos', { combos: true }],
    ['con todo', { tricks: true, combos: true }],
  ])('se termina %s', (_name, options) => {
    const { sim, log } = play(level, options)
    expect(sim.mode).toBe('finish')
    expect(log.filter((e) => ['trip', 'knock', 'slam', 'hard', 'flop'].includes(e.type))).toEqual([])
    expect(sim.stunts).toBe('combos' in options ? level.stunts.length : 0)
  })

  test('se termina aunque la mano se adelante o se atrase 90 milésimas', () => {
    for (let seed = 0; seed < 40; seed++) {
      const next = random(seed)
      expect(play(level, { combos: seed % 2 > 0, slip: () => (next() - 0.5) * 0.18 }).sim.mode).toBe('finish')
    }
  })

  test('se termina desde cualquier punto de guardado', () => {
    level.commits.forEach((_x, i) => expect(play(level, {}, i).sim.mode).toBe('finish'))
  })

  test('hay cafés suficientes para la segunda estrella sin hacer combos', () => {
    expect(play(level).sim.coffeeCount).toBeGreaterThanOrEqual(Math.ceil(level.coffees.length * 0.75) - 1)
    expect(play(level, { combos: true }).sim.coffeeCount).toBeGreaterThanOrEqual(Math.ceil(level.coffees.length * 0.75))
  })

  test('lo que cambia o le tiran queda quieto antes de que llegue', () => {
    const top = level.cruise * 1.05
    for (const roof of level.roofs) if (roof.change) expect((roof.x0 - roof.change.at) / top).toBeGreaterThan(1.1)
    for (const s of [...level.blocks, ...level.beams]) if (s.thrown) expect((s.x0 - s.thrown.at) / top).toBeGreaterThan(1)
  })

  test('los puntos de guardado quedan en suelo despejado', () => {
    for (const x of level.commits) {
      expect(level.roofs.some((r) => x > r.x0 && x < r.x1 - 6)).toBe(true)
      expect([...level.blocks, ...level.beams].filter((s) => s.x1 > x - 0.5 && s.x0 < x + 4)).toEqual([])
    }
  })
})

test('cada nivel exige más que el anterior', () => {
  for (const key of ['cruise', 'pressure', 'penalty'] as const) {
    const values = LEVELS.map((level) => level[key])
    expect(values).toEqual([...values].sort((a, b) => a - b))
  }
  const learned = LEVELS.map((level) => new Set(level.hints.map((h) => h.lesson)))
  expect([...learned[1]].some((lesson) => !learned[0].has(lesson))).toBe(true)
  expect([...learned[2]].some((lesson) => !learned[0].has(lesson) && !learned[1].has(lesson))).toBe(true)
})
