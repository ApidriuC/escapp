import * as THREE from 'three'
import type { Atlas } from './atlas'
import { css, Prints } from './atlas'
import { mixHex, shade } from './kit'
import { createRandom } from './random'
import { backdrop, dots, icon, lettering, type Icon } from './signage'

export type BubbleLook = 'nube' | 'ficha' | 'alerta'
type Point = [x: number, y: number]

const SCALE = 150, DEEP = 1.5, INK = '#1b1614', CREAM = 0xfff4dc
const ICONS: [RegExp, Icon][] = [
  [/FAMILIA/, 'corazon'], [/ENCUESTA/, 'cara'], [/PAUSA/, 'pesa'], [/KARAOKE/, 'micro'], [/FOTO/, 'estrella'], [/CHIQUITO/, 'boton'], [/HISTORIA/, 'rollo'], [/ALCANCE/, 'vuelta'],
  [/IA/, 'bombillo'], [/CUMPLE/, 'mano'], [/AMBIENTE/, 'servidor'], [/EVIDENCIA/, 'ojo'], [/VIERNES/, 'reloj'], [/CERRAR/, 'bug'],
]

// Recorre un rectángulo en sentido antihorario desde la esquina inferior izquierda.
function around(w: number, h: number, u: number): [x: number, y: number, nx: number, ny: number] {
  let d = u * 2 * (w + h)
  if (d < w) return [d - w / 2, -h / 2, 0, -1]
  if ((d -= w) < h) return [w / 2, d - h / 2, 1, 0]
  if ((d -= h) < w) return [w / 2 - d, h / 2, 0, 1]
  return [-w / 2, h / 2 - (d - w), -1, 0]
}

function outline(look: BubbleLook, w: number, h: number, seed: number): Point[] {
  const rng = createRandom(seed), points: Point[] = []
  if (look === 'ficha') {
    const f = h * 0.26, k = 0.05
    points.push([-w / 2 + k, -h / 2], [w / 2 - f, -h / 2 + k * 0.4], [w / 2 - k * 0.4, -h / 2 + f], [w / 2, h / 2 - k], [-w / 2, h / 2])
  } else if (look === 'nube') {
    const puff = 0.13, iw = w - puff * 2, ih = h - puff * 2, across = Math.round(iw / 0.52), up = Math.round(ih / 0.46), anchors: Point[] = []
    for (let i = 0; i < across; i++) anchors.push([-iw / 2 + (iw * i) / across, -ih / 2])
    for (let i = 0; i < up; i++) anchors.push([iw / 2, -ih / 2 + (ih * i) / up])
    for (let i = 0; i < across; i++) anchors.push([iw / 2 - (iw * i) / across, ih / 2])
    for (let i = 0; i < up; i++) anchors.push([-iw / 2, ih / 2 - (ih * i) / up])
    anchors.forEach(([ax, ay], i) => {
      const [bx, by] = anchors[(i + 1) % anchors.length], l = Math.hypot(bx - ax, by - ay), nx = (by - ay) / l, ny = (ax - bx) / l
      for (let k = 0; k < 6; k++) {
        const u = k / 6, bulge = Math.sin(Math.PI * u) ** 0.7 * puff
        points.push([ax + (bx - ax) * u + nx * bulge, ay + (by - ay) * u + ny * bulge])
      }
    })
  } else {
    const n = Math.round((w + h) * 5.2)
    for (let i = 0; i < n * 2; i++) {
      const [x, y, nx, ny] = around(w, h, i / (n * 2)), out = i % 2 ? rng.range(0.05, 0.17) : -0.07
      points.push([x + nx * out + (ny ? rng.range(-0.04, 0.04) : 0), y + ny * (ny < 0 ? Math.min(out, 0) : out)])
    }
  }
  const top = h * 0.3, low = h * -0.12, side = -w / 2, tip: Point = [side - 0.66, h * 0.44]
  const tail: Point[] = look === 'alerta'
    ? [[side + 0.04, top], [side - 0.26, h * 0.27], [side - 0.24, h * 0.4], tip, [side - 0.42, h * 0.16], [side - 0.36, h * 0.08], [side + 0.04, low]]
    : [[side + 0.05, top], [side - 0.2, h * 0.34], [side - 0.42, h * 0.4], tip, [side - 0.44, h * 0.2], [side - 0.18, h * 0.02], [side + 0.05, low]]
  // El borde izquierdo queda al final del recorrido: ahí se abre el hueco para la cola.
  const spot = points.findIndex(([x, y], i) => i > points.length * 0.4 && x < side + 0.2 && y < top), body = points.filter(([x, y]) => !(x < side + 0.2 && y < top && y > low))
  body.splice(spot < 0 ? body.length : spot, 0, ...tail)
  return body
}

