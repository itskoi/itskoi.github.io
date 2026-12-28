import {
  BufferAttribute,
  BufferGeometry,
  CapsuleGeometry,
  CircleGeometry,
  CylinderGeometry,
  DodecahedronGeometry,
  Mesh,
  ShaderMaterial,
  SphereGeometry,
  type Vector3,
} from 'three'
import { BARE, CELL, GRID, HALF } from '../garden'
import { at } from '../models/detailed'
import { mix, type Part, put, solid, step } from '../models/soft'
import { mulberry32 } from '../random'
import { distanceField, SMOOTH_FROM, sample } from './ground'

const WATER = 3
export const CLUMP_KINDS = ['sedge', 'iris', 'bulrush'] as const
export type ClumpKind = (typeof CLUMP_KINDS)[number]

// Everything a pond grows, laid per cell. `cell` is the Water cell it belongs to.
type Spot = { cell: number; x: number; z: number; turn: number }
export type PondLife = {
  pads: (Spot & { size: number; tone: number })[]
  lilies: (Spot & { pink: boolean })[]
  pebbles: (Spot & { size: number; tone: number })[]
  clumps: (Spot & { kind: ClumpKind; size: number })[]
}

const SIDES = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
] as const

// Pads float on open water; pebbles and clumps of sedge, iris and bulrush line the bank, the
// plants in patches three cells long. Each cell seeds its own, and looks only at which of its
// neighbours are water or painted ground, so painting elsewhere never moves a thing.
export function pondLife(ground: Uint8Array, detail: number): PondLife {
  const life: PondLife = { pads: [], lilies: [], pebbles: [], clumps: [] }
  if (detail < SMOOTH_FROM) return life
  const cellAt = (x: number, z: number) =>
    x < 0 || z < 0 || x >= GRID || z >= GRID ? BARE : ground[z * GRID + x]
  for (let cell = 0; cell < ground.length; cell++) {
    if (ground[cell] !== WATER) continue
    const [ix, iz] = [cell % GRID, Math.floor(cell / GRID)]
    const [cx, cz] = [-HALF + ix * CELL + CELL / 2, -HALF + iz * CELL + CELL / 2]
    const rand = mulberry32(cell * 7919 + 41)
    const sides = SIDES.filter(([dx, dz]) => {
      const g = cellAt(ix + dx, iz + dz)
      return g !== WATER && g !== BARE
    })
    const open = [-1, 0, 1].every((dz) =>
      [-1, 0, 1].every((dx) => cellAt(ix + dx, iz + dz) === WATER),
    )
    if (open && rand() < 0.5)
      for (let i = 0; i < 2 + Math.floor(rand() * 4); i++) {
        const size = 0.07 + rand() * 0.08
        const [x, z] = [cx + (rand() - 0.5) * 0.34, cz + (rand() - 0.5) * 0.34]
        life.pads.push({ cell, x, z, turn: rand() * Math.PI * 2, size, tone: rand() })
        if (rand() < 0.3)
          life.lilies.push({
            cell,
            x: x + (rand() - 0.5) * size * 0.6,
            z: z + (rand() - 0.5) * size * 0.6,
            turn: rand() * Math.PI * 2,
            pink: rand() < 0.45,
          })
      }
    for (const [dx, dz] of sides) {
      if (rand() < 0.4) continue
      for (let k = 0; k < 1 + Math.floor(rand() * 3); k++) {
        const along = (rand() - 0.5) * CELL
        const out = 0.16 + rand() * 0.1
        life.pebbles.push({
          cell,
          x: cx + dx * out + dz * along,
          z: cz + dz * out + dx * along,
          turn: rand() * Math.PI * 2,
          size: 0.035 + rand() * 0.05,
          tone: rand(),
        })
      }
    }
    const patch = mulberry32(Math.floor(ix / 3) * 131 + Math.floor(iz / 3) * 977)()
    if (sides.length && patch > 0.35) {
      const [dx, dz] = sides[0]
      life.clumps.push({
        cell,
        x: cx + dx * 0.1 + (rand() - 0.5) * 0.15,
        z: cz + dz * 0.1 + (rand() - 0.5) * 0.15,
        turn: rand() * Math.PI * 2,
        kind: patch > 0.85 ? 'bulrush' : patch > 0.68 ? 'iris' : 'sedge',
        size: 0.85 + rand() * 0.3,
      })
    }
  }
  return life
}

