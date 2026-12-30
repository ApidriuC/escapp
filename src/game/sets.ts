import * as THREE from 'three'
import { Atlas, Halos, Prints, printMaterial, type Region } from '../render/world/atlas'
import { FILL, LINE } from '../render/world/city'
import { Kit, shade } from '../render/world/kit'
import { drawError, popup } from '../render/world/popup'
import { pizzaBoxes, stripes } from '../render/world/props'
import { createRandom } from '../render/world/random'
import { person } from '../render/world/rooms'
import { dots, icon, INSETS, type InsetName, lettering, paintBoard, paintInset, paintKanban, paintRibbon, paintSign } from '../render/world/signage'
import type { Theme } from '../render/world/themes'

const INK = 0x1b1614

export class Sets {
  readonly atlas = new Atlas(2048, 1536)
  private readonly print = printMaterial(this.atlas)
  private readonly art: Record<'rejected' | 'approved' | 'board' | 'change' | 'esc' | 'line' | 'trust' | 'party' | 'pizza' | 'ribbon', Region>
  private readonly insets = {} as Record<InsetName, Region>
  private readonly errors: Region[] = []

  constructor() {
    this.art = {
      rejected: this.atlas.draw(560, 210, (ctx, w, h) => {
        ctx.strokeStyle = '#c8302a'
        ctx.lineWidth = 15
        ctx.strokeRect(12, 12, w - 24, h - 24)
        ctx.lineWidth = 5
        ctx.strokeRect(29, 29, w - 58, h - 58)
        ctx.fillStyle = '#c8302a'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.font = '78px "Alfa Slab One"'
        ctx.fillText('RECHAZADO', w / 2, h * 0.45, w - 86)
        ctx.font = '700 26px "Comic Neue"'
        ctx.fillText('★  Control de calidad  ★', w / 2, h * 0.75)
        const rng = createRandom(4)
        ctx.globalCompositeOperation = 'destination-out'
        for (let i = 0; i < 260; i++) {
          ctx.globalAlpha = rng.range(0.2, 0.9)
          ctx.beginPath()
          ctx.arc(rng.range(0, w), rng.range(0, h), rng.range(0.6, 3.4), 0, 7)
          ctx.fill()
        }
      }),
      approved: this.atlas.draw(520, 210, (ctx, w, h) => paintBoard(ctx, '¡APROBADO!', 'Pero solo por hoy', w, h, 0x3f8a62, 0xfff4dc, 'estrella', '"Luckiest Guy"')),
      board: this.atlas.draw(1000, 400, (ctx, w, h) => paintKanban(ctx, w, h)),
      change: this.atlas.draw(360, 300, (ctx, w, h) => {
        ctx.fillStyle = '#f0c23c'
        ctx.fillRect(0, 0, w, h)
        ctx.fillStyle = 'rgba(160, 96, 0, 0.25)'
        ctx.fillRect(0, 0, w, 44)
        ;['UN ÚLTIMO', 'CAMBIO'].forEach((t, i) => lettering(ctx, t, w / 2, 124 + i * 84, { font: '"Luckiest Guy"', size: 62 + i * 14, fill: 0xd0453a, side: 0x5d2420, tilt: -0.03, jump: 0.04 }))
      }),
      esc: this.atlas.draw(420, 250, (ctx, w, h) => lettering(ctx, 'ESC', w / 2 - 8, h / 2, { font: 'Bungee', size: 150, fill: 0xfff4dc, side: 0x7d2530 })),
      line: this.atlas.draw(560, 120, (ctx, w, h) => paintSign(ctx, { text: 'Línea ESC', tag: 'Próxima parada: la casa', icon: 'vuelta', font: 'Righteous', look: 'cinta' }, w, h, 0x3d8a8f, 0xf0c23c, 3)),
      trust: this.atlas.draw(900, 150, (ctx, w, h) => {
        ctx.fillStyle = '#c2453c'
        ctx.fillRect(0, 0, w, h)
        dots(ctx, w, h, '#96302a', (u, v) => Math.abs(u - 0.5) * 1.5 + v * 0.3 - 0.35, 12)
        icon(ctx, 'corazon', 74, h / 2, 104, -0.1)
        icon(ctx, 'corazon', w - 74, h / 2, 104, 0.1)
        lettering(ctx, 'DINÁMICA DE CONFIANZA', w / 2, h / 2, { font: '"Luckiest Guy"', size: 58, fill: 0xfff4dc, side: 0x5d2420, jump: 0.04 })
      }),
      party: this.atlas.draw(900, 230, (ctx, w, h) => paintBoard(ctx, 'INTEGRACIÓN SORPRESA', 'De 5:00 p. m. hasta que se acabe la pizza', w, h, 0xd9952f, 0xfff4dc, 'micro', '"Luckiest Guy"')),
      pizza: this.atlas.draw(300, 74, (ctx) => lettering(ctx, 'Pizza', 150, 35, { font: 'Lobster', size: 60, fill: 0xd0453a, side: 0x7d2530, depth: 0.08 })),
      ribbon: this.atlas.draw(1540, 132, (ctx, w, h) => paintRibbon(ctx, ['1. EL LOGO MÁS GRANDE', '2. QUE HAGA TINTO', '3. MODO OSCURO, PERO CLARO', '4. TODO LO DEMÁS'], w, h)),
    }
    for (const name of INSETS) this.insets[name] = this.atlas.draw(400, 320, (ctx, w, h) => paintInset(ctx, name, w, h))
    for (let i = 0; i < 3; i++) this.errors.push(drawError(this.atlas, i))
  }

