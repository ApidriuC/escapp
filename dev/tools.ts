import type { AudioEngine } from '../src/audio/engine'
import type { Game } from '../src/game/game'
import type { Store } from '../src/game/store'
import type { Stage } from '../src/render/stage'
import { Bot, type BotOptions } from '../src/sim/bot'
import type { Ui } from '../src/ui/ui'

interface Parts { game: Game; stage: Stage; ui: Ui; store: Store; audio: AudioEngine; canvas: HTMLCanvasElement; freeze: (on: boolean) => void }

export function tools(parts: Parts) {
  const { game, stage, ui, canvas, freeze } = parts
  const advance = (seconds: number, draw = true) => {
    for (let t = 0; t < seconds - 1e-6; t += 1 / 60) game.tick(1 / 60)
    if (draw) stage.render(1 / 60)
  }
  const pilot = (options: BotOptions = {}) => (game.bot = new Bot(game.sim, options))
  // Avanza a la fuerza hasta una posición con el piloto y deja el juego congelado ahí.
  const until = (x: number, options: BotOptions = {}) => {
    freeze(true)
    pilot(options)
    while (game.sim.x < x && !game.sim.over) advance(1 / 60, false)
    stage.render(1 / 60)
    return `${game.sim.mode} x=${game.sim.x.toFixed(1)} lead=${game.sim.lead.toFixed(2)}`
  }
  const film = (n = 12, gap = 0.1, cols = 4) => {
    const sheet = table(n, cols), log: string[] = []
    for (let i = 0; i < n; i++) {
      advance(gap)
      sheet(i)
      log.push(`${game.sim.mode}${game.sim.trick ? '/' + game.sim.trick.id : ''}`)
    }
    return `${log.join(' ')} · x=${game.sim.x.toFixed(1)} lead=${game.sim.lead.toFixed(2)}`
  }
  const table = (n: number, cols: number) => {
    freeze(true)
    let sheet = document.querySelector<HTMLCanvasElement>('#sheet')
    if (!sheet) {
      sheet = document.createElement('canvas')
      sheet.id = 'sheet'
      sheet.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:99;background:#000;object-fit:contain'
      document.body.append(sheet)
    }
    const rows = Math.ceil(n / cols), w = Math.floor(Math.min(canvas.width, 1920 / cols)), h = Math.floor((w * canvas.height) / canvas.width)
    sheet.width = w * cols
    sheet.height = h * rows
    const ctx = sheet.getContext('2d')!
    return (i: number) => ctx.drawImage(canvas, (i % cols) * w, Math.floor(i / cols) * h, w - 3, h - 3)
  }
  // Las escenas esperan promesas: entre cuadro y cuadro hay que dejarlas avanzar.
  const flow = async (seconds: number) => {
    for (let t = 0; t < seconds - 1e-6; t += 1 / 60) {
      game.tick(1 / 60)
      for (let k = 0; k < 6; k++) await null
    }
    stage.render(1 / 60)
  }
  const reel = async (n = 12, gap = 0.4, cols = 4) => {
    const sheet = table(n, cols)
    for (let i = 0; i < n; i++) {
      await flow(gap)
      sheet(i)
    }
    return `${game.state} ${document.querySelector('#bubbles')!.textContent}`
  }
  const scene = (kind: string, index: number, x = 60) => {
    const g = game as unknown as Record<string, any>
    freeze(true)
    g.index = index
    stage.load(index)
    g.base = { coffee: 0, stunts: 0, style: 0, fails: 0, time: 0 }
    g.run(-1)
    if (kind !== 'intro') until(kind === 'win' ? stage.city.level.end - 0.3 : x)
    g.story(kind, () => (kind === 'intro' ? g.run(-1) : kind === 'win' ? g.won() : g.lost(kind)))
  }
  const post = async (name: string) => {
    const sheet = document.querySelector<HTMLCanvasElement>('#sheet') ?? canvas
    const blob = await new Promise<Blob | null>((done) => sheet.toBlob(done, 'image/jpeg', 0.86))
    await fetch(`http://127.0.0.1:5199/?name=${name}.jpg`, { method: 'POST', body: blob })
    return name
  }
  // Juega como una persona: decide con el piloto, pero todo entra por eventos de teclado o de dedo.
  const press = (kind: 'keys' | 'touch', action: string) => {
    if (kind === 'keys') return void dispatchEvent(new KeyboardEvent('keydown', { code: `Arrow${action[0].toUpperCase()}${action.slice(1)}`, bubbles: true }))
    const [dx, dy] = { up: [0, -44], down: [0, 44], left: [-44, 0], right: [44, 0] }[action] as [number, number]
    const send = (type: string, k: number) => canvas.dispatchEvent(new PointerEvent(type, { pointerId: 9, pointerType: 'touch', clientX: innerWidth / 2 + dx * k, clientY: innerHeight * 0.7 + dy * k, bubbles: true }))
    for (const [type, k] of [['pointerdown', 0], ['pointermove', 0.4], ['pointermove', 1], ['pointerup', 1]] as const) send(type, k)
  }
  const pause = () => new Promise((done) => setTimeout(done, 0))
  const session = async (kind: 'keys' | 'touch', index: number, options: BotOptions & { stop?: (g: any) => boolean; skip?: boolean } = { combos: true }) => {
    const g = game as unknown as Record<string, any>, lessons: string[] = []
    freeze(true)
    void g.open(index)
    let brain: any = null, sim: unknown = null, wait = 0, ticks = 0, losses = 0
    for (; ticks < 60 * 260; ticks++) {
      if (g.busy) {
        await pause()
        continue
      }
      if (options.skip && g.state === 'scene' && ticks % 30 === 0) document.querySelector<HTMLElement>('#skip:not([hidden])')?.click()
      if (g.state === 'lost') {
        losses++
        document.querySelector<HTMLElement>('#lose [data-do="retry"]')!.click()
        await pause()
        continue
      }
      if (g.state === 'done' || options.stop?.(g)) break
      if (g.state === 'run' && --wait <= 0) {
        if (g.sim !== sim) {
          sim = g.sim
          brain = new Bot(g.sim, options)
        }
        if (g.lesson) {
          wait = 24
          const need = g.lesson === 'combo' ? g.sim.offer.keys[g.sim.combo] : ({ slide: 'down', roll: 'down', bug: 'down', trick: 'right' } as Record<string, string>)[g.lesson] ?? 'up'
          lessons.push(`${g.lesson}:${need}`)
          press(kind, need)
        } else {
          const action = brain.decide()
          if (action) press(kind, action)
        }
      }
      game.tick(1 / 60)
      for (let k = 0; k < 6; k++) await null
      if (ticks % 240 === 0) await pause()
    }
    stage.render(1 / 60)
    return { state: g.state, seconds: Math.round(ticks / 60), losses, x: Math.round(g.sim.x), fails: g.totals().fails, coffee: g.totals().coffee, stunts: g.totals().stunts, screen: ui.screen, lessons: lessons.join(' ') }
  }
  // Recorre un nivel midiendo cada cuadro; `sync` espera también a que la tarjeta gráfica termine.
  const bench = async (index: number, { sync = false, seconds = 40 } = {}) => {
    const g = game as unknown as Record<string, any>, gl = stage.renderer.getContext(), pixel = new Uint8Array(4), heap = () => (performance as any).memory?.usedJSHeapSize ?? 0
    freeze(true)
    const t0 = performance.now()
    g.index = index
    stage.load(index)
    const load = performance.now() - t0
    g.base = { coffee: 0, stunts: 0, style: 0, fails: 0, time: 0 }
    g.saved = null
    g.run(-1)
    pilot({ combos: true })
    const logic: number[] = [], draw: number[] = [], total: number[] = [], where: number[] = []
    let calls = 0, triangles = 0, garbage = 0, before = heap()
    for (let i = 0; i < seconds * 60 && !game.sim.over; i++) {
      const a = performance.now()
      game.tick(1 / 60)
      const b = performance.now()
      stage.render(1 / 60)
      const c = performance.now()
      if (sync) gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel)
      const d = performance.now()
      logic.push(b - a)
      draw.push(c - b)
      total.push(d - a)
      where.push(Math.round(game.sim.x))
      calls = Math.max(calls, stage.renderer.info.render.calls)
      triangles = Math.max(triangles, stage.renderer.info.render.triangles)
      const now = heap()
      garbage += Math.max(0, now - before)
      before = now
      if (i % 60 === 0) await pause()
    }
    const sum = (list: number[]) => {
      const s = [...list].sort((p, q) => p - q), at = (k: number) => +s[Math.min(s.length - 1, Math.floor(s.length * k))].toFixed(2)
      return { avg: +(list.reduce((p, q) => p + q, 0) / list.length).toFixed(2), p95: at(0.95), p99: at(0.99), max: at(1) }
    }
    const worst = total.map((ms, i) => [+ms.toFixed(1), i, where[i]]).sort((p, q) => q[0] - p[0]).slice(0, 5)
    const { memory, programs } = stage.renderer.info
    return { load: Math.round(load), frames: total.length, logic: sum(logic), draw: sum(draw), total: sum(total), worst, calls, triangles, kbPerFrame: +(garbage / 1024 / total.length).toFixed(1), geometries: memory.geometries, textures: memory.textures, programs: programs?.length }
  }
  const clear = () => document.querySelector('#sheet')?.remove()
  return { ...parts, advance, pilot, until, film, flow, reel, scene, post, clear, press, session, bench }
}