// A thin leaf blade bending outward, narrowing to its tip.
function blade(h: number, w: number, lean: number) {
  const pos: number[] = []
  const idx: number[] = []
  const N = 5
  for (let s = 0; s <= N; s++) {
    const t = s / N
    const x = lean * h * t * t
    const y = h * t * (1 - 0.25 * lean * lean * t)
    const half = (w / 2) * (1 - t) ** 0.8
    pos.push(x, y, -half, x, y, half)
    if (s < N) idx.push(s * 2, s * 2 + 1, s * 2 + 2, s * 2 + 1, s * 2 + 3, s * 2 + 2)
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}
const leafGreen = (base: string, tip: string, h: number) => (p: Vector3) =>
  mix(base, tip, step(0, h, p.y))
const ball = (d: number) => new SphereGeometry(1, at(d, [6, 8, 8, 10, 12]), 6)

function sedge(rand: () => number): Part[] {
  return Array.from({ length: 10 + Math.floor(rand() * 7) }, () => {
    const h = 0.35 + rand() * 0.35
    return put(blade(h, 0.014, 0.25 + rand() * 0.5), leafGreen('#556f34', '#a4a65c', h), {
      ry: rand() * Math.PI * 2,
      x: (rand() - 0.5) * 0.08,
      z: (rand() - 0.5) * 0.08,
    })
  })
}

// Yellow flag: a fan of sword leaves and one or two stems of yellow flowers.
function iris(rand: () => number, d: number): Part[] {
  const fan = rand() * Math.PI
  const parts = Array.from({ length: 6 + Math.floor(rand() * 4) }, (_, i) => {
    const h = 0.5 + rand() * 0.3
    const lean = (i % 2 ? 1 : -1) * (0.08 + rand() * 0.15)
    return put(blade(h, 0.028, lean), leafGreen('#4f6e3a', '#7f9a55', h), {
      ry: fan + (i % 2 ? 0 : Math.PI),
      x: (rand() - 0.5) * 0.06,
    })
  })
  for (let f = 0; f < 1 + Math.floor(rand() * 2); f++) {
    const h = 0.62 + rand() * 0.18
    const [x, z] = [(rand() - 0.5) * 0.08, (rand() - 0.5) * 0.08]
    parts.push(put(new CylinderGeometry(0.003, 0.004, h, 5), '#5f7a3e', { x, z, y: h / 2 }))
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2 + rand()
      parts.push(
        put(ball(d), (p) => mix('#e9c53a', '#c98a22', step(0, -0.5, p.y)), {
          x: x + Math.cos(a) * 0.022,
          z: z - Math.sin(a) * 0.022,
          y: h - 0.005,
          ry: a,
          rz: -0.9,
          sx: 0.032,
          sy: 0.004,
          sz: 0.015,
        }),
        put(ball(d), '#f0d44c', {
          x: x + Math.cos(a + 1) * 0.008,
          z: z - Math.sin(a + 1) * 0.008,
          y: h + 0.02,
          ry: a + 1,
          rz: 1.2,
          sx: 0.022,
          sy: 0.004,
          sz: 0.01,
        }),
      )
    }
  }
  return parts
}

function bulrush(rand: () => number, d: number): Part[] {
  const parts: Part[] = []
  for (let i = 0; i < 3 + Math.floor(rand() * 3); i++) {
    const h = 0.95 + rand() * 0.45
    const [x, z] = [(rand() - 0.5) * 0.1, (rand() - 0.5) * 0.1]
    parts.push(
      put(new CylinderGeometry(0.004, 0.006, h, 6), '#6f7f45', { x, z, y: h / 2 }),
      put(
        new CapsuleGeometry(0.017, 0.11, 4, at(d, [6, 8, 8, 10, 12])),
        (p) => mix('#5e3f26', '#7a5536', step(-0.05, 0.05, p.y) * 0.4),
        { x, z, y: h * 0.82 },
      ),
    )
  }
  for (let i = 0; i < 6; i++) {
    const h = 0.7 + rand() * 0.4
    parts.push(
      put(blade(h, 0.02, 0.15 + rand() * 0.35), leafGreen('#5a7238', '#9aa05a', h), {
        ry: rand() * Math.PI * 2,
      }),
    )
  }
  return parts
}

// One clump of a kind, standing on the ground at its middle; the garden turns and sizes each.
export function clump(kind: ClumpKind, detail: number) {
  const rand = mulberry32(CLUMP_KINDS.indexOf(kind) * 101 + 7)
  return solid(
    kind === 'sedge' ? sedge(rand) : kind === 'iris' ? iris(rand, detail) : bulrush(rand, detail),
    detail,
  )
}

// A lily pad 1 m across, notched, its rim lifted and its veins darker; the garden scales each
// one in x and z only, so the rim keeps its height.
export function lilyPad(detail: number) {
  const notch = 0.45
  const g = new CircleGeometry(1, at(detail, [12, 16, 24, 28, 36]), notch / 2, Math.PI * 2 - notch)
  g.rotateX(-Math.PI / 2)
  const pos = g.getAttribute('position')
  for (let i = 0; i < pos.count; i++)
    pos.setY(i, 0.018 + 0.008 * step(0.75, 1, Math.hypot(pos.getX(i), pos.getZ(i))))
  g.computeVertexNormals()
  return solid(
    [
      {
        geometry: g,
        paint: (p) => {
          const d = Math.hypot(p.x, p.z)
          const vein =
            step(0.7, 1, Math.abs(Math.sin(Math.atan2(p.z, p.x) * 9))) * step(0.15, 0.4, d) * 0.25
          return mix('#4f7a34', '#7aa04c', d * 0.7).lerp(mix('#3a5a28', '#3a5a28', 0), vein)
        },
      },
    ],
    detail,
  )
}

