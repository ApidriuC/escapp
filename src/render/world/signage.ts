import { css, fitText } from './atlas'
import { mixHex, shade } from './kit'
import { createRandom, type Random } from './random'

type Ctx = CanvasRenderingContext2D
export type Icon =
  | 'taza' | 'cama' | 'bug' | 'pizza' | 'panes' | 'cohete' | 'micro' | 'tazon' | 'pesa' | 'moneda' | 'bombillo' | 'estrella' | 'sushi' | 'caja' | 'rollo' | 'servidor'
  | 'cerveza' | 'frasco' | 'raqueta' | 'reloj' | 'vuelta' | 'corazon' | 'cara' | 'banano' | 'ojo' | 'sobre' | 'mano' | 'galleta' | 'boton' | 'mascara'
export type Font = 'Bangers' | 'Lobster' | '"Alfa Slab One"' | 'Bungee' | '"Luckiest Guy"' | 'Righteous'
export interface SignSpec { text: string; tag: string; icon: Icon; font: Font; look: 'rayos' | 'franjas' | 'esmalte' | 'cinta' }
export interface PosterSpec { text: string; note: string; icon: Icon }
export const FONTS: Font[] = ['Bangers', 'Lobster', '"Alfa Slab One"', 'Bungee', '"Luckiest Guy"', 'Righteous']

const INK = '#1b1614', CREAM = 0xfff4dc