  private make(build: (kit: Kit, prints: Prints, halos: Halos) => void) {
    const kit = new Kit(), prints = new Prints(), halos = new Halos(), group = new THREE.Group()
    build(kit, prints, halos)
    const geometry = kit.build(), words = new THREE.Mesh(prints.build(), this.print)
    words.renderOrder = 4
    group.add(new THREE.Mesh(geometry, FILL), new THREE.Mesh(geometry, LINE), words, halos.mesh())
    group.traverse((o) => (o.frustumCulled = false))
    return group
  }

  private solid(kit: Kit) {
    const geometry = kit.build(), group = new THREE.Group()
    group.add(new THREE.Mesh(geometry, FILL), new THREE.Mesh(geometry, LINE))
    group.traverse((o) => (o.frustumCulled = false))
    return group
  }

  inset(name: InsetName) {
    const mesh = new THREE.Mesh(new Prints().flat(this.insets[name], 0, 0, 0, 1.25, 1).build(), this.print)
    mesh.renderOrder = 12
    mesh.frustumCulled = false
    return mesh
  }

  error(index: number) {
    return popup((kit) => this.solid(kit), this.print, this.errors[index], index)
  }

  feast(theme: Theme) {
    const group = this.table(theme), boxes = this.make((kit, prints) => pizzaBoxes(kit, prints, this.art.pizza))
    boxes.scale.setScalar(0.5)
    boxes.position.set(0.1, 1.04, 0.2)
    group.add(boxes)
    return group
  }

  sorpresa() {
    return this.make((kit, prints) => {
      kit.box(-2.5, 2.5, -0.64, 0.64, -0.03, 0.03, 0xd9952f, { ink: 1.3 })
      prints.flat(this.art.party, 0, 0, 0.05, 4.92, 1.24)
      for (const x of [-2.4, 2.4]) kit.tube([x, 0.6, 0], [x, 2.6, 0], 0.02, 0.02, INK, { sides: 4, ink: 0 })
    })
  }

  // Tira que se desenrolla hacia la derecha: se estira el borde y con él la porción de dibujo.
  ribbon(long: number, tall: number) {
    const region = this.art.ribbon, strip = new Prints().flat(region, 0, 0, 0, long, tall).build(), group = this.solid(new Kit().tube([0, -tall * 0.54, 0.05], [0, tall * 0.54, 0.05], 0.13, 0.13, 0xf3e4c4, { sides: 12, ink: 1.1 }))
    const face = new THREE.Mesh(strip, this.print), root = new THREE.Group(), position = strip.getAttribute('position'), uv = strip.getAttribute('uv')
    face.renderOrder = 4
    face.frustumCulled = false
    root.add(group, face)
    const open = (t: number) => {
      const u = region.u0 + (region.u1 - region.u0) * t
      for (const [i, right] of [0, 1, 1, 0].entries()) {
        position.setX(i, right ? long * t : 0)
        uv.setX(i, right ? u : region.u0)
      }
      position.needsUpdate = uv.needsUpdate = true
      group.position.x = long * t
      group.scale.set(1.5 - t * 0.7, 1, 1.5 - t * 0.7)
    }
    open(0.001)
    return { root, open }
  }

