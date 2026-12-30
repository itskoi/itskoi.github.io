import {
  BoxGeometry,
  type BufferGeometry,
  CylinderGeometry,
  Euler,
  Float32BufferAttribute,
  IcosahedronGeometry,
  Matrix4,
  Quaternion,
  Vector3,
} from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { paint } from '../palette'
import { mulberry32 } from '../random'
import { at, type Levels } from './detailed'
import { uv } from './leaves'

export const DECOR = ['rocks', 'boulder', 'cairn', 'lantern', 'bench']
// What a part is made of: stone, stone near a flame, wood with its grain along x or y, or plain.
export const GRAIN = { stone: 0, lit: 1, woodX: 2, woodY: 3, plain: 4 }
export const FLAME = 0.87 // metres up the lantern
type At = {
  x?: number
  y?: number
  z?: number
  rx?: number
  ry?: number
  sx?: number
  sy?: number
  sz?: number
}

function part(g: BufferGeometry, color: string, stuff: number, p: At = {}) {
  g.applyMatrix4(
    new Matrix4().compose(
      new Vector3(p.x ?? 0, p.y ?? 0, p.z ?? 0),
      new Quaternion().setFromEuler(new Euler(p.rx ?? 0, p.ry ?? 0, 0)),
      new Vector3(p.sx ?? 1, p.sy ?? 1, p.sz ?? 1),
    ),
  )
  const out = g.index ? g.toNonIndexed() : g
  // Stones stand flat on the ground instead of dipping into it.
  const pos = out.getAttribute('position')
  for (let i = 0; i < pos.count; i++) pos.setY(i, Math.max(0, pos.getY(i)))
  const n = pos.count
  const c = paint(color)
  const white = uv('white')
  out.setAttribute(
    'color',
    new Float32BufferAttribute(Array.from({ length: n }, () => [c.r, c.g, c.b]).flat(), 3),
  )
  out.setAttribute('grain', new Float32BufferAttribute(new Array(n).fill(stuff), 1))
  // Brush avatars draw these with the leaf material, which needs its white patch and no flutter.
  out.setAttribute(
    'uv',
    new Float32BufferAttribute(Array.from({ length: n }, () => [white.u0, white.v0]).flat(), 2),
  )
  out.setAttribute('flutter', new Float32BufferAttribute(n, 1))
  return out
}

// A weathered stone inside a unit ball: worn flat by a few cuts, its corners rounded off.
function worn(seed: number, detail: number, cuts = 11): BufferGeometry {
  const rand = mulberry32(seed)
  const planes = Array.from({ length: cuts }, (_, i) => {
    const y = 1 - (2 * (i + 0.5)) / cuts
    const a = i * 2.39996 + rand() * 0.9
    const r = Math.sqrt(1 - y * y)
    return { n: new Vector3(Math.cos(a) * r, y, Math.sin(a) * r), d: 0.7 + rand() * 0.24 }
  })
  const raw = new IcosahedronGeometry(1, detail)
  raw.deleteAttribute('uv')
  raw.deleteAttribute('normal')
  const g = mergeVertices(raw, 1e-4)
  const pos = g.getAttribute('position')
  const v = new Vector3()
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).normalize()
    let sum = 1
    for (const p of planes) {
      const k = v.dot(p.n)
      if (k > 0.05) sum += (k / p.d) ** 16
    }
    const bump =
      1 + 0.025 * Math.sin(v.x * 7 + seed) * Math.sin(v.y * 6 + 2 * seed) * Math.sin(v.z * 8)
    v.multiplyScalar(Math.min(1, sum ** (-1 / 16) * bump))
    pos.setXYZ(i, v.x, v.y, v.z)
  }
  g.computeVertexNormals()
  return g
}
const box = (w: number, h: number, d: number, r: number) => new RoundedBoxGeometry(w, h, d, 2, r)

// A roof of four sides that flares a little at the eaves.
function roof() {
  const g = new CylinderGeometry(0.03, 0.44, 0.3, 4, 6).toNonIndexed()
  const pos = g.getAttribute('position')
  for (let i = 0; i < pos.count; i++) {
    const t = (pos.getY(i) + 0.15) / 0.3
    const k = 1 - 0.22 * Math.sin(Math.PI * t)
    pos.setX(i, pos.getX(i) * k)
    pos.setZ(i, pos.getZ(i) * k)
  }
  g.computeVertexNormals()
  return g
}

const POST: Levels<number> = [16, 16, 16, 20, 24]
const ROCK: Levels<number> = [7, 7, 7, 8, 9]
const BIG: Levels<number> = [10, 10, 10, 11, 12]