function solid(points: Point[], edge: number) {
  const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)))
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: DEEP, bevelEnabled: false }).translate(0, 0, -DEEP / 2)
  const position = geometry.getAttribute('position'), normal = geometry.getAttribute('normal'), n = position.count
  const color = new Float32Array(n * 3), hull = new Float32Array(n * 3), v = new THREE.Vector3(), front = new THREE.Color(edge), side = new THREE.Color(shade(edge, -0.34))
  const { max } = new THREE.Box3().setFromBufferAttribute(position as THREE.BufferAttribute)
  for (let i = 0; i < n; i++) {
    const tone = Math.abs(normal.getZ(i)) > 0.5 ? front : side
    color.set([tone.r, tone.g, tone.b], i * 3)
    v.set(position.getX(i) / max.x, position.getY(i) / max.y, Math.sign(position.getZ(i))).normalize().multiplyScalar(1.5)
    hull.set([v.x, v.y, v.z], i * 3)
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(color, 3))
  geometry.setAttribute('hull', new THREE.BufferAttribute(hull, 3))
  geometry.setAttribute('glow', new THREE.BufferAttribute(new Float32Array(n).fill(0.55), 1))
  return geometry
}

// Reparte las palabras en renglones y agranda cada uno por separado, para llenar el ancho.
function stack(ctx: CanvasRenderingContext2D, text: string, w: number, h: number) {
  const words = text.split(' '), n = words.length, font = '"Luckiest Guy"' as const, LEAD = 0.86
  ctx.font = `100px ${font}`
  let best: { rows: string[]; sizes: number[] } | null = null, score = 0
  for (let mask = 0; mask < 1 << (n - 1); mask++) {
    const rows = [words[0]]
    for (let i = 1; i < n; i++) mask & (1 << (i - 1)) ? rows.push(words[i]) : (rows[rows.length - 1] += ` ${words[i]}`)
    const fit = rows.map((r) => (w / ctx.measureText(r).width) * 100), least = Math.min(...fit), sizes = fit.map((s) => Math.min(s, least * 1.55))
    const k = Math.min(1, h / (sizes.reduce((a, b) => a + b, 0) * LEAD))
    if (least * k > score) (score = least * k), (best = { rows, sizes: sizes.map((s) => s * k) })
  }
  const { rows, sizes } = best!, total = sizes.reduce((a, b) => a + b, 0) * LEAD
  let y = -total / 2
  return rows.map((row, i) => ({ row, size: sizes[i], font, y: (y += sizes[i] * LEAD) - (sizes[i] * LEAD) / 2 }))
}

