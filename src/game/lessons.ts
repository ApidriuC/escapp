import type { Lesson } from '../sim/level'
import type { Action } from '../sim/sim'

export const LESSONS: Record<Lesson, { text: string; actions: Action[]; airborne: boolean }> = {
  jump: { text: '¡Salta!', actions: ['up'], airborne: false },
  vault: { text: '¡Por encima!', actions: ['up'], airborne: false },
  slide: { text: '¡Por debajo!', actions: ['down'], airborne: false },
  climb: { text: '¡Trepa!', actions: ['up'], airborne: false },
  roll: { text: '¡Rueda al caer!', actions: ['down'], airborne: true },
  trick: { text: '¡Haz un truco!', actions: ['left', 'up', 'right'], airborne: true },
  zip: { text: '¡Agárrate del cable!', actions: ['up'], airborne: false },
  swing: { text: '¡Cuélgate de la barra!', actions: ['up'], airborne: false },
  combo: { text: '¡En este orden!', actions: ['up', 'down', 'left', 'right'], airborne: false },
  bug: { text: '¡Bárrelo!', actions: ['down'], airborne: false },
}

export const CONTROLS: { actions: Action[]; name: string; text: string }[] = [
  { actions: ['up'], name: 'Saltar', text: 'También trepa y se agarra de cables y barras.' },
  { actions: ['down'], name: 'Barrerse', text: 'Pasa por debajo y cierra ventanas de error.' },
  { actions: ['down'], name: 'Rodar', text: 'En el aire, antes de caer desde muy alto.' },
  { actions: ['left', 'up', 'right'], name: 'Trucos', text: 'En el aire: dan estilo y ventaja.' },
  { actions: ['right', 'down', 'up'], name: 'Combo', text: 'Marca en orden las flechas que salgan, antes del borde.' },
]