// Todos los dibujos caben en un cuadro de -50 a 50.
const ICONS: Record<Icon, (p: Pen) => void> = {
  taza: (p) => {
    p.path('M34 -4 q22 -4 20 14 q-3 18 -24 16', null, 11).path('M34 -4 q22 -4 20 14 q-3 18 -24 16', '#fff4dc', 5)
    p.path('M-38 -14 H34 Q34 40 0 42 H-6 Q-38 40 -38 -14 Z', '#fff4dc').path('M-31 -6 H28 Q27 8 22 14 H-26 Q-30 8 -31 -6 Z', '#7a4a2c', 0)
    p.path('M-16 -22 q-8 -9 0 -16 t0 -14 M4 -22 q-8 -9 0 -16 t0 -14 M23 -22 q-8 -9 0 -16 t0 -14', null, 5)
  },
  cama: (p) => p.path('M-48 -26 V34 M-48 18 H46 V34 M46 18 V0', null, 10).path('M-44 2 H46 V20 H-44 Z', '#c2453c').path('M-42 -12 h26 q8 0 8 14 h-34 Z', '#fff4dc').path('M12 -40 h20 l-20 22 h20', null, 6),
  bug: (p) => {
    p.path('M-40 -16 L-24 -6 M-46 8 H-24 M-38 34 L-22 22 M40 -16 L24 -6 M46 8 H24 M38 34 L22 22 M-12 -32 L-22 -48 M12 -32 L22 -48', null, 6)
    p.oval(0, 10, 27, 33, '#cf6a5a').oval(0, -24, 17, 14, '#3a2a28').path('M0 -14 V42', null, 5)
    for (const [x, y] of [[-13, 2], [13, 2], [-12, 24], [12, 24]]) p.oval(x, y, 5, 6, '#3a2a28', 0)
    p.oval(-6, -26, 4, 5, '#fff', 0).oval(6, -26, 4, 5, '#fff', 0)
  },
  pizza: (p) => {
    p.path('M-46 -26 Q0 -52 46 -26 L4 46 Q0 50 -4 46 Z', '#f0c23c').path('M-50 -24 Q0 -54 50 -24 L45 -13 Q0 -40 -45 -13 Z', '#c98a45')
    for (const [x, y, r] of [[-15, -8, 9], [14, -10, 9], [1, 14, 8]]) p.oval(x, y, r, r, '#c2453c', 4)
    p.path('M-24 8 q-2 12 2 18 q5 2 5 -6 l-2 -6 Z', '#f0c23c', 4)
  },
  panes: (p) => {
    for (const y of [26, 8, -10]) p.path(`M-40 ${y} q0 -12 14 -12 h52 q14 0 14 12 t-14 12 h-52 q-14 0 -14 -12 Z`, '#dca25a')
    p.path('M-30 -22 q30 -12 60 0 q6 14 -4 20 q-4 16 -11 2 q-24 6 -32 -2 q-6 14 -11 0 q-8 -8 -2 -20 Z', '#a8602c').path('M-10 -34 h20 v14 h-20 Z', '#f6dc7a')
  },
  cohete: (p) => p.path('M-14 26 L-34 40 L-24 8 Z M14 26 L34 40 L24 8 Z', '#c2453c').path('M0 -50 Q30 -20 20 30 H-20 Q-30 -20 0 -50 Z', '#fff4dc').oval(0, -10, 10, 10, '#4fa3a8').path('M-11 32 H11 Q8 50 0 54 Q-8 50 -11 32 Z', '#f0a03c'),
  micro: (p) => p.path('M8 4 L36 46 L24 50 L-6 14 Z', '#4a4643').oval(-12, -18, 27, 27, '#c9ccca').path('M-34 -30 L10 2 M-22 -42 L14 -14 M-38 -10 L-8 8 M4 -40 L-32 6 M14 -26 L-16 8', null, 3.5),
  tazon: (p) => {
    p.path('M14 -12 L44 -50 M22 -10 L52 -44', null, 6).path('M-44 -6 H44 Q42 30 16 40 H-16 Q-42 30 -44 -6 Z', '#c2453c').oval(0, -7, 44, 11, '#f0c98a')
    p.path('M-32 -8 q8 -9 16 0 t16 0 t16 0 t14 0', null, 3.5).oval(-14, -13, 11, 7, '#fff4dc', 4).oval(-14, -13, 5, 3.5, '#f0a03c', 0).path('M-30 14 h60', '#fff4dc', 0).path('M-34 12 l8 8 l8 -8 l8 8 l8 -8 l8 8 l8 -8 l8 8 l8 -8', null, 4)
  },
  pesa: (p) => p.path('M-30 0 H30', null, 14).path('M-30 0 H30', '#c9ccca', 6).path('M-42 -26 h14 v52 h-14 Z M42 -26 h-14 v52 h14 Z', '#4a4643').path('M-52 -15 h10 v30 h-10 Z M52 -15 h-10 v30 h10 Z', '#c2453c'),
  moneda: (p) => p.oval(0, 0, 42, 42, '#e0a93a').oval(0, 0, 31, 31, '#f6d06a', 4).path('M-10 -18 L-22 0 L-10 18 M10 -18 L22 0 L10 18', null, 7),
  bombillo: (p) => p.path('M-14 22 Q-34 6 -30 -16 Q-24 -44 0 -44 Q24 -44 30 -16 Q34 6 14 22 Z', '#f6dc7a').path('M-10 -8 L-4 4 L4 -8 L10 4 V20 M-10 -8 V20', null, 4).path('M-14 24 H14 V38 Q0 50 -14 38 Z', '#8d8a86').path('M-13 31 H13', null, 4),
  estrella: (p) => p.path('M0 -48 L13 -16 L48 -14 L21 8 L30 42 L0 23 L-30 42 L-21 8 L-48 -14 L-13 -16 Z', '#f0c23c').oval(-9, 2, 4, 6, INK, 0).oval(9, 2, 4, 6, INK, 0),
  sushi: (p) => p.path('M-40 2 q0 -10 12 -10 h56 q12 0 12 10 v18 q0 12 -14 12 h-52 q-14 0 -14 -12 Z', '#fffaf0').path('M-46 -4 q4 -28 40 -28 h20 q30 2 34 24 q2 10 -10 8 h-72 q-12 2 -12 -4 Z', '#e07b52').path('M-26 -28 l-8 20 M-4 -32 l-8 24 M18 -32 l-8 24', '#f8cdb0', 5).path('M-8 -34 h16 v67 h-16 Z', '#2c4a3a'),
  caja: (p) => p.path('M-40 -14 L0 -2 V46 L-40 32 Z', '#c99f6a').path('M40 -14 L0 -2 V46 L40 32 Z', '#a8803f').path('M-40 -14 L-52 -32 L-10 -20 L0 -2 Z M40 -14 L52 -32 L10 -20 L0 -2 Z', '#dcb886').path('M-24 -26 v-18 h22 v26 M4 -24 l6 -22 l20 6 l-4 16', '#fff4dc', 4),
  rollo: (p) => {
    p.oval(0, 0, 42, 42, '#4a4643')
    for (let i = 0; i < 5; i++) p.oval(Math.cos(i * 1.257 - 1.57) * 24, Math.sin(i * 1.257 - 1.57) * 24, 9.5, 9.5, '#fff4dc', 4)
    p.oval(0, 0, 6, 6, '#c2453c', 4).path('M20 40 q20 12 34 -4', null, 7)
  },
  servidor: (p) => {
    for (const y of [-42, -13, 16]) p.path(`M-38 ${y} h76 v25 h-76 Z`, '#59656e').oval(-26, y + 12, 4.5, 4.5, '#94c79a', 0).oval(-12, y + 12, 4.5, 4.5, '#f0c23c', 0).path(`M6 ${y + 12} h24`, null, 5)
  },
  cerveza: (p) => p.path('M24 -14 h12 q12 0 12 14 v12 q0 14 -14 14 h-10', null, 11).path('M24 -14 h12 q12 0 12 14 v12 q0 14 -14 14 h-10', '#fff4dc', 4).path('M-32 -22 H26 V44 H-32 Z', '#e0a93a').path('M-16 -6 V30 M-2 -6 V30 M12 -6 V30', null, 5).path('M-40 -22 q-4 -16 14 -16 q8 -14 22 -6 q16 -10 24 6 q18 2 12 18 q-6 8 -14 2 q-6 14 -14 2 q-8 8 -16 0 q-12 10 -28 -6 Z', '#fffaf0'),
  frasco: (p) => p.path('M-9 -28 h18 v12 h-18 Z', '#8d8a86').path('M-12 -48 h24 v20 h-24 Z', '#c2453c').path('M-34 -16 H34 Q40 -14 38 -6 L34 44 H-34 L-38 -6 Q-40 -14 -34 -16 Z', '#a9d0cf').path('M-34 10 H34 L32 40 H-32 Z', '#e0a93a', 0).path('M-18 -4 h36 v24 h-36 Z', '#fff4dc', 4).path('M20 -42 q14 -8 26 0 M22 -34 q12 0 22 8', null, 4),
  raqueta: (p) => p.path('M8 14 L34 48 L46 38 L20 6 Z', '#c99f6a').oval(-10, -12, 33, 33, '#c2453c').path('M14 16 L22 8', null, 6).oval(38, -34, 11, 11, '#fff4dc'),
  reloj: (p) => {
    p.oval(0, 0, 44, 44, '#fff4dc').path('M0 0 V-27 M0 0 L18 11', null, 7).oval(0, 0, 5, 5, '#c2453c', 0)
    for (let i = 0; i < 12; i++) p.oval(Math.sin(i * 0.524) * 35, Math.cos(i * 0.524) * 35, 2.6, 2.6, INK, 0)
  },
  vuelta: (p) => p.path('M-20 -26 H8 Q40 -26 40 6 T8 38 H-24', null, 24).path('M-20 -26 H8 Q40 -26 40 6 T8 38 H-24', '#4fa3a8', 13).path('M-18 -50 V-2 L-48 -26 Z', '#4fa3a8'),
  corazon: (p) => p.path('M0 42 C-70 -8 -34 -58 0 -20 C34 -58 70 -8 0 42 Z', '#c2453c').path('M-26 -26 q-10 6 -8 18', '#fff', 0).path('M-28 -22 q-9 6 -6 18', '#f3b8a8', 6),
  cara: (p) => p.oval(0, 0, 43, 43, '#f0c23c').oval(-15, -10, 5, 8, INK, 0).oval(15, -10, 5, 8, INK, 0).path('M-25 8 H25 Q20 32 0 32 Q-20 32 -25 8 Z', '#fff').path('M-12 9 V29 M0 9 V31 M12 9 V29', null, 3),
  banano: (p) => p.path('M-34 -38 Q-40 34 38 34 Q50 32 46 22 Q-4 22 -20 -40 Q-28 -48 -34 -38 Z', '#f0c23c').path('M-26 -30 Q-20 20 38 28', null, 3.5).path('M-36 -40 l2 -9 h9 l5 9 Z', '#6b5030', 4),
  ojo: (p) => p.path('M-50 0 Q0 -46 50 0 Q0 46 -50 0 Z', '#fffaf0').oval(0, 0, 20, 20, '#4fa3a8').oval(0, 0, 9, 9, INK, 0).oval(7, -7, 4.5, 4.5, '#fff', 0).path('M-34 -26 l-8 -11 M-12 -36 l-4 -13 M12 -36 l4 -13 M34 -26 l8 -11', null, 5),
  sobre: (p) => p.path('M-46 -30 H46 V32 H-46 Z', '#fffaf0').path('M-46 -30 L0 8 L46 -30', null, 6).path('M-46 32 L-14 0 M46 32 L14 0', null, 4).oval(38, -28, 14, 14, '#c2453c', 5),
  mano: (p) => p.path('M-30 -44 H30 L46 -28 V28 L30 44 H-30 L-46 28 V-28 Z', '#c2453c').path('M-17 26 L-24 -2 Q-22 -12 -14 -4 V-24 Q-8 -32 -3 -24 V-28 Q3 -36 8 -28 V-22 Q14 -28 18 -20 V14 Q16 30 0 32 Q-12 32 -17 26 Z', '#fff4dc', 5),
  galleta: (p) => {
    p.path('M10 -42 Q-40 -46 -42 4 Q-36 44 6 42 Q44 38 42 2 Q30 6 26 -8 Q10 -6 12 -22 Q2 -30 10 -42 Z', '#d6a260')
    for (const [x, y, r] of [[-20, -14, 7], [-14, 16, 8], [12, 18, 7], [-2, -2, 5], [-30, 6, 4]]) p.oval(x, y, r, r, '#5a3824', 3)
  },
  boton: (p) => p.path('M-44 6 H44 V30 Q0 52 -44 30 Z', '#59656e').oval(0, 6, 44, 17, '#7d8a93').path('M-29 0 V-16 Q0 -38 29 -16 V0 Q0 18 -29 0 Z', '#c2453c').oval(0, -16, 29, 11, '#e0675a', 5),
  mascara: (p) => p.path('M-44 -34 Q-16 -22 10 -34 Q14 24 -16 36 Q-46 24 -44 -34 Z', '#fff4dc').path('M-32 -12 q6 -8 12 0 M-10 -12 q6 -8 12 0 M-30 8 q12 18 26 0', null, 5).path('M12 -18 Q32 -10 50 -20 Q54 30 28 44 Q10 38 6 24', '#e0a93a').path('M22 6 q6 5 10 0 M38 4 q5 4 9 0 M22 30 q9 -13 18 -3', null, 4),
}