const BUILD: Record<string, (d: number) => BufferGeometry[]> = {
  rocks: (d) => [
    part(worn(3, at(d, ROCK)), '#a9a79a', GRAIN.stone, { y: 0.24, sx: 0.44, sy: 0.33, sz: 0.38 }),
    part(worn(8, at(d, ROCK)), '#918f84', GRAIN.stone, {
      x: 0.45,
      z: 0.15,
      y: 0.14,
      sx: 0.29,
      sy: 0.21,
      sz: 0.25,
      ry: 1,
    }),
    part(worn(15, at(d, ROCK)), '#a09c8e', GRAIN.stone, {
      x: -0.3,
      z: 0.36,
      y: 0.09,
      sx: 0.2,
      sy: 0.14,
      sz: 0.18,
      ry: 2,
    }),
    part(worn(21, 4), '#aba79a', GRAIN.stone, {
      x: 0.15,
      z: -0.4,
      y: 0.05,
      sx: 0.11,
      sy: 0.08,
      sz: 0.1,
    }),
  ],
  boulder: (d) => [
    part(worn(12, at(d, BIG), 13), '#a5a397', GRAIN.stone, {
      y: 0.36,
      sx: 0.66,
      sy: 0.48,
      sz: 0.56,
    }),
  ],
  cairn: (d) => {
    const rand = mulberry32(9)
    let y = 0
    return Array.from({ length: 5 }, (_, i) => {
      const r = 0.34 * 0.78 ** i
      const half = 0.075 * 0.92 ** i
      y += half * 0.92
      const g = part(
        worn(30 + i, at(d, ROCK) - 1, 9),
        ['#a9a79a', '#98958a', '#b4b0a2'][i % 3],
        GRAIN.stone,
        {
          x: (rand() - 0.5) * 0.05,
          z: (rand() - 0.5) * 0.05,
          y,
          sx: r,
          sy: half * 1.12,
          sz: r * 0.9,
          ry: rand() * 3.1,
        },
      )
      y += half * 0.92
      return g
    })
  },
  lantern: (d) => [
    part(box(0.5, 0.12, 0.5, 0.02), '#9f9d92', GRAIN.lit, { y: 0.06 }),
    part(box(0.3, 0.05, 0.3, 0.015), '#a9a79b', GRAIN.lit, { y: 0.14 }),
    part(new CylinderGeometry(0.085, 0.115, 0.56, at(d, POST)), '#b1aea1', GRAIN.lit, { y: 0.42 }),
    part(box(0.42, 0.05, 0.42, 0.015), '#a9a79b', GRAIN.lit, { y: 0.71 }),
    ...[-1, 1].flatMap((x) =>
      [-1, 1].map((z) =>
        part(box(0.09, 0.28, 0.09, 0.012), '#bab7aa', GRAIN.lit, {
          x: x * 0.135,
          z: z * 0.135,
          y: FLAME,
        }),
      ),
    ),
    part(new BoxGeometry(0.27, 0.24, 0.27), '#f2c35a', GRAIN.plain, { y: FLAME }),
    part(roof(), '#96948a', GRAIN.lit, { y: 1.16, ry: Math.PI / 4 }),
    part(worn(44, 3, 6), '#a5a398', GRAIN.lit, { y: 1.33, sx: 0.055, sy: 0.06, sz: 0.055 }),
  ],
  bench: () => [
    ...[-0.15, 0, 0.15].map((z, i) =>
      part(box(1.4, 0.055, 0.125, 0.012), ['#a98c6c', '#b49677', '#a28566'][i], GRAIN.woodX, {
        y: 0.45,
        z,
      }),
    ),
    ...[0.62, 0.78].map((y, i) =>
      part(box(1.4, 0.115, 0.045, 0.012), ['#9d8061', '#a88b6b'][i], GRAIN.woodX, {
        y,
        z: -0.2 - (y - 0.62) * 0.15,
        rx: -0.15,
      }),
    ),
    ...[-0.6, 0.6].flatMap((x) => [
      part(box(0.075, 0.43, 0.075, 0.01), '#7f654b', GRAIN.woodY, { x, y: 0.215, z: 0.17 }),
      part(box(0.075, 0.84, 0.06, 0.01), '#7f654b', GRAIN.woodY, { x, y: 0.42, z: -0.25 }),
      part(box(0.06, 0.06, 0.42, 0.01), '#7f654b', GRAIN.woodY, { x, y: 0.392, z: -0.03 }),
    ]),
  ],
}
export const isDecor = (id: string) => DECOR.includes(id)

// The decorations from level 3; below it they are the plain ones in models.ts.
export const decor = (id: string, detail: number) => mergeGeometries(BUILD[id](detail))
