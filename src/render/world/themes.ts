import type { TeamId } from '../../sim/level'
import type { BubbleLook } from './bubble'
import type { PosterSpec, SignSpec } from './signage'

export interface Theme {
  sky: [top: number, middle: number, low: number, horizon: number]
  disc: { color: number; ring: number; x: number; y: number; size: number }
  clouds: number
  stars: number
  fog: number
  depth: number
  light: number
  shade: number
  rim: number
  ink: number
  walls: number[]
  roofs: number[]
  trims: number[]
  windowsLit: number[]
  windowsDark: number
  far: number[]
  accents: number[]
  bubble: { look: BubbleLook; low: [fill: number, letters: number]; high: [fill: number, letters: number] }
  glow: number
  obstacle: number
  hazard: [number, number]
  prop: number[]
  rain: boolean
  storm: boolean
  signs: SignSpec[]
  graffiti: string[]
  posters: PosterSpec[]
  slide: [title: string, note: string]
  wall: SignSpec
}

export const THEMES: Record<TeamId, Theme> = {
  th: {
    sky: [0x5f8ba8, 0xa3b7b4, 0xefc795, 0xf4a566],
    disc: { color: 0xfff3d6, ring: 0xf8c987, x: 0.26, y: 0.17, size: 0.15 },
    clouds: 0xd6a78c, stars: 0,
    fog: 0xdcb193, depth: 0x3f3a45,
    light: 0xfff1da, shade: 0x8b8296, rim: 0xffcf96, ink: 0x1d1716,
    walls: [0xa65b43, 0x9a9184, 0xc49c60, 0x7f8c79, 0xb8755a, 0x72808a],
    roofs: [0xb8ad9d, 0xaaa198, 0xc4b091, 0xa2a9a5, 0xba9f8b, 0xadac9d],
    trims: [0xe6d7b8, 0xf0e8d8, 0x8a5745],
    windowsLit: [0xffdf9a, 0xf9c878, 0xfff1cf], windowsDark: 0x3d4b58,
    far: [0xab7b6d, 0x96877f, 0xb69277, 0x838892],
    bubble: { look: 'nube', low: [0xb9422f, 0xfff4dc], high: [0x2f7f82, 0xffe08a] },
    accents: [0xb9422f, 0x2f6f73, 0xe0a93a], glow: 0.35, obstacle: 0x5b8788, hazard: [0xe8b73a, 0x2a2522], prop: [0x4f7f86, 0xe9e2d3, 0xb8573f, 0xc99355],
    rain: false, storm: false,
    signs: [
      { text: 'CAFÉ NULL', tag: 'Tinto sin referencias', icon: 'taza', font: '"Alfa Slab One"', look: 'cinta' },
      { text: 'HOTEL 404', tag: 'Habitación no encontrada', icon: 'cama', font: 'Righteous', look: 'rayos' },
      { text: 'BUG BAR', tag: 'Aquí salen solos', icon: 'bug', font: '"Luckiest Guy"', look: 'franjas' },
      { text: 'Pizza++', tag: 'Una tajada más y ya', icon: 'pizza', font: 'Lobster', look: 'rayos' },
      { text: 'STACK', tag: 'Desayunos apilados', icon: 'panes', font: '"Alfa Slab One"', look: 'esmalte' },
      { text: 'DEPLOY 24H', tag: 'Menos los viernes', icon: 'cohete', font: 'Bungee', look: 'franjas' },
      { text: 'KARAOKE', tag: 'Asistencia obligatoria', icon: 'micro', font: '"Luckiest Guy"', look: 'rayos' },
      { text: 'RAMEN', tag: '8 GB de caldo', icon: 'tazon', font: '"Alfa Slab One"', look: 'cinta' },
      { text: 'GIT GYM', tag: 'Push, pull y a dormir', icon: 'pesa', font: 'Bungee', look: 'esmalte' },
    ],
    posters: [
      { text: 'SOMOS UNA FAMILIA', note: 'No aplica para vacaciones', icon: 'corazon' },
      { text: 'SONRÍE, ES LUNES', note: 'Sonrisa sujeta a revisión', icon: 'cara' },
      { text: 'FRUTA GRATIS*', note: '*Un banano por piso', icon: 'banano' },
      { text: 'TU OPINIÓN ES ANÓNIMA', note: '¿Cierto, usuario 4021?', icon: 'ojo' },
      { text: 'JUEVES DE PIZZA OBLIGATORIA', note: 'Se toma asistencia', icon: 'pizza' },
      { text: 'EMPLEADO DEL MES: TODOS', note: 'El bono, para otro mes', icon: 'estrella' },
    ],
    slide: ['BIENESTAR OBLIGATORIO', 'Diapositiva 1 de 94'],
    wall: { text: 'ÚNETE AL EQUIPO', tag: 'Aquí nadie se va. En serio: nadie.', icon: 'corazon', font: '"Luckiest Guy"', look: 'rayos' },
    graffiti: ['// TODO', 'NO TOCAR,\nFUNCIONA', 'AQUÍ HUBO\nUN SPRINT', 'SALIDA', ';)'],
  },
  po: {
    sky: [0x0e1621, 0x1b2939, 0x34465a, 0x6d6a68],
    disc: { color: 0xeef2f0, ring: 0x8fa3b5, x: -0.2, y: 0.3, size: 0.075 },
    clouds: 0x2d3b4b, stars: 0.35,
    fog: 0x3f4f62, depth: 0x0c1219,
    light: 0xced9e4, shade: 0x586880, rim: 0xf2ba7a, ink: 0x0a0c11,
    walls: [0x4d525d, 0x614a43, 0x3e5363, 0x5a574e, 0x474653, 0x64514f],
    roofs: [0x7a8590, 0x6f7b88, 0x867f77, 0x6d828b, 0x807e8a, 0x77838f],
    trims: [0xaea48f, 0x96634c, 0x718392],
    windowsLit: [0xffd98a, 0xffc068, 0xfff0c4, 0xbfd4df], windowsDark: 0x1c2631,
    far: [0x2f3d4f, 0x3e4350, 0x2d424d, 0x45454e],
    bubble: { look: 'ficha', low: [0xd98f2b, 0xfffaf0], high: [0xb8463b, 0xffe08a] },
    accents: [0xd99a34, 0xb8463b, 0x4b8b99], glow: 0.8, obstacle: 0xc77f3c, hazard: [0xe8b73a, 0x1b1a1c], prop: [0xc77f3c, 0x5c8f9c, 0xaa524b, 0x9f805b],
    rain: true, storm: true,
    signs: [
      { text: 'TOKENS', tag: 'Se acaban rapidito', icon: 'moneda', font: 'Bungee', look: 'rayos' },
      { text: 'Luz & Co', tag: 'Ni idea por qué prende', icon: 'bombillo', font: 'Lobster', look: 'cinta' },
      { text: 'RAMEN ROOT', tag: 'Con permisos de picante', icon: 'tazon', font: '"Alfa Slab One"', look: 'esmalte' },
      { text: 'CLUB AGILE', tag: 'Se baila cada dos semanas', icon: 'estrella', font: 'Righteous', look: 'rayos' },
      { text: 'MVP', tag: 'Muebles que ya veremos', icon: 'caja', font: '"Luckiest Guy"', look: 'franjas' },
      { text: 'HOTEL 404', tag: 'Habitación no encontrada', icon: 'cama', font: 'Righteous', look: 'rayos' },
      { text: 'SUSHI++', tag: 'Enrollado en bucle', icon: 'sushi', font: '"Luckiest Guy"', look: 'cinta' },
      { text: 'BACKLOG', tag: 'Bodegas: aquí todo cabe', icon: 'caja', font: '"Alfa Slab One"', look: 'franjas' },
      { text: 'CINE LOOP', tag: 'Hoy: la misma de ayer', icon: 'rollo', font: 'Righteous', look: 'rayos' },
    ],
    posters: [
      { text: 'TODO ES PRIORIDAD', note: 'Esto también', icon: 'cohete' },
      { text: 'ESTO PUDO SER UN CORREO', note: 'Reunión de dos horas', icon: 'sobre' },
      { text: 'MÍNIMO VIERNES PASADO', note: 'Ya vamos tarde', icon: 'reloj' },
      { text: 'CABE EN EL SPRINT', note: 'Si nadie respira', icon: 'caja' },
      { text: 'ES SOLO UN BOTÓN', note: 'Y la base de datos', icon: 'boton' },
      { text: 'HOY SE TRASNOCHA', note: 'Hay pizza, trae cobija', icon: 'pizza' },
    ],
    slide: ['UN CAMBIO CHIQUITO', 'Reunión 3 de 7 para definir la reunión'],
    wall: { text: 'AQUÍ VA SU LOGO', tag: 'Más grande. Más. Un poquito más.', icon: 'ojo', font: '"Alfa Slab One"', look: 'franjas' },
    graffiti: ['V2 FINAL\nFINAL', 'ES URGENTE', '¿Y EL MVP?', 'SCOPE\nCREEP'],
  },
  qa: {
    sky: [0x33506c, 0x7c97a4, 0xdcc6a0, 0xf8d08c],
    disc: { color: 0xfff6dc, ring: 0xffe0a0, x: 0.02, y: 0.05, size: 0.13 },
    clouds: 0xc0ada0, stars: 0.08,
    fog: 0xc6c0b1, depth: 0x2b3a47,
    light: 0xfff7e8, shade: 0x7f92a2, rim: 0xffe4b4, ink: 0x14191d,
    walls: [0x61767f, 0x7e8b8c, 0x8c8173, 0x516d6c, 0x6f7d91, 0x968471],
    roofs: [0xa6b2b1, 0x99a8ae, 0xb0ab9a, 0x9eb1a5, 0xa8b3bb, 0xb5aca0],
    trims: [0xdfe5e0, 0x5f8f7f, 0xc9b98e],
    windowsLit: [0xffe6a8, 0xd7e8df, 0xfff3cc], windowsDark: 0x314454,
    far: [0x6d838e, 0x829199, 0x778c88, 0x8d8d92],
    bubble: { look: 'alerta', low: [0x2f8a66, 0xfff4dc], high: [0xbd4a3e, 0xfff4dc] },
    accents: [0x3a8f6b, 0xd2a93a, 0xbd5347], glow: 0.5, obstacle: 0xbd5347, hazard: [0xe8b73a, 0x1d2428], prop: [0xbd5347, 0xeef2ec, 0x5a6f9a, 0x4f9a7c],
    rain: false, storm: false,
    signs: [
      { text: 'DATACENTER', tag: 'Frío garantizado', icon: 'servidor', font: 'Bungee', look: 'esmalte' },
      { text: '99,9 %', tag: 'El otro 0,1 es hoy', icon: 'reloj', font: '"Alfa Slab One"', look: 'franjas' },
      { text: 'RACK 7', tag: 'Costillas a la parrilla', icon: 'servidor', font: '"Luckiest Guy"', look: 'rayos' },
      { text: 'LOG BAR', tag: 'Todo queda registrado', icon: 'cerveza', font: '"Alfa Slab One"', look: 'cinta' },
      { text: 'Caché', tag: 'Perfumes que huelen a ayer', icon: 'frasco', font: 'Lobster', look: 'cinta' },
      { text: 'PING', tag: 'Tenis de mesa. Pong aparte', icon: 'raqueta', font: 'Bungee', look: 'franjas' },
      { text: 'STAGING', tag: 'Teatro de pruebas', icon: 'mascara', font: 'Righteous', look: 'rayos' },
      { text: 'ROLLBACK', tag: 'Patinaje en reversa', icon: 'vuelta', font: '"Luckiest Guy"', look: 'esmalte' },
      { text: 'UPTIME', tag: 'Relojería sin pausas', icon: 'reloj', font: 'Righteous', look: 'cinta' },
    ],
    posters: [
      { text: 'DÍAS SIN BUGS: 0', note: 'Récord histórico: 0', icon: 'bug' },
      { text: 'SI COMPILA, DUDA', note: 'Y si no, también', icon: 'ojo' },
      { text: '¿YA PROBASTE CON EMOJI?', note: 'Con este se cae', icon: 'cara' },
      { text: 'NO TOCAR EL VIERNES', note: 'Ni con guantes', icon: 'mano' },
      { text: 'EN MI AMBIENTE FALLA', note: 'En el tuyo es cuestión de tiempo', icon: 'servidor' },
      { text: '¿BORRASTE LA CACHÉ?', note: '¿Y las cookies?', icon: 'galleta' },
    ],
    slide: ['CASO 1 DE 4.096', 'Resultado esperado: otro'],
    wall: { text: '100% PROBADO', tag: 'En el ambiente de alguien más', icon: 'frasco', font: 'Bungee', look: 'rayos' },
    graffiti: ['FALLA\nEN PROD', 'ASSERT', '500', 'NO ES BUG,\nES FEATURE'],
  },
}