class Pen {
  constructor(private readonly ctx: Ctx) {}

  path(d: string, fill: string | null, line = 6) {
    const { ctx } = this, path = new Path2D(d)
    ctx.lineJoin = ctx.lineCap = 'round'
    if (!fill || line === 0 || /^M[^Z]*$/.test(d)) {
      if (fill && line === 0 && /Z/.test(d)) {
        ctx.fillStyle = fill
        ctx.fill(path)
      } else {
        ctx.strokeStyle = fill ?? INK
        ctx.lineWidth = line || 5
        ctx.stroke(path)
      }
      return this
    }
    ctx.lineWidth = line
    ctx.strokeStyle = INK
    ctx.fillStyle = fill
    ctx.fill(path)
    ctx.stroke(path)
    return this
  }

  oval(x: number, y: number, rx: number, ry: number, fill: string, line = 6) {
    const { ctx } = this
    ctx.beginPath()
    ctx.ellipse(x, y, rx, ry, 0, 0, 7)
    ctx.fillStyle = fill
    ctx.fill()
    if (line) {
      ctx.lineWidth = line
      ctx.strokeStyle = INK
      ctx.stroke()
    }
    return this
  }
}

export function icon(ctx: Ctx, name: Icon, x: number, y: number, size: number, tilt = 0) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(tilt)
  ctx.scale(size / 104, size / 104)
  ctx.shadowColor = '#fff4dc'
  for (const [dx, dy] of [[4, 0], [-4, 0], [0, 4], [0, -4]]) {
    ctx.shadowOffsetX = (dx * size) / 104
    ctx.shadowOffsetY = (dy * size) / 104
    ICONS[name](new Pen(ctx))
  }
  ctx.shadowColor = 'transparent'
  ICONS[name](new Pen(ctx))
  ctx.restore()
}

export function dots(ctx: Ctx, w: number, h: number, color: string, tone: (u: number, v: number) => number, step = 11) {
  ctx.fillStyle = color
  ctx.beginPath()
  for (let j = 0, y = 0; y < h + step; y += step * 0.86, j++) for (let x = (j % 2) * step * 0.5; x < w + step; x += step) {
    const r = Math.sqrt(Math.max(0, Math.min(1, tone(x / w, y / h)))) * step * 0.56
    if (r < 0.7) continue
    ctx.moveTo(x + r, y)
    ctx.arc(x, y, r, 0, 6.3)
  }
  ctx.fill()
}

let scratch: [HTMLCanvasElement, HTMLCanvasElement] | undefined
interface Lettering { font: Font; size: number; fill: number; side: number; depth?: number; tilt?: number; jump?: number; edge?: number }

