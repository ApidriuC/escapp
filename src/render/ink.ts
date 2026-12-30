import * as THREE from 'three'

export const mood = {
  uSun: { value: new THREE.Vector3(-0.45, 0.72, 0.53).normalize() },
  uLight: { value: new THREE.Color(1, 1, 1) },
  uShade: { value: new THREE.Color(0.42, 0.34, 0.72) },
  uRim: { value: new THREE.Color(1, 0.35, 0.7) },
  uFog: { value: new THREE.Color(0x8b3fa8) },
  uDepth: { value: new THREE.Color(0x2b1257) },
  uFogRange: { value: new THREE.Vector2(26, 170) },
  uGround: { value: new THREE.Vector2(-6, -34) },
  uDot: { value: 6 },
  uInk: { value: 2.4 },
  uInkColor: { value: new THREE.Color(0x1b1614) },
  uResolution: { value: new THREE.Vector2(1, 1) },
  uTime: { value: 0 },
  uFlash: { value: 0 },
}

export const HALFTONE = /* glsl */ `
uniform float uDot;
float halftone(float tone) {
  vec2 p = mat2(0.8, 0.6, -0.6, 0.8) * gl_FragCoord.xy / uDot;
  float d = length(fract(p) - 0.5);
  float r = sqrt(clamp(tone, 0.0, 1.0)) * 0.72;
  return smoothstep(r + 0.75 / uDot, r - 0.75 / uDot, d);
}
`

export const FOG = /* glsl */ `
uniform vec3 uFog;
uniform vec3 uDepth;
uniform vec2 uFogRange;
uniform vec2 uGround;
vec3 haze(vec3 color, vec3 world, float distance) {
  float deep = smoothstep(uGround.x, uGround.y, world.y - cameraPosition.y);
  color = mix(color, uDepth, deep * 0.92);
  float far = smoothstep(uFogRange.x, uFogRange.y, distance);
  return mix(color, mix(uFog, uDepth, deep * 0.6), far);
}
`

const VERTEX = /* glsl */ `
#include <common>
#include <skinning_pars_vertex>
attribute float glow;
varying vec3 vColor;
varying vec3 vNormalW;
varying vec3 vWorld;
varying float vGlow;
varying float vDistance;
void main() {
  vColor = color.rgb;
  #ifdef GLOWING
  vGlow = glow;
  #else
  vGlow = 0.0;
  #endif
  #include <beginnormal_vertex>
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <begin_vertex>
  #include <skinning_vertex>
  mat4 model = modelMatrix;
  #ifdef USE_INSTANCING
  model = modelMatrix * instanceMatrix;
  #endif
  #ifdef USE_INSTANCING_COLOR
  vColor *= instanceColor;
  #endif
  vec4 world = model * vec4(transformed, 1.0);
  vWorld = world.xyz;
  vNormalW = mat3(model) * objectNormal;
  vec4 view = viewMatrix * world;
  vDistance = -view.z;
  gl_Position = projectionMatrix * view;
}
`

const FRAGMENT = /* glsl */ `
uniform vec3 uSun, uLight, uShade, uRim;
uniform float uFlash;
varying vec3 vColor;
varying vec3 vNormalW;
varying vec3 vWorld;
varying float vGlow;
varying float vDistance;
${HALFTONE}
${FOG}
void main() {
  vec3 n = normalize(vNormalW);
  vec3 eye = normalize(cameraPosition - vWorld);
  float light = dot(n, uSun);
  float tone = smoothstep(-0.42, 0.34, light);
  float lit = max(step(0.985, tone), halftone(tone * 1.25));
  vec3 color = vColor * mix(uShade, uLight, mix(tone * tone, lit, 0.62));
  float edge = 1.0 - max(dot(n, eye), 0.0);
  float rim = smoothstep(RIM_FROM, 0.93, edge) * smoothstep(-0.2, 0.6, n.y * 0.55 - n.x * 0.75 + 0.15);
  color += uRim * rim * RIM_POWER * (0.35 + 0.65 * vColor);
  color = mix(color, vColor, vGlow);
  color = haze(color, vWorld, vDistance);
  color = mix(color, vec3(1.0), uFlash);
  gl_FragColor = vec4(color, 1.0);
  #include <colorspace_fragment>
}
`