  desk(theme: Theme) {
    return this.make((kit, _p, halos) => {
      const wood = theme.prop[3]
      kit.box(0.42, 1.9, 0.68, 0.76, -0.62, 0.62, { front: wood, top: shade(wood, 0.35) })
      for (const x of [0.5, 1.74]) kit.box(x, x + 0.08, 0, 0.68, -0.52, 0.52, INK, { ink: 0.6 })
      kit.box(0.62, 1.02, 0.76, 0.79, -0.26, 0.26, 0xcbc7c2)
      kit.poly([[1, 0.79], [1.13, 1.12], [1.17, 1.12], [1.04, 0.79]], 0.26, 0x98949a)
      kit.box(1.02, 1.1, 0.79, 1.12, -0.27, 0.27, { front: 0x98949a, side: theme.windowsLit[0] }, { glow: 0.7 })
      kit.tube([1.5, 0.76, 0.3], [1.5, 0.93, 0.3], 0.06, 0.075, 0xffffff, { sides: 10 })
      kit.box(1.32, 1.72, 0.76, 0.84, -0.5, -0.16, theme.prop[2], { ink: 0.7 })
      kit.box(1.36, 1.7, 0.84, 0.9, -0.48, -0.18, theme.prop[0], { ink: 0.7 })
      halos.add(0.9, 1, 0.3, 1.7, 1.5, theme.windowsLit[0], 0.35)
    })
  }

  stool(theme: Theme) {
    return this.make((kit) => {
      kit.box(-0.24, 0.22, 0.38, 0.46, -0.24, 0.24, theme.prop[2])
      kit.box(-0.32, -0.24, 0.46, 1.02, -0.23, 0.23, theme.prop[2])
      kit.tube([0, 0.07, 0], [0, 0.38, 0], 0.04, 0.04, INK, { sides: 6 })
      kit.box(-0.24, 0.24, 0, 0.07, -0.05, 0.05, INK, { ink: 0.6 })
      kit.box(-0.05, 0.05, 0, 0.07, -0.24, 0.24, INK, { ink: 0.6 })
    })
  }

  table(theme: Theme) {
    return this.make((kit) => {
      const wood = theme.prop[3]
      kit.box(-0.95, 0.95, 0.68, 0.8, -0.9, 0.9, { front: wood, top: shade(wood, 0.4) }, { ink: 1.2 })
      for (const x of [-0.8, 0.66]) kit.box(x, x + 0.14, 0, 0.68, -0.7, 0.7, INK, { ink: 0.7 })
    })
  }

  banner() {
    return this.make((kit, prints) => {
      kit.box(-3.1, 3.1, -0.45, 0.45, -0.03, 0.03, 0xc2453c, { ink: 1.1 })
      prints.flat(this.art.trust, 0, 0, 0.05, 6.1, 0.88)
      for (const x of [-3, 3]) kit.tube([x, 0.4, 0], [x, 1.2, 0], 0.02, 0.02, INK, { sides: 4, ink: 0 })
    })
  }