export function lettering(ctx: Ctx, text: string, x: number, y: number, { font, size, fill, side, depth = 0.13, tilt = 0, jump = 0, edge = 0.15 }: Lettering) {
  ctx.save()
  ctx.font = `${size}px ${font}`
  ctx.textBaseline = 'middle'
  ctx.textAlign = 'left'
  ctx.lineJoin = 'round'
  const script = font === 'Lobster', glyphs = script ? [text] : [...text], widths = glyphs.map((g) => ctx.measureText(g).width + (script ? 0 : size * 0.02)), total = widths.reduce((a, b) => a + b, 0)
  ctx.translate(x, y)
  ctx.rotate(tilt)
  const spots: [string, number, number, number][] = []
  let at = -total / 2
  glyphs.forEach((g, i) => {
    spots.push([g, at, jump ? Math.sin(i * 2.3 + text.length) * jump * size : 0, jump ? Math.sin(i * 1.7 + 1) * jump * 0.9 : 0])
    at += widths[i]
  })
  const each = (c: Ctx, paint: (g: string) => void, dx = 0, dy = 0) => spots.forEach(([g, gx, gy, turn], i) => {
    c.save()
    c.translate(gx + widths[i] / 2 + dx, gy + dy)
    c.rotate(turn)
    c.translate(-widths[i] / 2, 0)
    paint(g)
    c.restore()
  })
  const steps = Math.max(2, Math.round(size * depth / 2)), dx = size * depth * 0.7, dy = size * depth
  // Trazar el borde es lo más caro del dibujo: se traza una vez y se estampa corrido.
  const [rim, face] = (scratch ??= [document.createElement('canvas'), document.createElement('canvas')]), rw = Math.ceil(total + size * 0.8), rh = Math.ceil(size * 2)
  rim.width = rw
  rim.height = rh
  const c = rim.getContext('2d')!
  c.font = ctx.font
  c.textBaseline = 'middle'
  c.lineJoin = 'round'
  c.strokeStyle = INK
  c.lineWidth = size * edge
  c.translate(rw / 2, rh / 2)
  each(c, (g) => c.strokeText(g, 0, 0))
  for (const k of [0, 0.5, 1]) ctx.drawImage(rim, dx * k - rw / 2, dy * k - rh / 2)
  ctx.fillStyle = css(side)
  for (let i = steps; i > 0; i--) each(ctx, (g) => ctx.fillText(g, 0, 0), (dx * i) / steps, (dy * i) / steps)
  ctx.strokeStyle = INK
  ctx.lineWidth = size * edge * 0.42
  each(ctx, (g) => ctx.strokeText(g, 0, 0))
  const pad = size * 0.3, w = Math.ceil(total + pad * 2), h = Math.ceil(size * 1.7)
  face.width = w
  face.height = h
  const f = face.getContext('2d')!
  f.font = ctx.font
  f.textBaseline = 'middle'
  f.fillStyle = css(fill)
  f.translate(pad + total / 2, h / 2)
  each(f, (g) => f.fillText(g, 0, 0))
  f.setTransform(1, 0, 0, 1, 0, 0)
  f.globalCompositeOperation = 'source-atop'
  dots(f, w, h, css(mixHex(fill, side, 0.5)), (_u, v) => (v - 0.44) * 2.1, Math.max(5, size * 0.085))
  f.fillStyle = 'rgba(255, 255, 255, 0.5)'
  f.fillRect(0, h * 0.27, w, h * 0.055)
  ctx.drawImage(face, -total / 2 - pad, -h / 2)
  ctx.restore()
}

function widest(ctx: Ctx, rows: string[], font: Font, w: number, h: number) {
  let size = h / rows.length
  ctx.font = `${size}px ${font}`
  size *= Math.min(1, w / Math.max(...rows.map((r) => ctx.measureText(r).width)))
  return size
}

function wear(ctx: Ctx, w: number, h: number, rng: Random, strength = 1) {
  ctx.save()
  for (let i = 0; i < 16 * strength; i++) {
    const x = rng.chance(0.6) ? rng.pick([0, w]) + rng.range(-28, 28) : rng.range(0, w), y = rng.pick([0, h]) + rng.range(-12, 12)
    ctx.fillStyle = `rgba(110, 62, 32, ${rng.range(0.08, 0.26)})`
    ctx.beginPath()
    ctx.ellipse(x, y, rng.range(5, 26), rng.range(4, 15), rng.range(0, 3), 0, 7)
    ctx.fill()
  }
  for (let i = 0; i < 7 * strength; i++) {
    const x = rng.range(10, w - 10), y = rng.range(0, h * 0.4), l = rng.range(h * 0.12, h * 0.5)
    ctx.fillStyle = `rgba(27, 22, 20, ${rng.range(0.04, 0.12)})`
    ctx.fillRect(x, y, rng.range(1.5, 5), l)
  }
  ctx.strokeStyle = 'rgba(255, 246, 226, 0.34)'
  ctx.lineWidth = 1.6
  for (let i = 0; i < 9 * strength; i++) {
    const x = rng.range(0, w), y = rng.range(0, h), a = rng.range(-0.6, 0.6), l = rng.range(10, 44)
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l)
    ctx.stroke()
  }
  ctx.restore()
}

function frame(ctx: Ctx, w: number, h: number, color: number, bulbs: boolean) {
  const m = Math.min(w, h) * 0.055
  ctx.lineJoin = 'miter'
  ctx.strokeStyle = css(shade(color, -0.45))
  ctx.lineWidth = m * 1.7
  ctx.strokeRect(m * 0.85, m * 0.85, w - m * 1.7, h - m * 1.7)
  ctx.strokeStyle = css(CREAM)
  ctx.lineWidth = m * 0.32
  ctx.strokeRect(m * 2.1, m * 2.1, w - m * 4.2, h - m * 4.2)
  const along = (gap: number, paint: (x: number, y: number) => void) => {
    const nx = Math.max(2, Math.round((w - m * 1.7) / gap)), ny = Math.max(1, Math.round((h - m * 1.7) / gap))
    for (let i = 0; i <= nx; i++) for (const y of [m * 0.85, h - m * 0.85]) paint(m * 0.85 + ((w - m * 1.7) * i) / nx, y)
    for (let i = 1; i < ny; i++) for (const x of [m * 0.85, w - m * 0.85]) paint(x, m * 0.85 + ((h - m * 1.7) * i) / ny)
  }
  if (bulbs) along(m * 3, (x, y) => {
    ctx.fillStyle = INK
    ctx.beginPath(); ctx.arc(x, y, m * 0.74, 0, 7); ctx.fill()
    ctx.fillStyle = '#ffe9a6'
    ctx.beginPath(); ctx.arc(x, y, m * 0.54, 0, 7); ctx.fill()
    ctx.fillStyle = '#fff'
    ctx.beginPath(); ctx.arc(x - m * 0.16, y - m * 0.18, m * 0.18, 0, 7); ctx.fill()
  })
  else for (const [x, y] of [[m * 3.3, m * 3.3], [w - m * 3.3, m * 3.3], [m * 3.3, h - m * 3.3], [w - m * 3.3, h - m * 3.3]]) {
    ctx.fillStyle = INK
    ctx.beginPath(); ctx.arc(x, y, m * 0.55, 0, 7); ctx.fill()
    ctx.fillStyle = '#d9d2c2'
    ctx.beginPath(); ctx.arc(x - m * 0.08, y - m * 0.1, m * 0.36, 0, 7); ctx.fill()
  }
}

