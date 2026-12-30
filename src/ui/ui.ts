import type { Lesson } from '../sim/level'
import type { Action } from '../sim/sim'
import { CONTROLS, LESSONS } from '../game/lessons'
import type { Settings, Store } from '../game/store'

export type Screen = 'title' | 'levels' | 'controls' | 'options' | 'pause' | 'lose' | 'results'
export type Command = 'play' | 'levels' | 'controls' | 'relearn' | 'options' | 'back' | 'resume' | 'commit' | 'restart' | 'menu' | 'retry' | 'next'
export interface Spot { x: number; y: number; visible: boolean }

const $ = <T extends HTMLElement>(selector: string, root: ParentNode = document) => root.querySelector<T>(selector)!
const TURN: Record<Action, number> = { up: 0, right: 90, down: 180, left: 270 }
const ARROW = '<svg viewBox="0 0 24 24" style="transform:rotate(DEGdeg)"><path d="M12 20V5M5 11.500l7-7 7 7" fill="none" stroke="#1b1614" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>'
const SWIPE = `<div class="swipe" style="--turn:DEGdeg"><svg viewBox="0 0 104 124"><path class="trail" d="M52 100V24" fill="none" stroke="#f0c23c" stroke-width="13" stroke-linecap="round"/>
<g class="finger"><circle cx="52" cy="24" r="21" fill="#fff" stroke="#1b1614" stroke-width="5"/><circle cx="52" cy="24" r="10" fill="#c2453c"/></g></svg></div>`
const DRAG = '<svg viewBox="0 0 24 24" style="transform:rotate(DEGdeg)"><path d="M12 17V4M6 9.500l6-6 6 6" fill="none" stroke="#1b1614" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="18.500" r="4" fill="#c2453c" stroke="#1b1614" stroke-width="2.200"/></svg>'
const BARS = '<svg viewBox="0 0 24 24"><path d="M8 5v14M16 5v14" stroke="#1b1614" stroke-width="5" stroke-linecap="round"/></svg>'

interface Bubble { el: HTMLElement; anchor: () => Spot; life: number; w: number; h: number }

export class Ui {
  onCommand: (command: Command) => void = () => {}
  onLevel: (index: number) => void = () => {}
  onSkip: () => void = () => {}
  onPause: () => void = () => {}
  onSound: (kind: 'hover' | 'press' | 'star') => void = () => {}
  screen: Screen | null = null
  private readonly bubbles: Bubble[] = []
  private readonly hud = $('#hud')
  private readonly done = $('.rail .done')
  private readonly hero = $('.face.hero')
  private readonly team = $('.face.team')
  private readonly danger = $('#danger')
  private readonly cups = $('#cups')
  private shown = { progress: -1, lead: -1, near: -1, coffee: -1 }

  constructor(private readonly store: Store) {
    $('#title .logo').innerHTML = `${$('#loading .logo').innerHTML}<span class="jumper"><i></i></span>`
    document.addEventListener('click', (e) => {
      const button = (e.target as HTMLElement).closest<HTMLElement>('button, a')
      if (!button) return
      this.onSound('press')
      button.blur()
      if (button.dataset.do) this.onCommand(button.dataset.do as Command)
      else if (button.dataset.level) this.onLevel(Number(button.dataset.level))
      else if (button.dataset.graphics) this.change('graphics', button.dataset.graphics as Settings['graphics'])
      else if (button.id === 'skip') this.onSkip()
      else if (button.id === 'pause-button') this.onPause()
    })
    document.addEventListener('pointerover', (e) => {
      const button = (e.target as HTMLElement).closest?.('button, a')
      if (e.pointerType === 'mouse' && button && !button.contains(e.relatedTarget as Node)) this.onSound('hover')
    })
    document.addEventListener('input', (e) => {
      const input = e.target as HTMLInputElement, key = input.dataset.set as keyof Settings
      if (key) this.change(key, input.type === 'checkbox' ? input.checked : Number(input.value))
    })
    addEventListener('keydown', (e) => this.navigate(e))
    this.sync()
  }

  private change<K extends keyof Settings>(key: K, value: Settings[K]) {
    this.store.set(key, value)
    this.sync()
  }

  private sync() {
    const { settings } = this.store
    document.querySelectorAll<HTMLInputElement>('[data-set]').forEach((input) => {
      const value = settings[input.dataset.set as keyof Settings]
      if (input.type === 'checkbox') input.checked = value as boolean
      else {
        input.value = String(value)
        input.style.setProperty('--fill', `${(value as number) * 100}%`)
      }
    })
    document.querySelectorAll<HTMLElement>('[data-graphics]').forEach((b) => {
      const on = b.dataset.graphics === settings.graphics
      b.classList.toggle('on', on)
      b.setAttribute('aria-pressed', String(on))
    })
  }

  private navigate(e: KeyboardEvent) {
    if (!this.screen || !e.key.startsWith('Arrow')) return
    const active = document.activeElement as HTMLInputElement
    if (active?.type === 'range' && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) return
    const items = [...$(`#${this.screen}`).querySelectorAll<HTMLElement>('button:not(:disabled), input, a')]
    if (!items.length) return
    e.preventDefault()
    const step = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : -1, at = items.indexOf(active)
    items[at < 0 ? 0 : (at + step + items.length) % items.length].focus()
    this.onSound('hover')
  }

