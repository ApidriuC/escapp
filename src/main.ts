import '@fontsource/bangers/latin.css'
import '@fontsource/comic-neue/latin-700.css'
import '@fontsource/alfa-slab-one/latin.css'
import '@fontsource/bungee/latin.css'
import '@fontsource/lobster/latin.css'
import '@fontsource/luckiest-guy/latin.css'
import '@fontsource/righteous/latin.css'
import { AudioEngine } from './audio/engine'
import { Game } from './game/game'
import { Store } from './game/store'
import { sculptAll, Stage } from './render/stage'
import { FONTS } from './render/world/signage'
import { LEVELS } from './sim/levels'
import { Ui } from './ui/ui'

// Un mensaje deja pintar la barra sin el retraso que sufren los temporizadores en segundo plano.
const breath = () => new Promise<void>((done) => {
  const { port1, port2 } = new MessageChannel()
  port1.onmessage = () => {
    port1.close()
    done()
  }
  port2.postMessage(0)
})

async function boot() {
  const store = new Store(), ui = new Ui(store), audio = new AudioEngine()
  const { bodies, staffed } = sculptAll((share) => ui.loading(0.1 + share * 0.6, share > 0.5 ? 'Marcando «quizás» en el calendario…' : undefined))
  await Promise.all([...FONTS.map((font) => document.fonts.load(`40px ${font}`, 'ESC ¡ÁÉÍÓÚÑ!')), document.fonts.load('700 20px "Comic Neue"', 'áéíóúñ¿¡')])
  await staffed
  const canvas = document.querySelector<HTMLCanvasElement>('#game')!
  const stage = new Stage(canvas)
  // La ciudad se arma mientras los otros hilos esculpen a los personajes.
  stage.raise(store.progress.unlocked)
  const compiled = stage.compile()
  stage.dress(await bodies)
  await compiled
  await stage.compile()
  const pictures = stage.portraits()
  ui.faces(pictures.hero, pictures.faces)
  ui.leaper(stage.leaper())
  const panels = () => ui.levels(LEVELS.map((l) => l.name), LEVELS.map((l) => l.id), pictures.teams)
  ui.loading(0.76, 'Amarrándose los tenis…')
  await breath()

  const settle = () => {
    audio.setLevels(store.settings)
    stage.setGraphics(store.settings.graphics)
    stage.rig.steadiness = store.settings.shake ? 1 : 0
  }
  store.onSettings = settle
  settle()
  const game = new Game(stage, store, ui, audio, canvas)
  game.panels = panels
  game.index = store.progress.unlocked
  game.title()
  ui.loading(0.9)
  await breath()
  game.tick(1 / 60)
  stage.render(0)
  audio.prepare()
  ui.loading(1)

  let last = performance.now()
  const loop = (now: number) => {
    const dt = Math.min(0.06, Math.max(0, (now - last) / 1000))
    last = now
    if (!frozen) {
      game.tick(dt)
      stage.render(dt)
    }
    requestAnimationFrame(loop)
  }
  let frozen = false
  requestAnimationFrame(loop)
  ui.ready()

  if (import.meta.env.DEV) {
    const { tools } = await import('../dev/tools')
    Object.assign(window, { escapp: tools({ game, stage, ui, store, audio, canvas, freeze: (on: boolean) => (frozen = on) }) })
  }
}

void boot()
