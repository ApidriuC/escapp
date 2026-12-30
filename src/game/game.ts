import { damp } from '../anim/animator'
import type { AudioEngine } from '../audio/engine'
import type { Stage } from '../render/stage'
import { Bot } from '../sim/bot'
import type { Lesson, TeamId } from '../sim/level'
import { LEVELS } from '../sim/levels'
import { locate } from '../sim/stunts'
import { Sim, STEP, type Action, type Sample, type SimEvent } from '../sim/sim'
import type { Command, Ui } from '../ui/ui'
import { AWE, Banter, isPizza } from './banter'
import { Feedback } from './feedback'
import { Input } from './input'
import { LESSONS } from './lessons'
import { Scenes } from './scenes'
import { starsFor, type Store } from './store'

type State = 'title' | 'scene' | 'run' | 'paused' | 'lost' | 'done'
interface Totals { coffee: number; stunts: number; style: number; fails: number; time: number }

const TEAMS: TeamId[] = ['th', 'po', 'qa']
const PIZZA: [string, string] = ['Te quedaste', 'Por la pizza. Siempre es por la pizza.']
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const zero = (): Totals => ({ coffee: 0, stunts: 0, style: 0, fails: 0, time: 0 })

export class Game {
  state: State = 'title'
  index = 0
  sim!: Sim
  bot: Bot | null = null
  private readonly input: Input
  private readonly feedback: Feedback
  private readonly scenes: Scenes
  private readonly banter = new Banter(() => TEAMS[this.index])
  private acc = 0
  private before = { x: 0, y: 0 }
  private rate = 1
  private hold = 0
  private shift = 3
  private busy = false
  private lesson: Lesson | null = null
  private hints = 0
  private lines = 0
  private base = zero()
  private saved: { commit: number; track: Sample[]; totals: Totals } | null = null
  private behind: 'title' | 'pause' = 'title'

  constructor(private readonly stage: Stage, private readonly store: Store, private readonly ui: Ui, private readonly audio: AudioEngine, surface: HTMLElement) {
    this.feedback = new Feedback(stage, audio, ui)
    this.feedback.onHold = (s) => (this.hold = s)
    this.scenes = new Scenes(stage, ui, audio)
    this.input = new Input(surface)
    this.input.onAction = (a) => this.act(a)
    this.input.onEscape = () => this.escape()
    this.input.onAny = () => this.state === 'scene' && this.scenes.skip()
    stage.onImpact = (kind, x, y, size) => this.feedback.impact(kind, x, y, size, stage.hero.figure.root.position.x)
    stage.onThunder = () => audio.play('thunder')
    ui.onCommand = (c) => void this.command(c)
    ui.onLevel = (i) => void this.open(i)
    ui.onSkip = () => this.scenes.skip()
    ui.onPause = () => this.pause()
    ui.onSound = (kind) => {
      audio.unlock()
      audio.play(`ui-${kind}`)
    }
    document.addEventListener('visibilitychange', () => document.hidden && this.pause())
  }

  title() {
    this.stage.load(this.index)
    this.attract()
    this.ui.playing(false)
    this.ui.show('title')
  }

  private attract() {
    this.base = zero()
    this.start(-1)
    this.bot = new Bot(this.sim, { tricks: true, combos: true })
    this.feedback.quiet = true
    this.state = 'title'
    this.input.active = false
    this.audio.scene(TEAMS[this.index], 'menu')
  }

  private start(from: number, history: Sample[] = []) {
    const { stage } = this
    this.scenes.end()
    this.sim = new Sim(LEVELS[this.index], from, history)
    this.bot = null
    this.acc = this.hold = 0
    this.rate = 1
    this.lesson = null
    this.before = { x: this.sim.x, y: this.sim.y }
    this.hints = this.sim.level.hints.findIndex((h) => h.x > this.sim.x)
    this.lines = this.sim.level.lines.findIndex((l) => l.x > this.sim.x)
    this.banter.reset(this.sim.clock)
    this.feedback.bitten = -99
    stage.fx.clear()
    stage.words.clear()
    stage.city.rewind(this.sim.x)
    stage.crew.reset(this.sim)
    stage.hero.runner.reset()
    stage.hero.figure.root.visible = true
    stage.hero.figure.root.rotation.set(0, 0, 0)
    stage.hero.figure.root.position.z = 0
    this.ui.teach(null)
    this.ui.combo(null)
    this.ui.hush(true)
    this.frame(1e3)
  }

