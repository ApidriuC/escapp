import { describe, expect, test } from 'vitest'
import { DEFAULTS, starsFor, Store } from '../src/game/store'

function memory(start: Record<string, string> = {}): Storage {
  const data = new Map(Object.entries(start))
  return {
    getItem: (k) => data.get(k) ?? null, setItem: (k, v) => void data.set(k, String(v)), removeItem: (k) => void data.delete(k),
    clear: () => data.clear(), key: (i) => [...data.keys()][i] ?? null, get length() { return data.size },
  }
}

describe('progreso y ajustes', () => {
  test('empieza con el primer nivel y los ajustes de fábrica', () => {
    const store = new Store(memory())
    expect(store.progress.unlocked).toBe(0)
    expect(store.settings).toEqual(DEFAULTS)
  })

  test('recuerda volumen, lecciones y niveles al volver', () => {
    const storage = memory(), store = new Store(storage)
    store.set('music', 0.25)
    store.learn('combo')
    store.record('integracion', 0, { stars: 2, style: 300, time: 90, coffee: 7 }, 3)
    const back = new Store(storage)
    expect(back.settings.music).toBe(0.25)
    expect(back.progress).toMatchObject({ unlocked: 1, learned: ['combo'], best: { integracion: { stars: 2 } } })
  })

  test('guarda lo mejor de cada intento', () => {
    const store = new Store(memory())
    store.record('x', 0, { stars: 3, style: 200, time: 90, coffee: 5 }, 3)
    expect(store.record('x', 0, { stars: 1, style: 400, time: 120, coffee: 8 }, 3)).toBe(true)
    expect(store.progress.best.x).toEqual({ stars: 3, style: 400, time: 90, coffee: 8 })
  })

  test('repetir las lecciones no borra niveles ni estrellas', () => {
    const storage = memory(), store = new Store(storage)
    store.learn('jump')
    store.record('x', 0, { stars: 3, style: 200, time: 90, coffee: 5 }, 3)
    store.forgetLessons()
    expect(new Store(storage).progress).toMatchObject({ unlocked: 1, learned: [], best: { x: { stars: 3 } } })
  })

  test('el último nivel no desbloquea uno que no existe', () => {
    const store = new Store(memory())
    store.record('x', 2, { stars: 1, style: 0, time: 1, coffee: 0 }, 3)
    expect(store.progress.unlocked).toBe(2)
  })

  test('datos dañados o almacenamiento bloqueado no rompen el juego', () => {
    const odd = new Store(memory({ 'escapp:ajustes': '{"volume":7,"graphics":"4k"}', 'escapp:progreso': 'nada' }))
    expect(odd.settings.volume).toBe(DEFAULTS.volume)
    expect(odd.settings.graphics).toBe('auto')
    const blocked = { ...memory(), getItem: () => { throw new Error() }, setItem: () => { throw new Error() } } as Storage
    expect(() => new Store(blocked).set('muted', true)).not.toThrow()
  })
})

test('estrellas: una por llegar, otra por cafés y otra por ir limpio', () => {
  expect(starsFor(0, 8, 9)).toBe(1)
  expect(starsFor(6, 8, 9)).toBe(2)
  expect(starsFor(6, 8, 2)).toBe(3)
  expect(starsFor(5, 8, 2)).toBe(2)
})