const OUTLINE = /* glsl */ `
#include <common>
#include <skinning_pars_vertex>
attribute vec3 hull;
uniform float uInk;
uniform vec2 uResolution;
varying vec3 vWorld;
varying float vDistance;
void main() {
  vec3 objectNormal = hull;
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <begin_vertex>
  #include <skinning_vertex>
  mat4 model = modelMatrix;
  #ifdef USE_INSTANCING
  model = modelMatrix * instanceMatrix;
  #endif
  vec4 world = model * vec4(transformed, 1.0);
  vWorld = world.xyz;
  vec4 view = viewMatrix * world;
  vDistance = -view.z;
  gl_Position = projectionMatrix * view;
  float size = length(hull);
  vec3 across = mat3(viewMatrix) * mat3(model) * objectNormal;
  vec2 way = length(across.xy) > 0.0001 ? normalize(across.xy) : vec2(0.0);
  float reach = min(1.0, length(across.xy) / max(0.0001, length(across)) * 1.6);
  float width = uInk * INK_WIDTH * clamp(15.0 / vDistance, 0.22, 2.6) * size * reach;
  gl_Position.xy += way * width * 2.0 / uResolution * gl_Position.w;
  gl_Position.z += 0.00012 * gl_Position.w;
}
`

const INK_FRAGMENT = /* glsl */ `
uniform vec3 uInkColor;
varying vec3 vWorld;
varying float vDistance;
${FOG}
void main() {
  gl_FragColor = vec4(haze(uInkColor, vWorld, vDistance * 0.85), 1.0);
  #include <colorspace_fragment>
}
`

export const inkMaterial = (options: { glow?: boolean; rim?: number; from?: number; side?: THREE.Side } = {}) =>
  new THREE.ShaderMaterial({
    uniforms: mood,
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    vertexColors: true,
    side: options.side ?? THREE.FrontSide,
    defines: { ...(options.glow && { GLOWING: 1 }), RIM_POWER: (options.rim ?? 1).toFixed(2), RIM_FROM: (options.from ?? 0.55).toFixed(2) },
  })

export const outlineMaterial = (width = 1) =>
  new THREE.ShaderMaterial({ uniforms: mood, vertexShader: OUTLINE, fragmentShader: INK_FRAGMENT, side: THREE.BackSide, defines: { INK_WIDTH: width.toFixed(2) } })

const SHADOW_VERTEX = /* glsl */ `
#include <common>
#include <skinning_pars_vertex>
uniform float uFloor;
uniform vec3 uSun;
varying float vX;
varying float vRise;
void main() {
  #include <skinbase_vertex>
  #include <begin_vertex>
  #include <skinning_vertex>
  vec4 world = modelMatrix * vec4(transformed, 1.0);
  float rise = max(0.0, world.y - uFloor);
  vRise = rise;
  world.x += rise * 0.34;
  world.z = world.z * 0.8 - rise * 0.42;
  world.y = uFloor + 0.018;
  vX = world.x;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`

const SHADOW_FRAGMENT = /* glsl */ `
uniform vec2 uSpan;
uniform float uFade;
varying float vX;
void main() {
  if (vX < uSpan.x || vX > uSpan.y) discard;
  gl_FragColor = vec4(0.075, 0.06, 0.085, uFade);
}
`

export const shadowMaterial = () =>
  new THREE.ShaderMaterial({
    uniforms: { uFloor: { value: 0 }, uSpan: { value: new THREE.Vector2(-1e6, 1e6) }, uFade: { value: 0.55 }, uSun: mood.uSun },
    vertexShader: SHADOW_VERTEX, fragmentShader: SHADOW_FRAGMENT, transparent: true, depthWrite: false,
    stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc, stencilZPass: THREE.ReplaceStencilOp,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  })