function paint(ctx: CanvasRenderingContext2D, look: BubbleLook, text: string, points: Point[], x0: number, y1: number, w: number, h: number, fill: number, letters: number) {
  const path = new Path2D()
  points.forEach(([x, y], i) => (i ? path.lineTo((x - x0) * SCALE, (y1 - y) * SCALE) : path.moveTo((x - x0) * SCALE, (y1 - y) * SCALE)))
  path.closePath()
  const cx = -x0 * SCALE, cy = y1 * SCALE, cw = w * SCALE, ch = h * SCALE, W = cx + cw / 2 + 40, H = cy + ch / 2 + 40
  ctx.save()
  ctx.clip(path)
  ctx.lineJoin = 'round'
  backdrop(ctx, W, H, look === 'ficha' ? 'franjas' : 'rayos', fill, cx, cy)
  dots(ctx, W, H, css(shade(fill, 0.34)), (u, v) => 0.5 - Math.hypot(u * W - cx, (v * H - cy) * 1.5) / cw, 12)
  if (look === 'alerta') {
    ctx.save()
    ctx.lineWidth = 0.31 * SCALE
    ctx.strokeStyle = INK
    ctx.stroke(path)
    ctx.lineWidth = 0.25 * SCALE
    ctx.strokeStyle = css(0xf0c23c)
    ctx.stroke(path)
    ctx.setLineDash([0.12 * SCALE, 0.13 * SCALE])
    ctx.strokeStyle = '#2b2320'
    ctx.stroke(path)
    ctx.restore()
  } else {
    ctx.lineWidth = 0.23 * SCALE
    ctx.strokeStyle = INK
    ctx.stroke(path)
    ctx.lineWidth = 0.18 * SCALE
    ctx.strokeStyle = css(CREAM)
    ctx.stroke(path)
  }
  if (look === 'ficha') {
    const f = h * 0.26 * SCALE, rx = cx + cw / 2, by = cy + ch / 2
    ctx.fillStyle = css(shade(fill, -0.42))
    ctx.strokeStyle = INK
    ctx.lineWidth = 0.035 * SCALE
    ctx.beginPath()
    ctx.moveTo(rx - f - 6, by + 4)
    ctx.lineTo(rx - f + 4, by - f - 4)
    ctx.lineTo(rx + 4, by - f + 2)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
  }
  ctx.restore()
  const side = shade(fill, -0.62)
  for (const { row, size, font, y } of stack(ctx, text, cw * 0.84, ch * 0.8)) lettering(ctx, row, cx - size * 0.03, cy + y + size * 0.03, { font, size, fill: letters, side, jump: 0.035, depth: 0.1, edge: 0.17, tilt: -0.012 })
}

export interface Bubble { group: THREE.Group; badge: THREE.Mesh }

export function bubble(text: string, look: BubbleLook, w: number, h: number, high: boolean, tone: [fill: number, letters: number], atlas: Atlas, materials: { fill: THREE.Material; line: THREE.Material; print: THREE.Material }): Bubble {
  const seed = text.length * 31 + text.charCodeAt(1), points = outline(look, w, h, seed), xs = points.map((p) => p[0]), ys = points.map((p) => p[1])
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys)
  const region = atlas.draw(Math.round((x1 - x0) * SCALE), Math.round((y1 - y0) * SCALE), (ctx) => paint(ctx, look, text, points, x0, y1, w, h, tone[0], tone[1]))
  const geometry = solid(points, mixHex(tone[0], CREAM, 0.15)), group = new THREE.Group(), z = DEEP / 2
  const print = new THREE.Mesh(new Prints().flat(region, (x0 + x1) / 2, (y0 + y1) / 2, z + 0.02, x1 - x0, y1 - y0).build(), materials.print)
  const size = high ? 0.86 : 0.58, sticker = atlas.draw(Math.round(size * SCALE), Math.round(size * SCALE), (ctx, s) => icon(ctx, ICONS.find(([word]) => word.test(text))?.[1] ?? 'estrella', s / 2, s / 2, s * 0.88))
  const badge = new THREE.Mesh(new Prints().flat(sticker, 0, 0, 0, size, size).build(), materials.print)
  badge.position.set(w / 2 + (high ? 0.06 : 0.14), h / 2 + (high ? 0.06 : 0.14), z + 0.16)
  print.renderOrder = 4
  badge.renderOrder = 5
  group.add(new THREE.Mesh(geometry, materials.fill), new THREE.Mesh(geometry, materials.line), print, badge)
  return { group, badge }
}