  private run(from: number, history: Sample[] = []) {
    this.start(from, history)
    this.feedback.quiet = false
    this.state = 'run'
    this.input.active = true
    this.ui.show(null)
    this.ui.playing(true, this.index)
    this.audio.scene(TEAMS[this.index], 'run')
  }

  private async swap(work: () => void) {
    if (this.busy) return
    this.busy = true
    this.audio.play('swoosh')
    await this.ui.cover()
    this.ui.show(null)
    this.ui.hush(true)
    this.scenes.end()
    work()
    this.tick(0)
    this.stage.render(0)
    this.busy = false
    await this.ui.reveal()
  }

  open(index: number) {
    return this.swap(() => {
      this.index = index
      this.stage.load(index)
      this.base = zero()
      this.saved = null
      this.story('intro', () => this.run(-1))
    })
  }

  private story(kind: 'intro' | 'caught' | 'fell' | 'win', then: () => void) {
    this.state = 'scene'
    this.lesson = null
    this.ui.teach(null)
    this.ui.playing(false)
    this.feedback.silence()
    this.input.active = true
    this.audio.scene(TEAMS[this.index], kind === 'win' ? 'end' : 'story')
    void this.scenes.play(kind, this.sim, this.index).then(then)
  }

  private totals(): Totals {
    const { base, sim } = this
    return { coffee: base.coffee + sim.coffeeCount, stunts: base.stunts + sim.stunts, style: base.style + sim.style, fails: base.fails + sim.fails, time: base.time + sim.clock }
  }

  private retry() {
    return this.swap(() => {
      const now = this.totals()
      this.base = { ...(this.saved?.totals ?? zero()), fails: now.fails + 1, time: now.time }
      this.run(this.saved?.commit ?? -1, this.saved?.track)
    })
  }

  private async command(command: Command) {
    switch (command) {
      case 'play': return this.open(this.store.progress.unlocked)
      case 'levels':
        this.panels()
        return this.ui.show('levels')
      case 'controls': case 'options':
        this.behind = this.state === 'paused' ? 'pause' : 'title'
        if (command === 'controls') this.ui.controls(this.input.touch, this.store.progress.learned.length > 0)
        return this.ui.show(command)
      case 'relearn':
        this.store.forgetLessons()
        return this.ui.relearned()
      case 'back': return this.ui.show(this.ui.screen === 'levels' ? 'title' : this.behind)
      case 'resume': return this.resume()
      case 'commit': case 'retry': return this.retry()
      case 'restart':
        return this.swap(() => {
          this.base = zero()
          this.saved = null
          this.run(-1)
        })
      case 'next': return this.open(this.index + 1)
      case 'menu': return this.swap(() => this.title())
    }
  }

  panels: () => void = () => {}

  pause() {
    if (this.state !== 'run' || this.busy) return
    this.state = 'paused'
    this.input.active = false
    this.audio.hush(true)
    this.ui.playing(false)
    this.ui.show('pause')
  }

  private resume() {
    this.state = 'run'
    this.input.active = true
    this.audio.hush(false)
    this.ui.show(null)
    this.ui.playing(true, this.index)
  }

  private escape() {
    if (this.busy) return
    if (this.ui.screen === 'controls' || this.ui.screen === 'options' || this.ui.screen === 'levels') return void this.command('back')
    if (this.state === 'run') this.pause()
    else if (this.state === 'paused') this.resume()
    else if (this.state === 'scene') this.scenes.skip()
  }

  private act(action: Action) {
    if (this.state !== 'run') return
    if (this.lesson === 'combo') {
      this.sim.press(action)
      if (!this.sim.armed) return
      this.store.learn('combo')
      this.lesson = null
      this.rate = 0.7
      this.ui.teach(null)
      return
    }
    if (this.lesson) {
      if (!LESSONS[this.lesson].actions.includes(action)) return this.ui.refuse()
      this.store.learn(this.lesson)
      this.lesson = null
      this.rate = 0.7
      this.ui.teach(null)
    }
    this.sim.press(action)
  }