  show(screen: Screen | null) {
    if (screen === 'title') $('#title').classList.toggle('calm', !!this.screen && this.screen !== 'title')
    if (this.screen) $(`#${this.screen}`).hidden = true
    this.screen = screen
    if (!screen) return
    const el = $(`#${screen}`)
    el.hidden = false
    el.scrollTop = 0
    if (matchMedia('(pointer: fine)').matches) (el.querySelector<HTMLElement>('.btn.main') ?? el.querySelector<HTMLElement>('button:not(:disabled)'))?.focus({ preventScroll: true })
  }

  controls(touch: boolean, taught: boolean) {
    const icon = touch ? DRAG : ARROW
    const rows = CONTROLS.map(({ actions, name, text }) => ({ keys: actions.map((a) => icon.replace('DEG', String(TURN[a]))), name, text }))
    rows.push({ keys: [touch ? BARS : 'Esc'], name: 'Pausa', text: touch ? 'El botón de la esquina.' : 'Y otra vez para seguir.' })
    $('#controls ul').innerHTML = rows.map(({ keys, name, text }) => `<li><div>${keys.map((k) => `<kbd>${k}</kbd>`).join('')}</div><p><strong>${name}</strong>${text}</p></li>`).join('')
    $('#controls .sheet > p').textContent = touch ? 'Desliza el dedo en esa dirección. Un toque corto también salta.' : 'También sirven W, A, S, D y la barra espaciadora para saltar.'
    const again = $<HTMLButtonElement>('#controls [data-do="relearn"]')
    again.hidden = again.disabled = !taught
  }

  relearned() {
    $('#controls .sheet > p').textContent = 'Volverán a salir mientras juegas. Casi todas están en el nivel 1.'
    $<HTMLButtonElement>('#controls [data-do="relearn"]').disabled = true
  }

  loading(share: number, text?: string) {
    $('#loading .bar i').style.transform = `scaleX(${share})`
    if (text) $('#loading p').textContent = text
  }

  ready() {
    $('#title').classList.add('live')
    $('#loading').classList.add('gone')
    setTimeout(() => $('#loading').remove(), 500)
  }

  leaper(sheet: string) {
    $('.jumper i').style.backgroundImage = `url(${sheet})`
  }

  faces(hero: string, teams: string[]) {
    this.hero.style.backgroundImage = `url(${hero})`
    this.portraits = teams
  }
  private portraits: string[] = []

  levels(names: string[], ids: string[], arts: string[]) {
    const { best, unlocked } = this.store.progress
    $('#levels .panels').innerHTML = names.map((name, i) => {
      const locked = i > unlocked, stars = best[ids[i]]?.stars ?? 0
      return `<button class="panel" data-level="${i}" ${locked ? 'disabled' : ''}><div class="art" style="background-image:url(${arts[i]})"></div>
        <div class="text"><small>Nivel ${i + 1}</small><strong>${locked ? '???' : name}</strong><div class="got">${[1, 2, 3].map((n) => `<i class="star ${n <= stars ? 'on' : ''}"></i>`).join('')}</div></div></button>`
    }).join('')
  }

  playing(on: boolean, team = 0) {
    this.hud.hidden = !on
    document.body.classList.toggle('playing', on)
    this.team.style.backgroundImage = `url(${this.portraits[team]})`
    if (!on) {
      this.setDanger(0)
      $('#combo').classList.toggle('away', true)
    } else $('#combo').classList.remove('away')
  }

  status(progress: number, lead: number, near: number, coffee: number) {
    const s = this.shown, p = Math.round(progress * 1000) / 1000, l = Math.round(lead * 50) / 50
    if (p !== s.progress || l !== s.lead) {
      const at = 9 + p * 85
      this.done.style.width = `${at}%`
      this.hero.style.left = `${at}%`
      this.team.style.left = `${Math.max(0, at - 1.5 - l * 5.5)}%`
      s.progress = p
      s.lead = l
    }
    this.setDanger(near)
    if (coffee !== s.coffee) {
      this.cups.textContent = String(coffee)
      if (coffee > s.coffee && s.coffee >= 0) this.replay(this.cups.parentElement!, 'pop')
      s.coffee = coffee
    }
  }

  private setDanger(near: number) {
    const n = Math.round(near * 40) / 40
    if (n !== this.shown.near) this.danger.style.opacity = String(n)
    this.shown.near = n
  }

  private replay(el: HTMLElement, name: string) {
    el.classList.remove(name)
    void el.offsetWidth
    el.classList.add(name)
  }

  score(text: string) {
    const el = $('#style')
    el.textContent = text
    this.replay(el, 'show')
  }

  bubble(text: string, anchor: () => Spot, seconds: number, options: { shout?: boolean } = {}) {
    const el = document.createElement('div')
    el.className = `bubble${options.shout ? ' shout' : ''}`
    el.innerHTML = '<p></p>'
    el.firstElementChild!.textContent = text
    $('#bubbles').append(el)
    const b = { el, anchor, life: seconds, w: el.offsetWidth, h: el.offsetHeight }
    this.bubbles.push(b)
    this.place(b)
  }

