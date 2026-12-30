import type { TeamId } from '../sim/level'

export const BANTER: Record<TeamId, string[]> = {
  th: [
    'Aquí no somos empleados, ¡somos una familia!',
    'Es voluntario… ¡pero obligatorio!',
    '¡Quédate, que pedimos pizza!',
    '¡Ponte la camiseta de la empresa!',
    '¿Cómo te sientes del 1 al 10? El 10 ya está marcado',
    'El salario emocional también es salario',
    '¡Prende la cámara, que te queremos ver!',
    '¡Hay pizza con piña! ¿Tampoco?',
    'Te llegó una invitación. Ya la acepté por ti',
    '¡Falta el curso de manejo del estrés!',
    'El ascensor también es un espacio seguro',
    '¡Queda una tajada de pizza con tu nombre!',
  ],
  po: [
    'Es un cambio chiquito, ¡chiquitico!',
    'Es solo mover un botón… y la base de datos',
    '¡Trasnochamos y hay pizza!',
    'El cliente ya lo vendió',
    'Te lo explico en un audio de ocho minutos',
    'Estaba implícito en el ticket',
    '¿Y si lo hacemos configurable?',
    'La pizza va incluida en el sprint',
    'Copiar y pegar, ¿no?',
    'Ya le dije que sí al cliente',
    '¿Lo tienes para la demo de mañana?',
    '¡Una pizza por cada historia de usuario!',
  ],
  qa: [
    'En mi ambiente falla',
    '¿Borraste la caché?',
    'Se reproduce siempre… a veces',
    '¡Quédate! La pizza sí pasó QA',
    'Con tilde se cae',
    'Está corrido un píxel. ¡Uno!',
    '¿Lo probaste en Internet Explorer?',
    'Funciona, pero no me convence',
    'Te mandé un video. Está borroso',
    'Caso 12: pedir pizza. Resultado: falta una tajada',
    'Escribí un emoji y se borró producción',
    'Reabro el ticket. Y el anterior también',
  ],
}

export const AWE: Record<TeamId, string[]> = {
  th: ['¡Eso no lo cubre la ARL!', '¿Eso estaba en tu hoja de vida?', '¡Ese talento humano se nos va!'],
  po: ['¡Eso! ¿Lo puedes hacer en todas las pantallas?', '¿Eso cuántos puntos vale?', '¡Lo quiero en la demo!'],
  qa: ['¿Y si lo hace en Safari?', 'Eso no está en el caso de prueba', 'Hazlo otra vez, no lo grabé'],
}

export const isPizza = (text: string) => /pizza|tajada|piña/i.test(text)

export class Banter {
  private bag: string[] = []
  private due = 6

  constructor(private readonly team: () => TeamId) {}

  reset(clock: number) {
    this.due = clock + 5
  }

  hold(clock: number) {
    this.due = Math.max(this.due, clock + 5 + Math.random() * 2.5)
  }

  next(clock: number) {
    if (clock < this.due) return null
    if (!this.bag.length || !BANTER[this.team()].includes(this.bag[0])) this.bag = BANTER[this.team()].map((text) => ({ text, k: Math.random() })).sort((a, b) => a.k - b.k).map((it) => it.text)
    this.hold(clock)
    return this.bag.pop()!
  }
}