export function backdrop(ctx: Ctx, w: number, h: number, look: SignSpec['look'], color: number, x: number, y: number) {
  ctx.fillStyle = css(color)
  ctx.fillRect(0, 0, w, h)
  if (look === 'rayos') {
    ctx.fillStyle = css(shade(color, 0.16))
    for (let i = 0; i < 18; i += 2) {
      const a = (i / 18) * 6.283, b = ((i + 1) / 18) * 6.283, r = w + h
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r)
      ctx.lineTo(x + Math.cos(b) * r, y + Math.sin(b) * r)
      ctx.fill()
    }
  }
  if (look === 'franjas') {
    ctx.fillStyle = css(shade(color, -0.14))
    for (let i = -h; i < w; i += 46) {
      ctx.beginPath()
      ctx.moveTo(i, h)
      ctx.lineTo(i + h, 0)
      ctx.lineTo(i + h + 22, 0)
      ctx.lineTo(i + 22, h)
      ctx.fill()
    }
  }
  if (look === 'esmalte') {
    ctx.fillStyle = css(shade(color, -0.32))
    ctx.fillRect(0, h * 0.7, w, h * 0.3)
  }
  dots(ctx, w, h, css(shade(color, -0.3)), (u, v) => (v - 0.5) * 0.7 + Math.abs(u - 0.5) * 0.35 - 0.05, 12)
}

const contrast = (color: number) => {
  const [r, g, b] = [color >> 16, (color >> 8) & 255, color & 255]
  return r * 0.3 + g * 0.59 + b * 0.11 > 150
}

export function paintSign(ctx: Ctx, spec: SignSpec, w: number, h: number, color: number, accent: number, seed: number) {
  const rng = createRandom(seed), light = contrast(color), m = Math.min(w, h) * 0.055, art = h * 0.72, tilt = rng.range(-0.05, 0.02)
  const left = m * 3 + art * 0.52, mid = m * 3 + art + (w - m * 6 - art) / 2, room = w - m * 7 - art
  backdrop(ctx, w, h, spec.look, color, left, h * 0.5)
  ctx.fillStyle = 'rgba(27, 22, 20, 0.22)'
  ctx.beginPath(); ctx.arc(left + 6, h * 0.5 + 8, art * 0.53, 0, 7); ctx.fill()
  ctx.fillStyle = css(accent)
  ctx.strokeStyle = INK
  ctx.lineWidth = 5
  ctx.beginPath(); ctx.arc(left, h * 0.5, art * 0.52, 0, 7); ctx.fill(); ctx.stroke()
  icon(ctx, spec.icon, left, h * 0.5, art * 0.84, -0.1)
  const size = widest(ctx, [spec.text], spec.font, room * 0.9, h * 0.6)
  lettering(ctx, spec.text, mid, h * 0.4, { font: spec.font, size, fill: light ? 0xc2453c : CREAM, side: light ? 0x5d2420 : shade(color, -0.62), tilt, jump: spec.font === '"Luckiest Guy"' ? 0.05 : 0 })
  const y = h * 0.79, tag = Math.min(h * 0.135, 34)
  ctx.font = `700 ${tag}px "Comic Neue"`
  const fit = Math.min(1, (room * 0.88) / ctx.measureText(spec.tag).width), half = (ctx.measureText(spec.tag).width * fit) / 2 + tag * 0.8
  ctx.fillStyle = css(accent)
  ctx.beginPath()
  if (spec.look === 'cinta' || spec.look === 'rayos') ctx.moveTo(mid - half - 12, y - tag * 0.72), ctx.lineTo(mid + half + 12, y - tag * 0.72), ctx.lineTo(mid + half, y), ctx.lineTo(mid + half + 12, y + tag * 0.72), ctx.lineTo(mid - half - 12, y + tag * 0.72), ctx.lineTo(mid - half, y)
  else ctx.roundRect(mid - half, y - tag * 0.72, half * 2, tag * 1.44, tag * 0.5)
  ctx.closePath()
  ctx.fill()
  ctx.lineWidth = 4
  ctx.stroke()
  ctx.font = `700 ${tag * fit}px "Comic Neue"`
  ctx.fillStyle = contrast(accent) ? INK : css(CREAM)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(spec.tag, mid, y + 1)
  wear(ctx, w, h, rng)
  frame(ctx, w, h, color, spec.look === 'rayos')
}

export function paintTall(ctx: Ctx, spec: SignSpec, w: number, h: number, color: number, accent: number, seed: number) {
  const rng = createRandom(seed), light = contrast(color), letters = [...spec.text.replace(/\s/g, '')], art = w * 0.72, top = w * 0.94
  backdrop(ctx, w, h, spec.look, color, w / 2, w / 2)
  ctx.fillStyle = css(accent)
  ctx.strokeStyle = INK
  ctx.lineWidth = 4
  ctx.beginPath(); ctx.arc(w / 2, w * 0.51, art * 0.5, 0, 7); ctx.fill(); ctx.stroke()
  icon(ctx, spec.icon, w / 2, w * 0.51, art * 0.8)
  const step = (h - top - w * 0.12) / letters.length, size = Math.min(step * 0.98, w * 0.7)
  letters.forEach((l, i) => lettering(ctx, l, w / 2 - size * 0.04, top + step * (i + 0.5), { font: spec.font === 'Lobster' ? 'Righteous' : spec.font, size, fill: light ? 0xc2453c : CREAM, side: light ? 0x5d2420 : shade(color, -0.62) }))
  wear(ctx, w, h, rng, 0.7)
  frame(ctx, w, h, color, spec.look === 'rayos')
}