  private place({ el, anchor, w, h }: Bubble) {
    const spot = anchor()
    const x = Math.max(12, Math.min(innerWidth - w - 12, spot.x - w * 0.3)), y = Math.max(72, Math.min(innerHeight - h - 40, spot.y - h - 26))
    el.style.transform = `translate(${x}px, ${y}px)`
    el.style.setProperty('--tail', `${Math.max(18, Math.min(w - 34, spot.x - x))}px`)
  }

  hush(now = false) {
    for (const b of this.bubbles) b.life = Math.min(b.life, now ? -9 : 0)
    if (now) this.update(0)
  }

  update(dt: number) {
    for (let i = this.bubbles.length - 1; i >= 0; i--) {
      const b = this.bubbles[i]
      b.life -= dt
      if (b.life <= 0) b.el.classList.add('gone')
      if (b.life < -0.2) {
        b.el.remove()
        this.bubbles.splice(i, 1)
        continue
      }
      this.place(b)
    }
  }

  teach(lesson: Lesson | null, touch = false) {
    const el = $('#teach')
    el.hidden = !lesson
    if (!lesson) return
    const { text, actions } = LESSONS[lesson]
    el.classList.toggle('combo', lesson === 'combo')
    el.querySelector('p')!.textContent = text
    if (lesson === 'combo') return void (el.querySelector('.keys')!.innerHTML = '')
    el.querySelector('.keys')!.innerHTML = actions.map((a) => (touch ? SWIPE.replace('DEG', String(TURN[a])) : `<div class="cap"><span>${ARROW.replace('DEG', String(TURN[a]))}</span></div>`)).join('')
  }

  // Las teclas de la combinación; quedan ocultas detrás de la lección mientras se aprende.
  combo(keys: Action[] | null) {
    const el = $('#combo')
    if (!keys) {
      if (!el.hidden) el.classList.add('gone')
      return
    }
    el.className = ''
    el.hidden = true
    $('.row', el).innerHTML = keys.map((k) => `<b>${ARROW.replace('DEG', String(TURN[k]))}</b>`).join('')
    void el.offsetWidth
    el.hidden = false
    this.comboStep(0)
  }

  comboStep(done: number, mood?: 'ok' | 'no' | 'ready') {
    const el = $('#combo')
    el.querySelectorAll('.row b').forEach((b, i) => {
      b.classList.toggle('ok', i < done)
      b.classList.toggle('next', i === done)
    })
    if (mood === 'no') this.replay($('.row', el), 'nope')
    el.classList.toggle('ready', mood === 'ready')
  }

  fuse(share: number) {
    $('#combo .fuse i').style.transform = `scaleX(${Math.max(0, Math.min(1, share))})`
  }

  aim(spot: Spot) {
    $('#teach').style.setProperty('--x', `${spot.x}px`)
    $('#teach').style.setProperty('--y', `${spot.y}px`)
  }

  refuse() {
    document.querySelectorAll<HTMLElement>('#teach .cap').forEach((c) => this.replay(c, 'no'))
  }

  caption(text: string | null) {
    const el = $('#caption')
    el.hidden = true
    if (!text) return
    el.textContent = text
    void el.offsetWidth
    el.hidden = false
  }

  card(small: string | null, strong = '') {
    const el = $('#card')
    el.hidden = true
    if (!small) return
    $('small', el).textContent = small
    $('strong', el).textContent = strong
    void el.offsetWidth
    el.hidden = false
  }

  flash() {
    this.replay($('#flash'), 'on')
  }

  skippable(on: boolean) {
    $('#skip').hidden = !on
  }

  lose(title: string, text: string) {
    $('#lose h2').textContent = title
    $('#lose p').textContent = text
    this.show('lose')
  }

  results(result: { title: string; stars: number; rows: [string, string][]; last: boolean }) {
    $('#results h2').textContent = result.title
    document.querySelectorAll<HTMLElement>('.stars i').forEach((star, i) => {
      star.classList.remove('on')
      star.style.setProperty('--wait', `${0.25 + i * 0.28}s`)
      if (i >= result.stars) return
      void star.offsetWidth
      star.classList.add('on')
      setTimeout(() => this.screen === 'results' && this.onSound('star'), 300 + i * 280)
    })
    $('#results dl').innerHTML = result.rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')
    const next = $('#results [data-do="next"]')
    next.hidden = result.last
    $('#results [data-do="restart"]').classList.toggle('main', result.last)
    this.show('results')
  }

  async cover() {
    const el = $('#curtain')
    el.className = 'on'
    void el.offsetWidth
    el.classList.add('shut')
    await new Promise((r) => setTimeout(r, 350))
  }

  async reveal() {
    const el = $('#curtain')
    el.classList.add('open')
    el.classList.remove('shut')
    await new Promise((r) => setTimeout(r, 350))
    if (!el.classList.contains('shut')) el.className = ''
  }
}