  tick(dt: number) {
    const { stage, ui } = this
    if (this.state === 'paused') return
    ui.update(dt)
    this.hold = Math.max(0, this.hold - dt)
    const goal = this.lesson ? 0 : this.hold > 0 ? 0.1 : this.state === 'run' ? this.tempo : 1
    this.rate = damp(this.rate, goal, goal < this.rate ? (this.lesson ? 12 : 60) : 14, dt)
    const d = dt * (this.state === 'scene' || this.state === 'lost' || this.state === 'done' ? this.scenes.rate : this.rate)
    if (this.state === 'run' || this.state === 'title') {
      this.simulate(d)
      this.audio.update({ near: this.state === 'run' ? this.near : 0, flow: this.sim.flow, rate: this.rate, inside: this.inside(this.sim.x) })
    } else {
      this.scenes.update(d)
      this.audio.update({ near: 0, flow: 0, rate: 1, inside: this.inside(stage.rig.camera.position.x) })
    }
    stage.update(d, this.state === 'run' || this.state === 'title' ? this.sim : null)
    if (this.state === 'run' || this.state === 'title') this.frame(d)
  }

  private get tempo() {
    const { sim } = this
    if (sim.offer && sim.combo > 0 && !sim.armed) return 0.8
    if (!sim.stunt) return 1
    const { part, u } = locate(sim.stunt, sim.time)
    return part === 2 && u > 0.12 && u < 0.5 ? 0.55 : 1
  }

  private inside(x: number) {
    return this.stage.city.level.roofs.some((r) => r.kind === 'interior' && x > r.x0 && x < r.x1)
  }

  private get near() {
    return clamp(1 - this.sim.lead / 1.15)
  }

  private simulate(dt: number) {
    const { sim, stage } = this
    this.acc = Math.min(0.12, this.acc + dt)
    while (this.acc >= STEP) {
      this.acc -= STEP
      this.before = { x: sim.x, y: sim.y }
      this.bot?.act()
      sim.step()
    }
    const u = this.acc / STEP, x = mix(this.before.x, sim.x, u), y = mix(this.before.y, sim.y, u)
    const { hero, crew } = stage
    hero.figure.root.position.z = 0
    hero.runner.update({
      mode: sim.mode, time: sim.time, span: sim.span, height: sim.height, tilt: sim.tilt, x, y, vx: sim.vx, vy: sim.vy, trick: sim.trick && !sim.trick.done ? sim.trick : null, stunt: sim.stunt,
    }, dt)
    const floor = sim.support(x, y + 0.4)
    hero.figure.shade.uniforms.uFloor.value = floor?.y ?? -999
    crew.update(sim, dt, this.acc)
    for (const e of sim.drain()) this.react(e)
    if (this.state !== 'run' && this.state !== 'title') return
    this.feedback.frame(sim, dt)
    if (this.state !== 'run') return
    if (sim.offer) this.ui.fuse((sim.offer.at - x) / (sim.offer.at - sim.offer.from))
    this.speak()
    this.guide()
    const { level } = sim
    this.ui.status(clamp((x - level.start) / (level.end - level.start)), Math.max(0, sim.lead), this.near * 0.9, this.base.coffee + sim.coffeeCount)
  }

  private react(e: SimEvent) {
    this.feedback.on(e, this.sim)
    if (this.state === 'title') {
      if (e.type === 'finish' || e.type === 'fell' || e.type === 'caught') this.attract()
      return
    }
    if (e.type === 'thrown' && e.solid.skin === 'pizza') this.talk(0, e.solid.thrown!.text)
    if (e.type === 'stuntDone') this.talk(Math.floor(Math.random() * 3), AWE[TEAMS[this.index]][Math.floor(Math.random() * 3)])
    if (e.type === 'commit') this.saved = { commit: e.index, track: this.sim.track.slice(-260), totals: this.totals() }
    if (e.type === 'caught' || e.type === 'fell') this.story(e.type, () => this.lost(e.type as 'caught' | 'fell'))
    if (e.type === 'finish') this.story('win', () => this.won())
  }