export function paintPoster(ctx: Ctx, spec: PosterSpec, w: number, h: number, color: number, accent: number, index: number) {
  const rng = createRandom(index * 7 + 3), light = contrast(color), art = h * 0.4, font: Font = (['"Luckiest Guy"', '"Alfa Slab One"', 'Bangers'] as const)[index % 3]
  backdrop(ctx, w, h, index % 2 ? 'franjas' : 'rayos', color, w / 2, h * 0.3)
  ctx.fillStyle = css(accent)
  ctx.beginPath(); ctx.arc(w / 2, h * 0.29, art * 0.52, 0, 7); ctx.fill()
  ctx.lineWidth = 4
  ctx.strokeStyle = INK
  ctx.stroke()
  icon(ctx, spec.icon, w / 2, h * 0.29, art * 0.84, rng.range(-0.16, 0.16))
  const { size, rows } = fitText(ctx, spec.text, w * 0.84, h * 0.3, font, 74)
  rows.forEach((row, i) => lettering(ctx, row, w / 2, h * 0.68 + (i - (rows.length - 1) / 2) * size * 0.98, { font, size, fill: light ? 0xc2453c : CREAM, side: light ? 0x5d2420 : shade(color, -0.6), tilt: -0.025, depth: 0.1 }))
  ctx.fillStyle = INK
  ctx.fillRect(0, h * 0.875, w, h * 0.125)
  ctx.fillStyle = css(CREAM)
  ctx.font = `700 ${h * 0.062}px "Comic Neue"`
  const wide = ctx.measureText(spec.note).width
  if (wide > w * 0.9) ctx.font = `700 ${(h * 0.062 * w * 0.9) / wide}px "Comic Neue"`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(spec.note, w / 2, h * 0.94)
  ctx.fillStyle = 'rgba(255, 244, 214, 0.75)'
  for (const [x, y, a] of [[14, 14, -0.8], [w - 14, 14, 0.8]]) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(a)
    ctx.fillRect(-26, -9, 52, 18)
    ctx.restore()
  }
  ctx.fillStyle = 'rgba(27, 22, 20, 0.09)'
  ctx.fillRect(0, h * 0.5, w, 3)
}

export function paintBoard(ctx: Ctx, text: string, note: string, w: number, h: number, color: number, fill: number, name: Icon | null, font: Font = 'Bangers') {
  backdrop(ctx, w, h, 'rayos', color, name ? h * 0.42 : w / 2, h * 0.42)
  const art = name ? h * 0.56 : 0, x0 = name ? art * 1.08 : 0, mid = x0 + (w - x0) / 2
  if (name) icon(ctx, name, art * 0.66, h * 0.42, art, -0.08)
  const { size, rows } = fitText(ctx, text, (w - x0) * 0.86, h * 0.58, font)
  rows.forEach((row, i) => lettering(ctx, row, mid, h * 0.4 + (i - (rows.length - 1) / 2) * size, { font, size, fill, side: shade(color, -0.65), tilt: -0.02 }))
  ctx.fillStyle = 'rgba(27, 22, 20, 0.55)'
  ctx.fillRect(0, h * 0.78, w, h * 0.22)
  ctx.fillStyle = css(CREAM)
  ctx.font = `700 ${h * 0.12}px "Comic Neue"`
  const wide = ctx.measureText(note).width
  if (wide > w * 0.92) ctx.font = `700 ${(h * 0.12 * w * 0.92) / wide}px "Comic Neue"`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(note, w / 2, h * 0.89)
}

export function paintError(ctx: Ctx, text: string, w: number, h: number, bar: number) {
  ctx.fillStyle = '#ece4d4'
  ctx.fillRect(0, 0, w, h)
  dots(ctx, w, h, 'rgba(120, 104, 84, 0.35)', (u, v) => (u + v) * 0.5 - 0.62, 11)
  ctx.fillStyle = css(bar)
  ctx.fillRect(0, 0, w, 50)
  ctx.fillStyle = css(shade(bar, 0.2))
  ctx.fillRect(0, 0, w, 9)
  ctx.fillStyle = '#fff4dc'
  ctx.font = '700 27px "Comic Neue"'
  ctx.textAlign = 'left'
  ctx.textBaseline = 'middle'
  ctx.fillText('producción.exe', 12, 28)
  ctx.strokeStyle = INK
  ctx.lineWidth = 5
  ctx.lineCap = 'round'
  for (const [i, x] of [w - 74, w - 34].entries()) {
    ctx.fillStyle = i ? '#d0453a' : '#ece4d4'
    ctx.beginPath(); ctx.roundRect(x - 15, 11, 30, 29, 5); ctx.fill(); ctx.stroke()
    ctx.beginPath()
    if (i) ctx.moveTo(x - 6, 19), ctx.lineTo(x + 6, 32), ctx.moveTo(x + 6, 19), ctx.lineTo(x - 6, 32)
    else ctx.moveTo(x - 7, 32), ctx.lineTo(x + 7, 32)
    ctx.stroke()
  }
  ctx.fillRect(0, 50, w, 4)
  const { size } = fitText(ctx, text, w * 0.86, 84, '"Luckiest Guy"', 78)
  lettering(ctx, text, w / 2, 112, { font: '"Luckiest Guy"', size, fill: 0xe0574a, side: 0x5d2420, tilt: -0.03, jump: 0.04 })
  for (const [x, label] of [[w * 0.29, 'Aceptar'], [w * 0.71, 'Aceptar']] as const) {
    ctx.fillStyle = '#fffaf0'
    ctx.lineWidth = 4
    ctx.beginPath(); ctx.roundRect(x - 62, 172, 124, 46, 8); ctx.fill(); ctx.stroke()
    ctx.fillStyle = INK
    ctx.font = '700 27px "Comic Neue"'
    ctx.textAlign = 'center'
    ctx.fillText(label, x, 196)
  }
}

