import * as THREE from 'three'
import { type Atlas, Prints, type Region } from './atlas'
import { Kit, shade } from './kit'
import { paintError } from './signage'

export const ERRORS = ['Error 500', 'undefined', 'NullPointer', 'NaN', 'Timeout', 'Error 404']
const bar = (index: number) => (index % 2 ? 0x35597a : 0xb9422f)

export const drawError = (atlas: Atlas, index: number) => atlas.draw(330, 240, (ctx, w, h) => paintError(ctx, ERRORS[index % ERRORS.length], w, h, bar(index)))

export function popup(mesh: (kit: Kit) => THREE.Group, ink: THREE.Material, region: Region, index: number) {
  const kit = new Kit(), top = bar(index)
  kit.box(-0.5, 0.52, 0.2, 0.94, -0.13, 0.13, { front: 0xece4d4, top, side: shade(top, -0.25) }, { ink: 1.2 })
  for (const s of [-1, 1]) {
    kit.ball(0.02 + s * 0.17, 1, 0.05, 0.125, 0.14, 0.1, 0xffffff, { ink: 0.8, detail: 10 })
    kit.ball(-0.03 + s * 0.17, 0.99, 0.14, 0.045, 0.06, 0.03, 0x1b1614, { ink: 0, detail: 7 })
    kit.place(new THREE.Matrix4().makeRotationZ(s * 0.42).setPosition(0.02 + s * 0.17, 1.13, 0.12)).box(-0.13, 0.13, -0.025, 0.025, -0.03, 0.03, 0x1b1614, { ink: 0 }).place(null)
    kit.tube([s * 0.51, 0.5, 0], [s * 0.7, 0.68, 0.06], 0.03, 0.028, 0x1b1614, { sides: 5 })
    kit.ball(s * 0.72, 0.71, 0.07, 0.07, 0.07, 0.07, 0xffffff, { detail: 8, ink: 0.8 })
  }
  const group = mesh(kit), print = new THREE.Mesh(new Prints().flat(region, 0.01, 0.57, 0.135, 1.01, 0.735).build(), ink)
  print.renderOrder = 4
  group.add(print)
  for (const [i, dx] of [-0.24, 0.26].entries()) {
    const leg = new Kit()
    leg.tube([0, 0, 0], [0, -0.17, 0], 0.035, 0.032, 0x1b1614, { sides: 6 })
    leg.box(-0.15, 0.06, -0.21, -0.14, -0.07, 0.08, 0xd0453a, { ink: 0.8 })
    const foot = mesh(leg)
    foot.name = `pata${i}`
    foot.position.set(dx, 0.22, 0.02)
    group.add(foot)
  }
  return group
}

export function trot(group: THREE.Object3D, y: number, clock: number, awake: boolean) {
  const beat = awake ? Math.sin(clock * 17) : 0
  group.position.y = y + Math.abs(beat) * 0.06
  group.rotation.z = beat * 0.07
  for (const [k, way] of [[0, 1], [1, -1]]) group.getObjectByName(`pata${k}`)!.rotation.z = beat * 0.9 * way
}