  heap(theme: Theme) {
    return this.make((kit) => {
      const colors = [0xf0c23c, 0xe58f86, 0x8fc7cf, 0x94c79a, 0xecae66, ...theme.accents], m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler()
      let seed = 7
      const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
      for (let i = 0; i < 230; i++) {
        const a = rnd() * Math.PI * 2, u = rnd() ** 0.7, r = 0.24 + u * 1.45, high = Math.max(0.03, 1.32 * (1 - ((r - 0.24) / 1.45) ** 1.5))
        const y = high * (i < 150 ? 1 : rnd()) + rnd() * 0.06
        m.compose(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r * 0.8), q.setFromEuler(e.set((rnd() - 0.5) * 1.6 + Math.sin(a) * 0.6, rnd() * 3, (rnd() - 0.5) * 1.6)), new THREE.Vector3(1, 1, 1))
        kit.place(m).box(-0.17, 0.17, -0.012, 0.012, -0.17, 0.17, colors[i % colors.length], { ink: 0.8 })
      }
      kit.place(null)
    })
  }

  board() {
    return this.make((kit, prints) => {
      kit.box(-4.6, 4.6, 0, 3.72, -0.1, 0.1, { front: 0xffffff }, { ink: 1.5 })
      prints.flat(this.art.board, 0, 1.86, 0.12, 9.1, 3.62)
    })
  }

  stamp() {
    return this.make((kit) => {
      kit.box(-1.45, 1.45, 0, 0.3, -1.2, 1.2, { front: 0xc8302a, top: 0xa02420 }, { ink: 1.5 })
      kit.box(-1.35, 1.35, 0.3, 0.8, -1.1, 1.1, { front: 0xb5673a, top: 0xe09a62 }, { ink: 1.5 })
      kit.tube([0, 0.8, 0], [0, 1.9, 0], 0.55, 0.34, 0xc97a45, { sides: 16, ink: 1.4 })
      kit.ball(0, 2.3, 0, 0.72, 0.62, 0.72, 0xe09a62, { detail: 16, ink: 1.4 })
    })
  }

  rejected() {
    return this.make((_k, prints) => prints.flat(this.art.rejected, 0, 0, 0, 1.7, 0.62))
  }

  approved() {
    return this.make((kit, prints, halos) => {
      kit.box(-0.72, 0.72, 0, 0.64, -0.02, 0.02, 0x4caf78, { ink: 1.2 })
      prints.flat(this.art.approved, 0, 0.32, 0.03, 1.4, 0.6)
      kit.tube([0, -0.5, 0], [0, 0.02, 0], 0.028, 0.028, INK, { sides: 6 })
      halos.add(0, 0.3, 0.1, 3, 2.2, 0x4caf78, 0.4)
    })
  }

  glider() {
    return this.make((kit, prints) => {
      kit.box(-1.6, 1.6, -1.32, 1.32, -0.035, 0.035, 0xf0c23c, { ink: 1.4 })
      prints.flat(this.art.change, 0, 0, 0.05, 3.1, 2.56)
    })
  }

  cup() {
    return this.make((kit) => {
      kit.tube([0, -0.08, 0], [0, 0.08, 0], 0.045, 0.06, 0xffffff, { sides: 10 })
      kit.tube([0, -0.03, 0], [0, 0.03, 0], 0.056, 0.06, 0xe07b2e, { sides: 10, ink: 0.3 })
      kit.tube([0, 0.08, 0], [0, 0.1, 0], 0.066, 0.06, 0x3b2a26, { sides: 10 })
    })
  }

  key(theme: Theme) {
    const base = this.make((kit) => {
      kit.box(-2.7, 2.7, 0, 0.5, -2, 2, { front: shade(theme.depth, -0.2), top: shade(theme.depth, 0.1) }, { ink: 1.5 })
      stripes(kit, -2.7, 2.7, 0.06, 0.34, 2.01, theme.hazard)
    })
    const cap = this.make((kit, prints, halos) => {
      kit.box(-2.3, 2.3, 0, 0.95, -1.65, 1.65, { front: 0xc2453c, top: 0xe0675a, side: 0x8f2b25 }, { ink: 1.7 })
      prints.flat(this.art.esc, 0, 0.48, 1.66, 1.42, 0.84)
      prints.add(this.art.esc, [{ x: -1.7, y: 0.965, z: 1.2 }, { x: 1.7, y: 0.965, z: 1.2 }, { x: 1.7, y: 0.965, z: -1.2 }, { x: -1.7, y: 0.965, z: -1.2 }])
      halos.add(0, 1.2, 1.8, 9, 6, 0xc2453c, 0.4)
    })
    base.add(cap)
    cap.position.y = 0.5
    return { group: base, cap }
  }

  cabin(theme: Theme) {
    return this.make((kit, prints, halos) => {
      const c = theme.obstacle, rng = createRandom(4)
      for (const [x, way] of [[-1.05, 1], [0.35, -1], [1.1, -1]]) person({ kit, rng, theme }, x, 0, -0.35, false, way)
      kit.box(-1.8, 1.8, -0.22, 0, -1.1, 1.1, { front: shade(c, -0.25), top: 0xf2efe6 }, { ink: 1.4 })
      kit.box(-1.8, 1.8, 0, 0.62, -1.1, -1, c)
      kit.box(-1.8, 1.8, 0, 0.42, 1, 1.1, { front: c, top: shade(c, 0.4) }, { ink: 1.3 })
      kit.box(1.72, 1.8, 0, 2.2, -1.1, 1.1, { front: c, side: shade(c, -0.1) })
      for (const x of [-1.8, 1.7]) for (const z of [-1.1, 1]) kit.box(x, x + 0.1, 0, 2.3, z, z + 0.1, INK, { ink: 0.8 })
      kit.box(-1.95, 1.95, 2.3, 2.56, -1.2, 1.2, { front: c, top: shade(c, 0.4), bottom: 0xfff2b8 }, { ink: 1.4 })
      kit.tube([0, 2.56, 0], [0, 4.2, 0], 0.09, 0.09, INK, { sides: 6 })
      kit.box(-0.5, 0.5, 4.1, 4.35, -0.16, 0.16, theme.hazard[0])
      prints.flat(this.art.line, 0, 0.2, 1.12, 1.9, 0.4)
      halos.add(0, 1.2, -0.4, 5.6, 4, theme.windowsLit[2], 0.36)
    })
  }

  rope(theme: Theme, from: THREE.Vector3Like, to: THREE.Vector3Like) {
    return this.make((kit) => kit.tube([from.x, from.y, from.z], [to.x, to.y, to.z], 0.05, 0.05, theme.ink, { sides: 6 }))
  }
}