  private lost(kind: 'caught' | 'fell') {
    this.state = 'lost'
    this.input.active = false
    const full = kind === 'caught' && this.sim.clock - this.feedback.bitten < 9
    this.ui.lose(...(full ? PIZZA : this.scenes.verdict(kind, this.index)))
  }

  private won() {
    const t = this.totals(), { level } = this.sim, stars = starsFor(t.coffee, level.coffees.length, t.fails)
    const record = this.store.record(level.id, this.index, { stars, style: t.style, time: t.time, coffee: t.coffee }, LEVELS.length)
    this.state = 'done'
    this.input.active = false
    const time = `${Math.floor(t.time / 60)}:${String(Math.floor(t.time % 60)).padStart(2, '0')}`
    this.ui.results({
      title: this.index === LEVELS.length - 1 ? '¡Libre por fin!' : '¡Te escapaste!', stars, last: this.index === LEVELS.length - 1,
      rows: [['Cafés', `${t.coffee} de ${level.coffees.length}`], ['Combos', `${t.stunts} de ${level.stunts.length}`], ['Tropiezos', String(t.fails)], ['Estilo', `${t.style}${record ? ' ¡récord!' : ''}`], ['Tiempo', time]],
    })
  }

  private speak() {
    const { sim } = this, { lines } = sim.level, line = this.lines < 0 ? undefined : lines[this.lines]
    if (line && sim.x >= line.x) {
      this.lines++
      return this.talk(line.who, line.text)
    }
    if (this.lesson || (line && line.x - sim.x < 26)) return
    const text = this.banter.next(sim.clock)
    if (!text) return
    const who = Math.floor(Math.random() * 3), { x, y } = this.stage.crew.members[who]
    this.talk(who, text)
    if (isPizza(text)) this.feedback.slices(Math.max(x, sim.x - 6), y + 1.8, 4, sim.vx, 9, 0.8)
  }

  private talk(who: number, text: string) {
    const member = this.stage.crew.members[who], seconds = 1.5 + text.length * 0.035
    this.banter.hold(this.sim.clock)
    this.stage.crew.speak(who, seconds)
    this.audio.voice(TEAMS[this.index], who, text, -0.6)
    this.ui.bubble(text, () => {
      const head = member.figure.point('head')
      return this.stage.project(head.x, head.y + 0.25, head.z)
    }, seconds)
  }

  private guide() {
    const hint = this.sim.level.hints[this.hints]
    if (this.lesson) {
      const { x, y } = this.stage.hero.figure.root.position
      this.ui.aim(this.stage.project(x + 0.5, y + 1))
    }
    if (!hint || this.hints < 0 || this.sim.x < hint.x) return
    this.hints++
    const { airborne } = LESSONS[hint.lesson]
    if (this.store.progress.learned.includes(hint.lesson) || this.sim.mode !== (airborne ? 'air' : 'run') || this.sim.trick || this.bot) return
    this.lesson = hint.lesson
    this.ui.teach(hint.lesson, this.input.touch)
    this.audio.play('hint')
  }

  private frame(dt: number) {
    const { rig } = this.stage, { sim } = this, p = rig.portrait, menu = this.state === 'title'
    const near = menu ? 0 : this.near
    const size = rig.fit(menu ? 11 : 9.9, menu ? 9.5 : mix(10, 11.4, p) + near * 1.2) * (sim.stunt && !menu ? 0.8 : 1)
    const place = menu ? mix(0.42, 0.36, p) : mix(0.36, 0.27, p) + near * 0.05
    const x = mix(this.before.x, sim.x, this.acc / STEP), y = mix(this.before.y, sim.y, this.acc / STEP)
    this.shift = damp(this.shift, size * rig.camera.aspect * (0.5 - place), 2.6, dt)
    this.stage.crew.room = size * rig.camera.aspect * place
    const next = sim.nextRoof(sim.x), ahead = next && next.x0 - sim.x < 14 ? clamp(1 - (next.x0 - sim.x) / 14) * clamp((next.y - y) * 0.45, -2.2, 1.8) : 0
    rig.track(x + this.shift, { x: 0, y: y + ahead + (menu ? size * mix(0.36, 0.3, p) : mix(1.9, size * 0.06, p)), size, yaw: mix(0.14, 0.36, p), pitch: mix(0.13, 0.15, p) }, dt)
  }
}