const NOTES = [0xf0c23c, 0xe58f86, 0x8fc7cf, 0x94c79a, 0xecae66]

export function paintKanban(ctx: Ctx, w: number, h: number) {
  const rng = createRandom(11), column = w / 3, title = h * 0.17
  ctx.fillStyle = '#f6f1e4'
  ctx.fillRect(0, 0, w, h)
  ;['POR HACER', 'HACIENDO', 'HECHO'].forEach((text, i) => {
    const color = [0xc2453c, 0x3f7f9a, 0x3f8a62][i]
    ctx.fillStyle = css(color)
    ctx.fillRect(i * column, 0, column, title * 1.5)
    dots(ctx, w, title * 1.5, 'rgba(27, 22, 20, 0.05)', (_u, v) => v - 0.3, 9)
    ctx.font = `${title}px "Luckiest Guy"`
    const size = title * Math.min(1, (column * 0.82) / ctx.measureText(text).width)
    lettering(ctx, text, (i + 0.5) * column, title * 0.74, { font: '"Luckiest Guy"', size, fill: CREAM, side: shade(color, -0.6), depth: 0.1 })
    if (i) {
      ctx.fillStyle = INK
      ctx.fillRect(i * column - w * 0.004, 0, w * 0.008, h)
    }
  })
  const nw = column * 0.2, nh = h * 0.2
  const note = (x: number, y: number, color: number) => {
    ctx.save()
    ctx.translate(x + nw / 2, y + nh / 2)
    ctx.rotate(rng.range(-0.13, 0.13))
    ctx.fillStyle = 'rgba(27, 22, 20, 0.25)'
    ctx.fillRect(-nw / 2 + 3, -nh / 2 + 4, nw, nh)
    ctx.fillStyle = css(color)
    ctx.fillRect(-nw / 2, -nh / 2, nw, nh)
    ctx.fillStyle = css(shade(color, -0.25))
    ctx.fillRect(-nw / 2, -nh / 2, nw, nh * 0.18)
    ctx.fillStyle = 'rgba(27, 22, 20, 0.6)'
    for (let k = 0; k < 3; k++) ctx.fillRect(-nw * 0.36, -nh * 0.16 + k * nh * 0.2, nw * rng.range(0.4, 0.72), Math.max(2, nh * 0.055))
    ctx.restore()
  }
  for (let i = 0; i < 12; i++) note(column * 0.04 + (i % 4) * column * 0.235, title * 1.7 + Math.floor(i / 4) * nh * 1.16, NOTES[(i * 3) % 5])
  note(column * 1.38, title * 2.2, NOTES[0])
  ctx.strokeStyle = 'rgba(27, 22, 20, 0.45)'
  ctx.lineWidth = Math.max(2, h * 0.014)
  ctx.beginPath()
  ctx.moveTo(column * 2.5, h * 0.52); ctx.lineTo(column * 2.72, h * 0.34); ctx.moveTo(column * 2.5, h * 0.52); ctx.lineTo(column * 2.86, h * 0.62); ctx.moveTo(column * 2.5, h * 0.52); ctx.lineTo(column * 2.44, h * 0.84)
  for (const r of [0.09, 0.17, 0.25]) ctx.moveTo(column * 2.5 + h * r, h * 0.52), ctx.arc(column * 2.5, h * 0.52, h * r, 0, 6.3)
  ctx.stroke()
}

export function paintBurst(ctx: Ctx, text: string, w: number, h: number, fill: number, burst: number) {
  const star = (points: number, grow: number, deep: number, seed: number) => {
    ctx.beginPath()
    for (let i = 0; i < points * 2; i++) {
      const a = (i / (points * 2)) * Math.PI * 2 + seed * 0.1, k = i % 2 ? deep : 0.86 + 0.13 * Math.sin(i * seed * 1.7)
      ctx.lineTo(Math.cos(a) * w * 0.5 * k * grow, Math.sin(a) * h * 0.5 * k * grow)
    }
    ctx.closePath()
  }
  const n = 12 + Math.round(text.length * 0.9), seed = text.length * 1.3 + text.charCodeAt(2) * 0.1, pale = contrast(burst) ? 0xc2453c : 0xf0c23c
  ctx.save()
  ctx.translate(w / 2, h / 2)
  ctx.rotate(-0.05)
  ctx.lineJoin = 'round'
  ctx.strokeStyle = INK
  star(n, 0.98, 0.6, seed)
  ctx.lineWidth = 11
  ctx.stroke()
  ctx.fillStyle = css(pale)
  ctx.fill()
  star(n - 2, 0.85, 0.72, seed + 2)
  ctx.lineWidth = 7
  ctx.stroke()
  ctx.fillStyle = css(burst)
  ctx.fill()
  ctx.save()
  ctx.clip()
  ctx.translate(-w / 2, -h / 2)
  dots(ctx, w, h, css(shade(burst, 0.34)), (u, v) => 0.62 - Math.hypot(u - 0.5, (v - 0.5) * 0.9) * 2.1, 11)
  dots(ctx, w, h, css(shade(burst, -0.32)), (u, v) => Math.hypot(u - 0.5, (v - 0.5) * 0.9) * 2.2 - 0.5, 11)
  ctx.restore()
  const font: Font = '"Luckiest Guy"', size = widest(ctx, [text], font, w * 0.64, h * 0.52)
  lettering(ctx, text, -size * 0.04, size * 0.02, { font, size, fill, side: contrast(fill) ? shade(burst, -0.62) : shade(fill, -0.55), jump: 0.07, depth: 0.14, edge: 0.19 })
  ctx.restore()
}

export type InsetName = 'antes' | 'cinco' | 'final' | 'verde' | 'alarma'
export const INSETS: InsetName[] = ['antes', 'cinco', 'final', 'verde', 'alarma']

