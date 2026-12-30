import { HARD_IMPACT, TRICKS, type Action, type Sim, type TrickId } from './sim'

export interface BotOptions {
  tricks?: boolean
  combos?: boolean
  // Error de reacción en segundos: positivo reacciona tarde, negativo se adelanta.
  slip?: () => number
}

export class Bot {
  private held = false
  private turn = 0
  private aim = 0
  private lastKey: unknown = null
  private typed = 0

  constructor(private sim: Sim, private options: BotOptions = {}) {}

  private margin(key: unknown) {
    if (key !== this.lastKey) {
      this.lastKey = key
      this.aim = this.options.slip?.() ?? 0
    }
    return this.aim
  }

  act() {
    const action = this.decide()
    if (action) this.sim.press(action)
    return action
  }

  private decide(): Action | null {
    const { sim } = this
    if (sim.mode === 'air') return this.airborne()
    this.held = false
    if (sim.mode !== 'run' && sim.mode !== 'slide' && sim.mode !== 'roll') return null
    if (sim.armed) return null
    if (this.options.combos && sim.offer && sim.x > sim.offer.from + 3) {
      if (sim.clock - this.typed < 0.28) return null
      this.typed = sim.clock
      return sim.offer.keys[sim.combo]
    }

    const bug = sim.level.bugs.findIndex((b, i) => !sim.squashed.has(i) && Math.abs(b.y - sim.y) < 0.5 && sim.bugAt(i) > sim.x)
    if (bug >= 0 && sim.mode === 'run') {
      const d = sim.bugAt(bug) - sim.x
      const hazard = sim.ahead()
      if (d < (sim.vx + sim.level.bugs[bug].speed) * (0.2 - this.margin(bug)) && (!hazard || hazard.d > d)) return 'down'
    }
    const ahead = sim.ahead()
    if (!ahead) return null
    const slip = this.margin(ahead.solid ?? ahead.roof)
    const seconds = { block: 0.2, beam: 0.17, gap: 0.09, wall: ahead.roof && ahead.roof.y - sim.y > 1.35 ? 0.26 : 0.2 }[ahead.kind]
    if (ahead.d > sim.vx * Math.max(0.02, seconds - slip)) return null
    if (ahead.kind === 'beam') return sim.mode === 'run' ? 'down' : null
    return 'up'
  }

  private airborne(): Action | null {
    const { sim } = this
    const landing = sim.flight()
    if (!this.held && landing.kind !== 'wall' && landing.kind !== 'void') {
      if (landing.impact > HARD_IMPACT && landing.kind !== 'awning' && landing.t < 0.28) {
        this.held = true
        return 'down'
      }
    }
    if (this.options.tricks && !sim.trick && landing.kind !== 'wall') {
      const id = (['front', 'spin', 'back'] as TrickId[])[this.turn % 3]
      const wires = sim.level.zips.some((z) => z.x0 > sim.x - 1 && z.x0 < landing.x + 1) || sim.level.bars.some((b) => b.x > sim.x && b.x < landing.x + 1)
      if (!wires && landing.t > TRICKS[id].span + 0.1) {
        this.turn++
        return TRICKS[id].key
      }
    }
    return null
  }
}
