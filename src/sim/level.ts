import { reachOf, spanOf, type Stunt, type StuntId } from './stunts'
import type { Action } from './sim'

export type RoofKind = 'roof' | 'interior' | 'awning' | 'crumble'

export type RoomKind = 'abierta' | 'pasillo' | 'sala' | 'cafeteria' | 'recepcion' | 'servidores' | 'laboratorio'
export interface Room { x0: number; x1: number; kind: RoomKind; glass: boolean }

export interface Roof {
  x0: number
  x1: number
  y: number
  kind: RoofKind
  rooms?: Room[]
  // Altura y borde que se ven hasta que el jugador pasa por `at`; las reglas usan siempre el valor final.
  change?: { at: number; y: number; x0: number; text: string }
}

export interface Solid {
  x0: number
  x1: number
  y0: number
  y1: number
  skin: string
  thrown?: { at: number; text: string }
}

export interface Bug { x: number; y: number; at: number; speed: number; min: number }
export interface Zip { x0: number; y0: number; x1: number; y1: number }
export interface Spot { x: number; y: number }
export interface Line { x: number; text: string; who: number }
export type Lesson = 'jump' | 'vault' | 'slide' | 'climb' | 'roll' | 'trick' | 'zip' | 'swing' | 'bug' | 'combo'
export interface Hint { x: number; lesson: Lesson }

export type TeamId = 'th' | 'po' | 'qa'

export interface Level {
  id: string
  name: string
  team: TeamId
  cruise: number
  pressure: number
  penalty: number
  startLead: number
  roofs: Roof[]
  blocks: Solid[]
  beams: Solid[]
  bars: Spot[]
  zips: Zip[]
  bugs: Bug[]
  coffees: Spot[]
  commits: number[]
  lines: Line[]
  hints: Hint[]
  stunts: Stunt[]
  start: number
  end: number
}

type Meta = Pick<Level, 'id' | 'name' | 'team' | 'cruise' | 'pressure' | 'penalty' | 'startLead'>

export class Course {
  readonly level: Level
  private x = -24
  private y = 0
  private roof0 = -24

  constructor(meta: Meta) {
    this.level = {
      ...meta, roofs: [], blocks: [], beams: [], bars: [], zips: [], bugs: [], coffees: [], commits: [], lines: [], hints: [], stunts: [], start: 0, end: 0,
    }
  }

  roof(length: number, kind: RoofKind = 'roof') {
    this.roof0 = this.x
    this.level.roofs.push({ x0: this.x, x1: this.x + length, y: this.y, kind })
    this.x += length
    return this
  }

  // Un piso de oficinas con sus salas en fila. Las que llevan `!` tienen una puerta de vidrio cerrada.
  inside(...rooms: [kind: RoomKind | `${RoomKind}!`, length: number][]) {
    let x = this.x
    this.roof(rooms.reduce((sum, [, length]) => sum + length, 0), 'interior')
    this.level.roofs.at(-1)!.rooms = rooms.map(([kind, length]) => {
      const room = { x0: x, x1: (x += length), kind: kind.replace('!', '') as RoomKind, glass: kind.endsWith('!') }
      return room
    })
    return this
  }

  gap(width: number, dy = 0) {
    this.x += width
    this.y += dy
    return this
  }

  step(dy: number) {
    this.y += dy
    return this
  }

  block(at: number, height: number, width: number, skin: string) {
    const x0 = this.roof0 + at
    this.level.blocks.push({ x0, x1: x0 + width, y0: this.y, y1: this.y + height, skin })
    return this
  }

  beam(at: number, width: number, skin: string, clearance = 1.05, height = 1.3) {
    const x0 = this.roof0 + at
    this.level.beams.push({ x0, x1: x0 + width, y0: this.y + clearance, y1: this.y + clearance + height, skin })
    return this
  }

  // Una viñeta que cae desde atrás: baja se salta, colgada se pasa por debajo.
  shout(at: number, text: string, kind: 'low' | 'high', ahead = 15) {
    const x0 = this.roof0 + at
    const thrown = { at: x0 - ahead, text }
    if (kind === 'low') this.level.blocks.push({ x0, x1: x0 + 2.1, y0: this.y, y1: this.y + 1, skin: 'globo', thrown })
    else this.level.beams.push({ x0, x1: x0 + 2.9, y0: this.y + 1.05, y1: this.y + 2.75, skin: 'globo', thrown })
    return this
  }

  pizza(at: number, text: string, kind: 'low' | 'high', ahead = 15) {
    const x0 = this.roof0 + at, thrown = { at: x0 - ahead, text }
    if (kind === 'low') this.level.blocks.push({ x0, x1: x0 + 1.9, y0: this.y, y1: this.y + 0.95, skin: 'pizza', thrown })
    else this.level.beams.push({ x0, x1: x0 + 2.7, y0: this.y + 1.05, y1: this.y + 3.75, skin: 'pizza', thrown })
    return this
  }

  changed(text: string, before: { dy?: number; dx?: number }, ahead = 19) {
    const roof = this.level.roofs.at(-1)!
    roof.change = { at: roof.x0 - ahead, y: roof.y + (before.dy ?? 0), x0: roof.x0 + (before.dx ?? 0), text }
    return this
  }

  bar(dx: number, dy: number) {
    this.level.bars.push({ x: this.x + dx, y: this.y + dy })
    return this
  }

  zip(length: number, drop: number, landing = 2) {
    const x0 = this.x + 0.6, y0 = this.y + 3.1
    this.level.zips.push({ x0, y0, x1: x0 + length, y1: y0 - drop })
    this.x = x0 + length + landing
    this.y = y0 - drop - 2.9
    return this
  }

  bug(at: number, speed = 2.6, ahead = 15) {
    const x = this.roof0 + at
    this.level.bugs.push({ x, y: this.y, at: x - ahead, speed, min: this.roof0 + 0.8 })
    return this
  }

  coffee(at: number, height = 1.1) {
    this.level.coffees.push({ x: this.roof0 + at, y: this.y + height })
    return this
  }

  commit(at: number) {
    this.level.commits.push(this.roof0 + at)
    return this
  }

  say(at: number, text: string, who = 0) {
    this.level.lines.push({ x: this.roof0 + at, text, who })
    return this
  }

  hint(at: number, lesson: Lesson) {
    this.level.hints.push({ x: this.roof0 + at, lesson })
    return this
  }

  stunt(id: StuntId, ...keys: Action[]) {
    const { cruise } = this.level, stretch = cruise / 8.3, at = this.x - 0.8
    this.level.stunts.push({ id, keys, from: at - cruise * 2.65, at, y: this.y, x1: at + reachOf(id, stretch), y1: this.y, span: spanOf(id), stretch })
    return this
  }

  finish(at: number) {
    this.level.end = this.roof0 + at
    for (const s of this.level.stunts) s.y1 = this.level.roofs.find((r) => s.x1 >= r.x0 && s.x1 < r.x1)!.y
    return this.level
  }
}
