import {
  DataArrayTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  MeshLambertMaterial,
  RepeatWrapping,
  type Texture,
} from 'three'
import { CELL, GRID } from '../garden'
import { FLAME, GRAIN } from '../models/decor'
import { SURFACES, type Surface, TILE } from './relief'

const PIXELS = 1024 // a tile's side: 2.5 mm a pixel, about a screen pixel at the closest zoom

function tileTexture(data: Uint8Array, n: number) {
  const t = new DataArrayTexture(data as Uint8Array<ArrayBuffer>, n, n, SURFACES.length)
  t.wrapS = t.wrapT = RepeatWrapping
  t.magFilter = LinearFilter
  t.minFilter = LinearMipmapLinearFilter
  t.generateMipmaps = true
  t.anisotropy = 8
  t.needsUpdate = true
  return t
}

// The tiles every surface reads. A neutral pixel stands in until load() has them made, off the
// main thread: they take most of a second.
export function surfaceTiles() {
  const tiles: { value: Texture } = {
    value: tileTexture(new Uint8Array(4 * SURFACES.length).fill(128), 1),
  }
  let worker: Worker | null = null
  return {
    tiles,
    load(ready: () => void) {
      if (worker) return
      worker = new Worker(new URL('./relief.worker.ts', import.meta.url), { type: 'module' })
      worker.onmessage = (e: MessageEvent<Uint8Array>) => {
        tiles.value.dispose()
        tiles.value = tileTexture(e.data, PIXELS)
        worker?.terminate()
        ready()
      }
      worker.onerror = (e) => console.warn('The garden keeps its plain surfaces:', e.message)
      worker.postMessage(PIXELS)
    },
    dispose() {
      worker?.terminate()
      tiles.value.dispose()
    },
  }
}

type Tiles = { value: Texture }
const f = (n: number) => n.toFixed(2)
const layer = (s: Surface) => f(SURFACES.indexOf(s))

// A tile holds slope in xy, brightness in z and warm-to-cool in w, each from -1 to 1.
const HEAD = `precision highp sampler2DArray;
uniform sampler2DArray uTiles;
vec4 tile(vec2 metres, float layer) { return texture(uTiles, vec3(metres / ${f(TILE)}, layer)) * (255.0 / 127.0) - 128.0 / 127.0; }
vec3 toned(vec4 t) { return max(0.0, 1.0 + t.z) * (1.0 + t.w * vec3(0.10, 0.0, -0.14)); }
`

// Draws each ground's surface where the mask says it lies.
export function withGroundSurface(
  material: MeshLambertMaterial,
  tiles: Tiles,
  mask: { value: Texture | null },
  on: { value: number },
) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { uTiles: tiles, uMask: mask, uFine: on })
    shader.fragmentShader = `${HEAD}uniform sampler2D uMask;
uniform float uFine;
vec2 relief = vec2(0.0);
// Two turned copies of the tile trade places over a few metres, so no repeat lines up.
vec4 ground(float layer, vec2 p, float swap) {
  vec4 a = tile(p, layer);
  vec4 b = tile(vec2(0.8 * p.x - 0.6 * p.y, 0.6 * p.x + 0.8 * p.y) + 0.95, layer);
  b.xy = vec2(0.8 * b.x + 0.6 * b.y, -0.6 * b.x + 0.8 * b.y);
  return mix(a, b, swap);
}
${shader.fragmentShader}`
      .replace(
        '#include <map_fragment>',
        `vec2 p = vMapUv * ${f(GRID * CELL)};
  // Grains push the borders about, so they end in crumbs instead of a blur.
  vec2 edge = vMapUv + uFine * 0.00275 * tile(p, ${layer('gravel')}).zw;
  diffuseColor *= texture2D(map, edge);
  if (uFine > 0.5) {
    vec3 m = texture2D(uMask, edge).rgb;
    if (m.r + m.g + m.b > 0.01) {
      float swap = smoothstep(-0.03, 0.03, sin(p.x * 1.1 + 1.7 * sin(p.y * 0.7)) + sin(p.y * 1.3 + 1.3 * sin(p.x * 0.6)));
      vec4 d = ground(${layer('soil')}, p, swap) * m.r + ground(${layer('path')}, p, swap) * m.g + ground(${layer('gravel')}, p, swap) * m.b;
      // Sand thins out and darkens along a path's rim.
      diffuseColor.rgb *= toned(d) * (1.0 - 0.88 * m.g * (1.0 - m.g));
      relief = d.xy * 2.0;
    }
  }`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
  normal = normalize(mat3(viewMatrix) * vec3(-relief.x, 1.0, relief.y));`,
      )
  }
  return material
}

// Stone laid flat, read from above by where it lies, so no two flagstones match.
export function flagstoneMaterial(tiles: Tiles) {
  const material = new MeshLambertMaterial({ vertexColors: true, color: '#b5ae9e' })
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTiles = tiles
    shader.vertexShader = `varying vec3 vPlace;\n${shader.vertexShader}`.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
  vPlace = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;`,
    )
    shader.fragmentShader = `${HEAD}varying vec3 vPlace;\nvec4 face;\n${shader.fragmentShader}`
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
  face = tile(vec2(vPlace.x, vPlace.y - vPlace.z), ${layer('stone')});
  diffuseColor.rgb *= toned(face);`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
  normal = normalize(normal + mat3(viewMatrix) * vec3(-face.x, 0.0, face.y) * 1.6);`,
      )
  }
  return material
}