// A cupped water lily: two rings of petals round a yellow middle, white or pink-tipped.
export function waterLily(pink: boolean, detail: number) {
  const petal = (p: Vector3) =>
    pink ? mix('#f6efe8', '#e88aaa', step(0, 0.03, p.y)) : mix('#f8f5ee', '#f2eee4', 1)
  const parts: Part[] = []
  for (const [n, tilt, len, y] of [
    [10, 0.45, 0.04, 0.03],
    [8, 0.95, 0.032, 0.036],
  ] as const)
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2 + (n === 8 ? 0.3 : 0)
      parts.push(
        put(ball(detail), petal, {
          x: Math.cos(a) * len * 0.45,
          z: -Math.sin(a) * len * 0.45,
          y,
          ry: a,
          rz: tilt,
          sx: len * 0.55,
          sy: 0.004,
          sz: len * 0.22,
        }),
      )
    }
  parts.push(put(new SphereGeometry(0.012, 10, 8), '#e8c240', { y: 0.042, sy: 0.7 }))
  return solid(parts, detail)
}

// A pebble 1 m across, flattened; the garden sizes and tints each one.
export function pebble(detail: number) {
  return solid([put(new DodecahedronGeometry(1, 1), '#8a8274', { sy: 0.5, sz: 0.8 })], detail)
}

// The surface over every Water cell: the sky's sheen at a low angle, faint drifting wavelets and
// a few twinkles, all fading out over the bank. Still when the time is.
export function pondSurface(ground: Uint8Array, time: { value: number }) {
  const wet = distanceField(ground, WATER)
  const pos: number[] = []
  const depth: number[] = []
  for (let cell = 0; cell < ground.length; cell++) {
    if (ground[cell] !== WATER) continue
    const [ix, iz] = [cell % GRID, Math.floor(cell / GRID)]
    for (const [a, b] of [
      [0, 0],
      [0, 1],
      [1, 0],
      [1, 0],
      [0, 1],
      [1, 1],
    ]) {
      pos.push(-HALF + (ix + a) * CELL, 0.012, -HALF + (iz + b) * CELL)
      depth.push(sample(wet, ix + a, iz + b))
    }
  }
  if (!pos.length) return null
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3))
  g.setAttribute('depth', new BufferAttribute(new Float32Array(depth), 1))
  const material = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uTime: time },
    vertexShader: `
      attribute float depth;
      varying float vDepth;
      varying vec2 vP;
      void main() {
        vDepth = depth;
        vP = position.xz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform float uTime;
      varying float vDepth;
      varying vec2 vP;
      float hash(vec2 c) { return fract(sin(dot(c, vec2(12.9898, 78.233))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
      }
      void main() {
        vec3 V = normalize(cameraPosition - vec3(vP.x, 0.0, vP.y));
        float tilt = 0.06 * (sin(dot(vP, vec2(0.8, 0.6)) * 7.0 - uTime * 1.2)
          + sin(dot(vP, vec2(-0.6, 0.8)) * 9.5 - uTime * 0.95));
        float sheen = pow(clamp(1.0 - V.y + tilt, 0.0, 1.0), 2.6);
        // Wavelets: contours of slow noise stretched across the breeze.
        vec2 r = mat2(0.82, -0.57, 0.57, 0.82) * vP;
        float n = noise(r * vec2(1.6, 6.5) + vec2(uTime * 0.18, uTime * 0.6)) * 0.65
                + noise(r * vec2(3.1, 11.0) - vec2(uTime * 0.1, uTime * 0.9)) * 0.35;
        float lines = smoothstep(0.035, 0.0, abs(n - 0.55)) * 0.8;
        vec2 q = vP * 9.0 + vec2(uTime * 0.1, -uTime * 0.08);
        float h = hash(floor(q));
        float twinkle = step(0.985, h) * smoothstep(0.22, 0.0, length(fract(q) - 0.5))
          * (0.5 + 0.5 * sin(h * 70.0 + uTime * 2.2));
        float a = (sheen * 0.5 + lines * 0.16 + twinkle * 0.6) * smoothstep(0.25, 0.7, vDepth);
        gl_FragColor = vec4(vec3(0.95, 0.96, 0.94), a);
      }`,
  })
  return new Mesh(g, material)
}
