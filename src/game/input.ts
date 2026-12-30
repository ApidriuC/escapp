import type { Action } from '../sim/sim'

const KEYS: Record<string, Action> = {
  ArrowUp: 'up', KeyW: 'up', Space: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
}

const REACH = 22

export class Input {
  onAction: (action: Action) => void = () => {}
  onEscape: () => void = () => {}
  onAny: () => void = () => {}
  active = false
  touch = matchMedia('(pointer: coarse)').matches
  private fingers = new Map<number, { x: number; y: number; at: number; last: Action | null }>()

  constructor(surface: HTMLElement) {
    addEventListener('keydown', (e) => {
      if (e.code === 'Escape') {
        if (!e.repeat) this.onEscape()
        return
      }
      this.touch = false
      if (e.repeat || !this.active) return
      this.onAny()
      const action = KEYS[e.code]
      if (!action) return
      e.preventDefault()
      this.onAction(action)
    })
    surface.addEventListener('pointerdown', (e) => {
      if (!this.active) return
      this.touch = e.pointerType !== 'mouse'
      this.onAny()
      this.fingers.set(e.pointerId, { x: e.clientX, y: e.clientY, at: performance.now(), last: null })
    })
    addEventListener('pointermove', (e) => {
      const f = this.fingers.get(e.pointerId)
      if (!f || !this.active) return
      const dx = e.clientX - f.x, dy = e.clientY - f.y
      if (Math.max(Math.abs(dx), Math.abs(dy)) < REACH) return
      // El gesto se cumple a mitad de camino, sin levantar el dedo, y puede encadenar otro si cambia de dirección.
      const action: Action = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up'
      if (action !== f.last) this.onAction(action)
      f.last = action
      f.x = e.clientX
      f.y = e.clientY
    })
    const release = (e: PointerEvent) => {
      const f = this.fingers.get(e.pointerId)
      this.fingers.delete(e.pointerId)
      if (f && this.active && !f.last && e.type === 'pointerup' && performance.now() - f.at < 260) this.onAction('up')
    }
    addEventListener('pointerup', release)
    addEventListener('pointercancel', release)
  }
}