function dial(ctx: Ctx, x: number, y: number, r: number, hour: number, minute: number) {
  const pen = new Pen(ctx)
  ctx.save()
  ctx.translate(x, y)
  pen.oval(7, 9, r, r, 'rgba(27, 22, 20, 0.3)', 0).oval(0, 0, r, r, '#fff8e8', 9)
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * 6.2832, big = i % 5 === 0
    ctx.lineWidth = big ? 6 : 2
    ctx.strokeStyle = INK
    ctx.beginPath()
    ctx.moveTo(Math.sin(a) * r * 0.88, Math.cos(a) * r * 0.88)
    ctx.lineTo(Math.sin(a) * r * (big ? 0.72 : 0.82), Math.cos(a) * r * (big ? 0.72 : 0.82))
    ctx.stroke()
  }
  const hand = (turn: number, long: number, wide: number, color: string) => {
    const a = turn * 6.2832
    ctx.strokeStyle = color
    ctx.lineWidth = wide
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(-Math.sin(a) * r * 0.14, Math.cos(a) * r * 0.14)
    ctx.lineTo(Math.sin(a) * r * long, -Math.cos(a) * r * long)
    ctx.stroke()
  }
  hand((hour + minute / 60) / 12, 0.46, 13, INK)
  hand(minute / 60, 0.68, 9, INK)
  hand(0.42, 0.72, 4, '#c8443a')
  pen.oval(0, 0, r * 0.07, r * 0.07, '#c8443a', 4)
  ctx.restore()
}

export function paintInset(ctx: Ctx, name: InsetName, w: number, h: number) {
  const m = 13, top = { antes: 0x3d7f8a, cinco: 0xd9952f, final: 0x35597a, verde: 0x3f8a62, alarma: 0xb9372c }[name]
  ctx.fillStyle = INK
  ctx.fillRect(0, 0, w, h)
  ctx.fillStyle = '#fffaf0'
  ctx.fillRect(5, 5, w - 10, h - 10)
  ctx.save()
  ctx.beginPath()
  ctx.rect(m + 5, m + 5, w - 2 * m - 10, h - 2 * m - 10)
  ctx.clip()
  backdrop(ctx, w, h, 'rayos', top, w / 2, h * 0.46)
  const title = (text: string, y: number, size: number, fill: number, font: Font = '"Luckiest Guy"') => {
    ctx.font = `${size}px ${font}`
    const k = Math.min(1, (w * 0.82) / ctx.measureText(text).width)
    lettering(ctx, text, w / 2 - 3, y, { font, size: size * k, fill, side: shade(top, -0.65), tilt: -0.03, jump: 0.04 })
  }
  if (name === 'antes' || name === 'cinco') {
    dial(ctx, w / 2, h * 0.42, h * 0.31, name === 'antes' ? 4 : 5, name === 'antes' ? 58 : 0)
    title(name === 'antes' ? 'FALTAN 2 MINUTOS' : '¡LAS CINCO!', h * 0.84, name === 'antes' ? 40 : 60, 0xfff4dc)
  } else if (name === 'final') {
    title('VERSIÓN FINAL', h * 0.27, 62, 0xfff4dc)
    ctx.fillStyle = INK
    ctx.fillRect(w * 0.12, h * 0.46, w * 0.76, h * 0.17)
    ctx.fillStyle = '#94c79a'
    ctx.fillRect(w * 0.12 + 7, h * 0.46 + 7, w * 0.76 - 14, h * 0.17 - 14)
    ctx.fillStyle = INK
    ctx.font = '34px Bungee'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('100 %', w / 2, h * 0.55)
    title('No se toca más', h * 0.8, 40, 0xf0c23c, 'Lobster')
  } else if (name === 'verde') {
    icon(ctx, 'cohete', w * 0.24, h * 0.42, h * 0.5, 0.3)
    ;['PRUEBAS', 'REVISIÓN', 'DESPLIEGUE'].forEach((t, i) => {
      const y = h * (0.2 + i * 0.2)
      ctx.strokeStyle = INK
      ctx.lineCap = ctx.lineJoin = 'round'
      for (const [line, color] of [[17, INK], [9, '#c9e08a']] as const) {
        ctx.lineWidth = line
        ctx.strokeStyle = color
        ctx.beginPath()
        ctx.moveTo(w * 0.45, y)
        ctx.lineTo(w * 0.48, y + 11)
        ctx.lineTo(w * 0.53, y - 14)
        ctx.stroke()
      }
      ctx.font = '700 28px "Comic Neue"'
      ctx.textAlign = 'left'
      ctx.textBaseline = 'middle'
      ctx.fillStyle = '#fffaf0'
      ctx.fillText(t.charAt(0) + t.slice(1).toLowerCase(), w * 0.57, y)
    })
    title('¡TODO EN VERDE!', h * 0.83, 50, 0xfff4dc)
  } else {
    icon(ctx, 'servidor', w / 2, h * 0.34, h * 0.5, -0.12)
    title('ERROR 500', h * 0.72, 74, 0xf0c23c)
    ctx.font = '700 27px "Comic Neue"'
    ctx.textAlign = 'center'
    ctx.fillStyle = '#fffaf0'
    ctx.fillText('en producción, un domingo', w / 2, h * 0.9)
  }
  ctx.restore()
}

export function paintRibbon(ctx: Ctx, items: string[], w: number, h: number) {
  ctx.fillStyle = '#fffaf0'
  ctx.fillRect(0, 0, w, h)
  dots(ctx, w, h, 'rgba(120, 104, 84, 0.25)', (_u, v) => v - 0.62, 11)
  ctx.fillStyle = INK
  ctx.fillRect(0, 0, w, 5)
  ctx.fillRect(0, h - 5, w, 5)
  const size = h * 0.44
  ctx.font = `${size}px "Luckiest Guy"`
  const widths = items.map((t) => ctx.measureText(t).width + size * (0.02 * t.length + 1.3)), k = Math.min(1, w / widths.reduce((a, b) => a + b, 0))
  let x = 0
  items.forEach((text, i) => {
    lettering(ctx, text, (x + widths[i] / 2) * k, h * 0.5, { font: '"Luckiest Guy"', size: size * k, fill: [0xd0453a, 0x3f7f9a, 0xd9952f, 0x3f8a62][i % 4], side: 0x3a2a26, jump: 0.04, depth: 0.09 })
    x += widths[i]
  })
}
