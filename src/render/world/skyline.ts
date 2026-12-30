import * as THREE from 'three'
import { FOG, HALFTONE, mood, outlineMaterial } from '../ink'
import { Kit, mixHex, shade } from './kit'
import { createRandom } from './random'
import type { Theme } from './themes'

const VERTEX = /* glsl */ `
varying vec3 vColor;
varying vec3 vNormalW;
varying vec3 vWorld;
varying float vDistance;
varying float vHigh;
void main() {
  vHigh = position.y;
  vColor = color;
  vNormalW = normal;
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  vec4 view = viewMatrix * world;
  vDistance = -view.z;
  gl_Position = projectionMatrix * view;
}
`

const FRAGMENT = /* glsl */ `
uniform vec3 uShade, uLight, uWarm, uCool;
uniform float uTime, uFlash;
varying vec3 vColor;
varying vec3 vNormalW;
varying vec3 vWorld;
varying float vDistance;
varying float vHigh;
${HALFTONE}
${FOG}
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main() {
  vec3 color = vColor * (vNormalW.z > 0.5 ? uLight : vNormalW.y > 0.5 ? uLight * 1.15 : uShade);
  if (vNormalW.y < 0.5) {
    float along = vNormalW.z > 0.5 ? vWorld.x : vWorld.z;
    vec2 grid = vec2(along / 1.9, vHigh / 2.7);
    vec2 id = floor(grid), f = fract(grid);
    float seed = hash(id + floor(vColor.rg * 97.0));
    vec2 aa = fwidth(grid);
    vec2 inside = smoothstep(vec2(0.22) - aa, vec2(0.22) + aa, f) * smoothstep(vec2(0.78) + aa, vec2(0.78) - aa, f);
    float pane = inside.x * inside.y * smoothstep(0.7, 0.25, max(aa.x, aa.y));
    float on = step(0.62, seed) * step(0.04, fract(seed * 17.0 + floor(uTime * 0.07 + seed * 9.0) * 0.37));
    vec3 lamp = mix(uWarm, uCool, step(0.88, seed));
    color = mix(color, mix(vColor * uShade * 0.55, lamp, on), pane);
  }
  color = haze(color, vWorld, vDistance);
  float low = smoothstep(4.0, -26.0, vWorld.y - cameraPosition.y);
  color = mix(color, mix(uFog, uDepth, 0.45), halftone(low * 0.8) * 0.4);
  color = mix(color, vec3(1.0), uFlash);
  gl_FragColor = vec4(color, 1.0);
  #include <colorspace_fragment>
}
`

const WALL = new THREE.ShaderMaterial({ uniforms: { ...mood, uWarm: { value: new THREE.Color() }, uCool: { value: new THREE.Color() } }, vertexShader: VERTEX, fragmentShader: FRAGMENT, vertexColors: true })
const LINE = outlineMaterial(1.1)

export class Skyline {
  readonly group = new THREE.Group()

  constructor(theme: Theme, from: number, to: number, base: (x: number) => number, seed: number) {
    WALL.uniforms.uWarm.value.set(theme.windowsLit[0])
    WALL.uniforms.uCool.value.set(theme.windowsLit[1])
    const rng = createRandom(seed)
    const layers = [
      { z: -19, deep: 7, wide: [7, 14], tall: [-9, 5], gap: [1, 5], tint: 0.1, reach: 40 },
      { z: -44, deep: 12, wide: [9, 20], tall: [-6, 10], gap: [0, 7], tint: 0.34, reach: 70 },
      { z: -92, deep: 20, wide: [14, 34], tall: [0, 25], gap: [0, 12], tint: 0.58, reach: 130 },
    ]
    for (const layer of layers) {
      // En tramos, para que la cámara solo dibuje los que ve.
      for (let start = from - layer.reach; start < to + layer.reach; start += 170) {
        const kit = new Kit()
        let x = start
        while (x < start + 170) {
          const w = rng.range(layer.wide[0], layer.wide[1]), y = base(x + w / 2) + rng.range(layer.tall[0], layer.tall[1])
          const color = mixHex(rng.pick(theme.far), theme.fog, layer.tint * 0.55)
          const z = layer.z + rng.range(-3, 3)
          kit.box(x, x + w, base(x) - 60, y, z - layer.deep, z, { front: color, top: shade(color, 0.22), side: shade(color, -0.16) }, { skip: 'bk' })
          this.crown(kit, rng, x, w, y, z, color, layer.deep, theme)
          x += w + rng.range(layer.gap[0], layer.gap[1])
        }
        const geometry = kit.build()
        const block = new THREE.Group()
        block.add(new THREE.Mesh(geometry, WALL), new THREE.Mesh(geometry, LINE))
        block.userData.layer = layers.indexOf(layer)
        this.group.add(block)
      }
    }
  }

  private crown(kit: Kit, rng: ReturnType<typeof createRandom>, x: number, w: number, y: number, z: number, color: number, deep: number, theme: Theme) {
    const kind = rng.int(0, 5), dark = shade(color, -0.2)
    if (kind === 0) kit.box(x + w * 0.2, x + w * 0.7, y, y + rng.range(2, 5), z - deep * 0.8, z - 1, { front: shade(color, 0.05), top: shade(color, 0.25) })
    if (kind === 1) {
      const h = rng.range(5, 11)
      kit.tube([x + w * 0.5, y, z - 2], [x + w * 0.5, y + h, z - 2], 0.16, 0.05, dark, { sides: 5 })
      kit.ball(x + w * 0.5, y + h, z - 2, 0.25, 0.25, 0.25, theme.accents[0], { glow: 1, detail: 6 })
    }
    if (kind === 2) {
      const r = Math.min(1.9, w * 0.18)
      for (const s of [-0.7, 0.7]) kit.tube([x + w * 0.4 + s * r, y, z - 2], [x + w * 0.4 + s * r, y + 2.2, z - 2], 0.12, 0.12, dark, { sides: 5 })
      kit.tube([x + w * 0.4, y + 2, z - 2], [x + w * 0.4, y + 5, z - 2], r, r, shade(color, 0.1), { sides: 10 })
      kit.tube([x + w * 0.4, y + 5, z - 2], [x + w * 0.4, y + 6.4, z - 2], r * 1.1, 0.1, dark, { sides: 10 })
    }
    if (kind === 3) for (let i = 0; i < 3; i++) kit.box(x + w * (0.12 + i * 0.28), x + w * (0.12 + i * 0.28) + 1.4, y, y + 1.2 + (i % 2) * 0.7, z - 4, z - 1, { front: shade(color, 0.12) })
  }

  sink(t: number) {
    for (const block of this.group.children) {
      const k = Math.min(1, Math.max(0, t * 1.7 - block.userData.layer * 0.35))
      block.position.y = -k * k * (3 - 2 * k) * 62
    }
  }

  dispose() {
    this.group.traverse((o) => o instanceof THREE.Mesh && o.geometry.dispose())
  }
}
