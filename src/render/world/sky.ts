import * as THREE from 'three'
import { HALFTONE, mood } from '../ink'
import type { Theme } from './themes'

const VERTEX = /* glsl */ `
varying vec2 vScreen;
void main() {
  vScreen = position.xy;
  gl_Position = vec4(position.xy, 0.99999, 1.0);
}
`

const FRAGMENT = /* glsl */ `
uniform vec3 uTop, uMiddle, uLow, uHorizon, uDisc, uRing, uCloud;
uniform vec3 uPlace;
uniform vec2 uResolution;
uniform float uTime, uStars, uTravel, uTilt, uStorm, uFlash, uRise;
varying vec2 vScreen;
${HALFTONE}
float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float puffs(vec2 p) { return noise(p) * 0.55 + noise(p * 2.1 + 7.0) * 0.28 + noise(p * 4.3 + 3.0) * 0.17; }
vec3 band(vec3 a, vec3 b, float t) {
  float dots = halftone(smoothstep(0.0, 1.0, t));
  return mix(mix(a, b, t), mix(a, b, dots), 0.42);
}
void main() {
  float aspect = uResolution.x / uResolution.y;
  float wide = min(aspect, 1.6);
  vec2 p = vec2(vScreen.x * aspect, vScreen.y + uTilt) * 0.5;
  float h = p.y + 0.12 - uRise * 0.6;
  vec3 color = h > 0.24 ? band(uMiddle, uTop, clamp((h - 0.24) / 0.42, 0.0, 1.0))
    : h > 0.04 ? band(uLow, uMiddle, clamp((h - 0.04) / 0.2, 0.0, 1.0))
    : band(uHorizon, uLow, clamp((h + 0.18) / 0.22, 0.0, 1.0));

  vec2 cell = floor(p * 46.0);
  float star = step(0.985 - uStars * 0.02, hash(cell)) * step(0.001, uStars) * smoothstep(0.1, 0.4, h);
  float spot = length(fract(p * 46.0) - 0.5);
  color += star * smoothstep(0.16, 0.04, spot) * (0.6 + 0.4 * sin(uTime * 3.0 + hash(cell) * 40.0));

  vec2 d = p - vec2(uPlace.x * wide, uPlace.y + uRise);
  float r = length(d);
  float ray = 0.5 + 0.5 * sin(atan(d.y, d.x) * 22.0 + uTime * 0.05);
  color = mix(color, uRing, smoothstep(uPlace.z * 4.2, uPlace.z, r) * (0.28 + 0.2 * step(0.5, ray)));
  color = mix(color, uRing, halftone(smoothstep(uPlace.z * 1.75, uPlace.z * 0.9, r)) * 0.85);
  color = mix(color, uDisc, smoothstep(uPlace.z + 0.002, uPlace.z - 0.002, r));

  for (int i = 0; i < 2; i++) {
    float k = float(i);
    vec2 q = vec2(p.x * (1.5 + k * 0.7) + uTravel * (0.004 + k * 0.004) + uTime * (0.006 + k * 0.004) + k * 13.0, p.y * (5.2 - k * 0.8) + k * 3.0);
    float n = puffs(q);
    float level = 0.56 - k * 0.02 + smoothstep(0.12, 0.62, abs(p.y - 0.17 + k * 0.17)) * 0.4 + uRise * 0.55;
    float body = smoothstep(level, level + 0.012, n);
    float line = smoothstep(level - 0.012, level, n) - body;
    float under = puffs(q + vec2(0.12, 0.34));
    vec3 cloud = mix(uCloud, mix(uCloud, uDisc, 0.45), halftone(clamp((n - under) * 5.0 + 0.35, 0.0, 1.0)));
    color = mix(color, mix(color, cloud, 0.82), body);
    color = mix(color, uCloud * 0.35, line * 0.5);
  }
  color = mix(color, vec3(0.82, 0.9, 1.0), uStorm * (0.5 + 0.5 * smoothstep(-0.1, 0.5, h)));
  color = mix(color, vec3(1.0), uFlash);
  gl_FragColor = vec4(color, 1.0);
  #include <colorspace_fragment>
}
`

const color = () => ({ value: new THREE.Color() })
const own = {
  uTravel: { value: 0 }, uTilt: { value: 0 }, uStorm: { value: 0 }, uRise: { value: 0 }, uStars: { value: 0 }, uPlace: { value: new THREE.Vector3() },
  uTop: color(), uMiddle: color(), uLow: color(), uHorizon: color(), uDisc: color(), uRing: color(), uCloud: color(),
}
const ahead = new THREE.Vector3()

export class Sky {
  readonly mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { ...mood, ...own }, vertexShader: VERTEX, fragmentShader: FRAGMENT, depthWrite: false }))

  constructor() {
    this.mesh.frustumCulled = false
    // De último entre lo opaco: así solo se calcula donde no lo tapa ningún edificio.
    this.mesh.renderOrder = 100
  }

  paint(theme: Theme) {
    ;[own.uTop, own.uMiddle, own.uLow, own.uHorizon].forEach((u, i) => u.value.set(theme.sky[i]))
    own.uDisc.value.set(theme.disc.color)
    own.uRing.value.set(theme.disc.ring)
    own.uPlace.value.set(theme.disc.x, theme.disc.y, theme.disc.size)
    own.uCloud.value.set(theme.clouds)
    own.uStars.value = theme.stars
    own.uRise.value = 0
  }

  get rise() {
    return own.uRise.value
  }

  set rise(value: number) {
    own.uRise.value = value
  }

  update(camera: THREE.PerspectiveCamera, storm: number) {
    own.uTravel.value = camera.position.x
    const pitch = Math.asin(-ahead.set(0, 0, -1).applyQuaternion(camera.quaternion).y)
    own.uTilt.value = -pitch / ((camera.fov * Math.PI) / 360) * 0.6
    own.uStorm.value = storm
  }
}