// Stone and wood read from three sides by position, and a lantern's glow on its own stone.
export function decorMaterial(tiles: Tiles, glow: { value: number }) {
  const material = new MeshLambertMaterial({ vertexColors: true })
  const is = (g: number) => `abs(vGrain - ${f(g)}) < 0.5`
  const VARYINGS =
    'varying float vGrain;\nvarying vec3 vP;\nvarying vec3 vO;\nvarying vec3 vShift;\nvarying mat3 vTurn;\n'
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { uTiles: tiles, uGlow: glow })
    shader.vertexShader = `attribute float grain;\n${VARYINGS}${shader.vertexShader}`.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
  vGrain = grain;
  vP = position;
  vO = normal;
  vShift = instanceMatrix[3].xyz * 0.37; // so two of a kind never match
  vTurn = normalMatrix * mat3(instanceMatrix);`,
    )
    shader.fragmentShader =
      `${HEAD}uniform float uGlow;\n${VARYINGS}vec3 slope = vec3(0.0);\n${shader.fragmentShader}`
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
  if (!(${is(GRAIN.plain)})) {
    bool upright = ${is(GRAIN.woodY)};
    bool wood = upright || ${is(GRAIN.woodX)};
    // Wood runs along x in its tile, so upright timber swaps x and y on the way in and out.
    vec3 q = (upright ? vP.yxz : vP) + vShift;
    vec3 w = pow(abs(normalize(upright ? vO.yxz : vO)), vec3(4.0));
    w /= w.x + w.y + w.z;
    float layer = wood ? ${layer('wood')} : ${layer('stone')};
    float zoom = wood ? 2.0 : 1.6;
    vec4 top = tile(q.xz * zoom, layer);
    vec4 front = tile(q.xy * zoom, layer);
    vec4 side = wood ? vec4(0.0) : tile(q.zy * zoom, layer);
    vec4 d = top * w.y + front * w.z + side * w.x;
    slope = vec3(top.x, 0.0, top.y) * w.y + vec3(front.xy, 0.0) * w.z + vec3(0.0, side.y, side.x) * w.x;
    if (upright) slope = slope.yxz;
    if (!wood) d.z *= 1.25;
    // Damp and dust settle low down.
    diffuseColor.rgb *= toned(d) * mix(0.62, 1.0, smoothstep(0.0, 0.22, vP.y));
  }`,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `#include <normal_fragment_maps>
  normal = normalize(normal - vTurn * slope * 1.5);`,
        )
        .replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>
  vec3 toFlame = vec3(0.0, ${f(FLAME)}, 0.0) - vP;
  if (${is(GRAIN.plain)}) {
    // A pane is brightest round the flame and more orange toward its frame.
    float r = length(vec2(abs(vO.x) < 0.5 ? toFlame.x : toFlame.z, 0.8 * toFlame.y));
    diffuseColor.rgb *= 0.35;
    totalEmissiveRadiance += mix(vec3(1.0, 0.86, 0.52), vec3(1.0, 0.45, 0.10), smoothstep(0.0, 0.17, r)) * (0.75 + 0.5 * uGlow);
  } else if (${is(GRAIN.lit)}) {
    float near = 1.0 / (1.0 + 22.0 * dot(toFlame, toFlame));
    float faces = 0.25 + 0.75 * max(0.0, dot(normalize(vO), normalize(toFlame)));
    totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.55, 0.18) * near * faces * 2.6 * uGlow;
  }`,
        )
  }
  return material
}
