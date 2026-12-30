import {
  BoxGeometry,
  type BufferGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DodecahedronGeometry,
  Float32BufferAttribute,
  BufferGeometry as Geometry,
  IcosahedronGeometry,
  Matrix4,
  Quaternion,
  Vector3,
} from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { Species } from '@/pomo/session'
import { paint } from '../palette'
import { mulberry32 } from '../random'
import { isRig, RIG_IDS, restModel } from './animals'
import { decor, isDecor } from './decor'
import {
  at,
  bamboo as bambooClump,
  CABBAGE_TREE,
  conifer,
  DATE_PALM,
  PLANTS,
  palm,
  rosette,
  SCOTS_PINE,
  SCREW_PINE,
  Sink,
  THONG,
  TREE_STYLES,
  tree,
} from './detailed'
import { bake } from './shade'

type Part = { geometry: BufferGeometry; color: string }
type Place = {
  x?: number
  y?: number
  z?: number
  sx?: number
  sy?: number
  sz?: number
  rx?: number
  ry?: number
  rz?: number
}

function placed(geometry: BufferGeometry, color: string, p: Place = {}): Part {
  const m = new Matrix4().compose(
    new Vector3(p.x ?? 0, p.y ?? 0, p.z ?? 0),
    new Quaternion()
      .setFromAxisAngle(new Vector3(0, 1, 0), p.ry ?? 0)
      .multiply(
        new Quaternion()
          .setFromAxisAngle(new Vector3(1, 0, 0), p.rx ?? 0)
          .multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), p.rz ?? 0)),
      ),
    new Vector3(p.sx ?? 1, p.sy ?? 1, p.sz ?? 1),
  )
  return { geometry: geometry.applyMatrix4(m), color }
}

// One geometry per model, flat-shaded through per-face normals and coloured per vertex.
function build(parts: Part[]): BufferGeometry {
  const flat = parts.map(({ geometry, color }) => {
    const g = geometry.index ? geometry.toNonIndexed() : geometry
    g.deleteAttribute('uv')
    g.deleteAttribute('normal')
    const c = paint(color)
    const n = g.getAttribute('position').count
    g.setAttribute(
      'color',
      new Float32BufferAttribute(Array.from({ length: n }, () => [c.r, c.g, c.b]).flat(), 3),
    )
    return g
  })
  const merged = mergeGeometries(flat)
  merged.computeVertexNormals()
  return merged
}

// A thin bent blade: two triangles from the ground to a leaning tip.
function blade(height: number, width: number, lean: number): BufferGeometry {
  const g = new Geometry()
  const mid = height * 0.55
  g.setAttribute(
    'position',
    new Float32BufferAttribute(
      [
        -width,
        0,
        0,
        width,
        0,
        0,
        width * 0.5,
        mid,
        lean * 0.35,
        -width,
        0,
        0,
        width * 0.5,
        mid,
        lean * 0.35,
        0,
        height,
        lean,
      ],
      3,
    ),
  )
  return g
}

function tuft(o: {
  blades: number
  height: number
  spread: number
  colors: string[]
  seed: number
  plumes?: string
}) {
  const rand = mulberry32(o.seed)
  const parts: Part[] = []
  for (let i = 0; i < o.blades; i++) {
    const h = o.height * (0.7 + rand() * 0.3)
    const color = o.colors[i % o.colors.length]
    parts.push(
      placed(blade(h, 0.02, o.spread * (0.5 + rand() * 0.5)), color, {
        ry: (i / o.blades) * Math.PI * 2 + rand() * 0.4,
      }),
    )
    if (o.plumes && i % 2 === 0) {
      const a = (i / o.blades) * Math.PI * 2
      parts.push(
        placed(new IcosahedronGeometry(0.035, 0), o.plumes, {
          x: Math.sin(a) * o.spread * 0.8,
          z: Math.cos(a) * o.spread * 0.8,
          y: h * 0.95,
          sy: 2.4,
        }),
      )
    }
  }
  return parts
}

function flower(head: Part[], height: number) {
  return [
    placed(new CylinderGeometry(0.008, 0.012, height, 4), '#6f8f5a', { y: height / 2 }),
    placed(blade(height * 0.4, 0.025, 0.12), '#6f8f5a', { ry: 0.3 }),
    placed(blade(height * 0.35, 0.025, 0.12), '#7fa362', { ry: 2.6 }),
    ...head,
  ]
}

const trunk = (height: number, radius: number, color: string) =>
  placed(new CylinderGeometry(radius * 0.7, radius, height, 6), color, { y: height / 2 })

const crown = (o: {
  y: number
  w: number
  h: number
  top: string
  under: string
  seed: number
}) => {
  const rand = mulberry32(o.seed)
  const parts = [
    placed(new IcosahedronGeometry(1, 0), o.under, { y: o.y, sx: o.w, sy: o.h * 0.8, sz: o.w }),
  ]
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + rand()
    parts.push(
      placed(new IcosahedronGeometry(1, 0), o.top, {
        x: Math.sin(a) * o.w * 0.45,
        z: Math.cos(a) * o.w * 0.45,
        y: o.y + o.h * 0.35,
        sx: o.w * 0.6,
        sy: o.h * 0.6,
        sz: o.w * 0.6,
        ry: rand() * 3,
      }),
    )
  }
  return parts
}

type BallTree = { top: string; under: string; bark: string; w: number; h: number; trunk: number }
const TREES: Record<'phuong' | 'mai' | 'dao' | 'banglang' | 'da', BallTree> = {
  phuong: { top: '#d9533b', under: '#5f8a3e', bark: '#7a5636', w: 1.9, h: 0.9, trunk: 2.3 },
  mai: { top: '#f0c040', under: '#c4921f', bark: '#5b3e26', w: 1.2, h: 1.0, trunk: 1.4 },
  dao: { top: '#f2a7bb', under: '#c9718b', bark: '#5b3e26', w: 1.3, h: 1.05, trunk: 1.5 },
  banglang: { top: '#b68fd8', under: '#6f9a45', bark: '#5b3e26', w: 1.4, h: 1.0, trunk: 1.6 },
  da: { top: '#5f8a3e', under: '#4f7a35', bark: '#6b5a48', w: 2.6, h: 1.0, trunk: 2.0 },
}

// Low-poly Thông: three stacked cones on a short trunk.
const pineDraft = (bark = '#55443a', greens = ['#4a7544', '#52804a', '#5c8a52']): Part[] => [
  trunk(1.2, 0.14, bark),
  placed(new ConeGeometry(1.2, 1.8, 6), greens[0], { y: 1.6 }),
  placed(new ConeGeometry(0.95, 1.6, 6), greens[1], { y: 2.6 }),
  placed(new ConeGeometry(0.65, 1.4, 6), greens[2], { y: 3.6 }),
]

// Low-poly Dừa: a leaning trunk with flat fronds fanned out from its top.
function palmDraft(bark = '#8a7a62', green = '#7fae5e', height = 4, lean = 0.15): Part[] {
  const top = new Vector3(-Math.sin(lean) * height, Math.cos(lean) * height, 0)
  const parts = [
    placed(new CylinderGeometry(0.1, 0.14, height, 6), bark, {
      x: top.x / 2,
      y: top.y / 2 + 0.03,
      rz: lean,
    }),
  ]
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2
    const rz = 1.9
    const dir = new Vector3(-Math.sin(rz) * Math.cos(a), Math.cos(rz), Math.sin(rz) * Math.sin(a))
    const at = top.clone().addScaledVector(dir, 0.9)
    parts.push(
      placed(new ConeGeometry(0.25, 1.8, 4), green, {
        x: at.x,
        y: at.y,
        z: at.z,
        ry: a,
        rz,
        sx: 1,
        sz: 0.25,
      }),
    )
  }
  return parts
}

function bamboo(seed: number) {
  const rand = mulberry32(seed)
  const parts: Part[] = []
  for (let i = 0; i < 7; i++) {
    const a = rand() * Math.PI * 2
    const r = rand() * 0.45
    const h = 3.2 + rand() * 1.2
    const x = Math.sin(a) * r
    const z = Math.cos(a) * r
    parts.push(
      placed(new CylinderGeometry(0.04, 0.05, h, 5), i % 2 ? '#7fa04e' : '#6b8f3f', {
        x,
        z,
        y: h / 2,
      }),
    )
    parts.push(
      placed(new ConeGeometry(0.35, 0.9, 5), '#5f8a3e', {
        x: x * 1.6,
        z: z * 1.6,
        y: h - 0.2,
        rz: 0.4 * (rand() - 0.5),
      }),
    )
  }
  return parts
}

// The garden trees' level-1 drafts, in their own colours.
const GARDEN_TREES: Record<string, BallTree> = {
  mespilus: { top: '#ece8dc', under: '#6f8a3c', bark: '#6b5a4c', w: 1.3, h: 1.1, trunk: 1.2 },
  birch: { top: '#8aa04a', under: '#7d9440', bark: '#d9d4c7', w: 1.0, h: 1.5, trunk: 2.6 },
  paperbark: { top: '#6b8540', under: '#5f7a35', bark: '#a5452a', w: 1.5, h: 1.1, trunk: 1.6 },
  crabapple: { top: '#f2a7bd', under: '#6f8a3c', bark: '#5a4232', w: 1.7, h: 0.9, trunk: 1.3 },
  katsura: { top: '#7a9450', under: '#6f8a4a', bark: '#5e5046', w: 1.3, h: 1.6, trunk: 2.2 },
  ironwood: { top: '#6a8038', under: '#5d7430', bark: '#6e6258', w: 2.2, h: 1.1, trunk: 1.5 },
  rowan: { top: '#718b40', under: '#647e36', bark: '#6a625a', w: 1.1, h: 1.4, trunk: 2.1 },
}

const ballTree = (t: BallTree): Part[] => [
  trunk(t.trunk, 0.14, t.bark),
  ...crown({ y: t.trunk + t.h * 0.4, w: t.w, h: t.h, top: t.top, under: t.under, seed: 9 }),
]

function gardenTree(id: string): Part[] {
  if (id === 'scotspine') return pineDraft('#c0703a', ['#3d6650', '#476f56', '#507a5c'])
  if (id === 'datepalm') return palmDraft('#7a6650', '#5a8a42', 3.6, 0)
  if (id === 'cabbage') return palmDraft('#7a6a58', '#7f9852', 3.6, 0.06)
  if (id === 'screwpine') return palmDraft('#857460', '#628844', 3.0, 0.18)
  return ballTree(GARDEN_TREES[id])
}

function matureTree(species: Species): Part[] {
  if (species === 'tre') return bamboo(4)
  if (species === 'thong') return pineDraft()
  if (species === 'dua') return palmDraft()
  // A v1 species with no v2 model yet grows as a Phượng rather than failing.
  const t = TREES[species as keyof typeof TREES] ?? TREES.phuong
  return [
    trunk(t.trunk, 0.14, t.bark),
    ...crown({ y: t.trunk + t.h * 0.4, w: t.w, h: t.h, top: t.top, under: t.under, seed: 9 }),
  ]
}

export function treeModel(species: Species, stage: number, detail = 1): BufferGeometry {
  if (stage === 0)
    return build([
      placed(new DodecahedronGeometry(0.18, 0), '#8a6a48', { y: 0.05, sy: 0.4 }),
      placed(new IcosahedronGeometry(0.05, 0), '#7a5636', { y: 0.12 }),
    ])
  if (stage === 1)
    return build([
      placed(new CylinderGeometry(0.015, 0.02, 0.45, 4), '#6f8f5a', { y: 0.22 }),
      placed(new IcosahedronGeometry(0.09, 0), '#7fa362', { x: 0.07, y: 0.42, sy: 0.5 }),
      placed(new IcosahedronGeometry(0.08, 0), '#7fa362', { x: -0.06, y: 0.36, sy: 0.5 }),
    ])
  const g =
    detail === 1
      ? build(matureTree(species))
      : model(MODEL_IDS.includes(species) ? species : 'phuong', detail)
  if (stage === 2) g.scale(0.5, 0.5, 0.5)
  return g
}

// A box, bevelled from level 3 so the corgi reads soft rather than blocky.
const soft = (d: number, w: number, h: number, depth: number) =>
  d >= 3
    ? new RoundedBoxGeometry(w, h, depth, at(d, [1, 1, 1, 2, 3]), Math.min(w, h, depth) * 0.3)
    : new BoxGeometry(w, h, depth)

type Coat = { coat: string; pale: string; dark: string }
const CORGI: Coat = { coat: '#d98b45', pale: '#f3ece0', dark: '#b86f32' }
const RETRIEVER: Coat = { coat: '#d9a55b', pale: '#ecd3a0', dark: '#b98a45' }
const SHORTHAIR: Coat = { coat: '#454346', pale: '#4f4d50', dark: '#3c3b3d' }

// The pets' draft: the corgi's soft boxes in another coat and size. From level 2 the garden swaps
// it for the pet's own model once that has loaded.
function pet(d: number, c: Coat, k: number): Part[] {
  return [
    placed(soft(d, 0.55, 0.22, 0.26), c.coat, { y: 0.24 }),
    placed(new BoxGeometry(0.5, 0.08, 0.22), c.pale, { y: 0.15 }),
    placed(soft(d, 0.2, 0.2, 0.2), c.coat, { x: 0.34, y: 0.38 }),
    placed(new BoxGeometry(0.1, 0.08, 0.12), c.pale, { x: 0.47, y: 0.34 }),
    placed(new ConeGeometry(0.05, 0.12, 4), c.dark, { x: 0.32, y: 0.53, z: 0.06 }),
    placed(new ConeGeometry(0.05, 0.12, 4), c.dark, { x: 0.32, y: 0.53, z: -0.06 }),
    ...[
      [0.18, 0.08],
      [0.18, -0.08],
      [-0.18, 0.08],
      [-0.18, -0.08],
    ].map(([x, z]) => placed(new BoxGeometry(0.07, 0.13, 0.07), c.dark, { x, z, y: 0.065 })),
    placed(new IcosahedronGeometry(0.05, 0), c.pale, { x: -0.3, y: 0.3 }),
  ].map((p) => ({ ...p, geometry: p.geometry.scale(k, k, k) }))
}

// Pushes each corner in or out by a seeded amount; corners that share a position move together,
// so the solid stays closed.
function lumpy(g: BufferGeometry, amount: number) {
  if (!amount) return g
  const pos = g.getAttribute('position')
  for (let i = 0; i < pos.count; i++) {
    const [x, y, z] = [pos.getX(i), pos.getY(i), pos.getZ(i)]
    const key =
      (Math.round(x * 1000) * 73856093) ^
      (Math.round(y * 1000) * 19349663) ^
      (Math.round(z * 1000) * 83492791)
    const k = 1 + amount * (2 * mulberry32(key)() - 1)
    pos.setXYZ(i, x * k, y * k, z * k)
  }
  return g
}

// Builders take the detail level; at level 1 each returns exactly the original model.
const BUILDERS: Record<string, (detail: number) => Part[]> = {
  feather: () =>
    tuft({
      blades: 14,
      height: 0.7,
      spread: 0.22,
      colors: ['#c9a45e', '#d8b874', '#b8924d'],
      seed: 1,
      plumes: '#e2cf9a',
    }),
  fescue: () =>
    tuft({
      blades: 16,
      height: 0.28,
      spread: 0.12,
      colors: ['#6f8e9e', '#87a3b1', '#5f7f8f'],
      seed: 2,
    }),
  fountain: () =>
    tuft({
      blades: 14,
      height: 0.6,
      spread: 0.34,
      colors: ['#b9a27a', '#a8916a'],
      seed: 3,
      plumes: '#d8c9a8',
    }),
  allium: () => flower([placed(new IcosahedronGeometry(0.07, 1), '#6d5fbf', { y: 0.62 })], 0.6),
  cone: () =>
    flower(
      [
        placed(new ConeGeometry(0.09, 0.04, 8), '#d8684c', { y: 0.5, rx: Math.PI }),
        placed(new IcosahedronGeometry(0.035, 0), '#5a3a2a', { y: 0.53 }),
      ],
      0.5,
    ),
  fern: () =>
    tuft({ blades: 10, height: 0.35, spread: 0.3, colors: ['#6f9e5c', '#7fae6a'], seed: 6 }),
  lavender: () => [
    ...tuft({ blades: 10, height: 0.25, spread: 0.08, colors: ['#86a878', '#9cba86'], seed: 7 }),
    ...[0, 1, 2, 3, 4].flatMap((i) => {
      const a = (i / 5) * Math.PI * 2
      const [x, z] = [Math.cos(a) * 0.1, Math.sin(a) * 0.1]
      return [
        placed(new CylinderGeometry(0.006, 0.008, 0.55, 4), '#6f8f5a', { x, z, y: 0.275 }),
        placed(new IcosahedronGeometry(0.04, 0), '#9d86d6', { x, z, y: 0.58, sy: 3 }),
      ]
    }),
  ],
  hydrangea: () => [
    placed(new IcosahedronGeometry(0.3, 0), '#6f9a45', { y: 0.2, sy: 0.7 }),
    placed(new IcosahedronGeometry(0.12, 0), '#7f9fe0', { x: 0.12, y: 0.4 }),
    placed(new IcosahedronGeometry(0.12, 0), '#e894bb', { x: -0.12, y: 0.42 }),
    placed(new IcosahedronGeometry(0.11, 0), '#a99ae0', { z: -0.14, y: 0.44 }),
  ],
  phuong: () => matureTree('phuong'),
  mai: () => matureTree('mai'),
  dao: () => matureTree('dao'),
  tre: () => matureTree('tre'),
  banglang: () => matureTree('banglang'),
  da: () => matureTree('da'),
  thong: () => matureTree('thong'),
  dua: () => matureTree('dua'),
  ...Object.fromEntries(
    [...Object.keys(GARDEN_TREES), 'scotspine', 'cabbage', 'datepalm', 'screwpine'].map((id) => [
      id,
      () => gardenTree(id),
    ]),
  ),
  rocks: (d) => [
    placed(new DodecahedronGeometry(0.4, at(d, [0, 0, 1, 1, 2])), '#a9aa9f', { y: 0.27, sy: 0.65 }),
    placed(new DodecahedronGeometry(0.26, at(d, [0, 0, 1, 1, 2])), '#8b8c82', {
      x: 0.45,
      z: 0.15,
      y: 0.17,
      sy: 0.6,
      ry: 1,
    }),
    placed(new DodecahedronGeometry(0.18, at(d, [0, 0, 1, 1, 2])), '#9c9d93', {
      x: -0.3,
      z: 0.35,
      y: 0.12,
      sy: 0.6,
      ry: 2,
    }),
    ...(d >= 3
      ? [
          placed(new DodecahedronGeometry(0.1, 1), '#a3a49a', {
            x: 0.15,
            z: -0.4,
            y: 0.06,
            sy: 0.6,
          }),
        ]
      : []),
  ],
  boulder: (d) => [
    placed(
      lumpy(new DodecahedronGeometry(0.5, at(d, [0, 1, 1, 2, 3])), d >= 3 ? 0.08 : 0),
      '#a9aa9f',
      {
        y: 0.4,
        sx: 1.2,
        sy: 0.75,
      },
    ),
  ],
  cairn: (d) => {
    const rand = mulberry32(9)
    const parts: Part[] = []
    let y = 0
    for (let i = 0; i < at(d, [4, 4, 5, 5, 5]); i++) {
      const r = 0.32 * 0.78 ** i
      const half = 0.07 * 0.9 ** i
      y += half
      parts.push(
        placed(
          new DodecahedronGeometry(r, at(d, [0, 0, 1, 1, 2])),
          ['#a9aa9f', '#9c9d93', '#b4b5aa'][i % 3],
          {
            x: (rand() - 0.5) * 0.04,
            z: (rand() - 0.5) * 0.04,
            y,
            sy: half / r,
            ry: rand() * Math.PI,
          },
        ),
      )
      y += half
    }
    return parts
  },
  lantern: (d) => [
    placed(new BoxGeometry(0.5, 0.12, 0.5), '#9c9d93', { y: 0.06 }),
    placed(new CylinderGeometry(0.09, 0.11, 0.6, at(d, [6, 8, 10, 12, 16])), '#b4b5aa', {
      y: 0.42,
    }),
    placed(new BoxGeometry(0.4, 0.3, 0.4), '#c6c7bc', { y: 0.87 }),
    placed(new BoxGeometry(0.42, 0.18, 0.2), '#f2c35a', { y: 0.87 }),
    placed(new ConeGeometry(0.42, 0.3, 4), '#8b8c82', { y: 1.17, ry: Math.PI / 4 }),
  ],
  bench: (d) => [
    // From level 3 the seat and back are separate slats with gaps between them.
    ...(d >= 3
      ? [
          ...[-0.15, 0, 0.15].map((z) =>
            placed(new BoxGeometry(1.4, 0.06, 0.12), '#b5875a', { y: 0.45, z }),
          ),
          ...[0.62, 0.78].map((y) =>
            placed(new BoxGeometry(1.4, 0.11, 0.05), '#9a7048', {
              y,
              z: -0.2 - (y - 0.62) * 0.15,
              rx: -0.15,
            }),
          ),
        ]
      : [
          placed(new BoxGeometry(1.4, 0.07, 0.45), '#b5875a', { y: 0.45 }),
          placed(new BoxGeometry(1.4, 0.32, 0.06), '#9a7048', { y: 0.72, z: -0.2, rx: -0.15 }),
        ]),
    ...[-0.6, 0.6].flatMap((x) => [
      placed(new BoxGeometry(0.08, 0.45, 0.08), '#6b4a2e', { x, y: 0.22, z: 0.17 }),
      placed(new BoxGeometry(0.08, 0.6, 0.08), '#6b4a2e', { x, y: 0.3, z: -0.17 }),
    ]),
  ],
  corgi: (d) => pet(d, CORGI, 1),
  retriever: (d) => pet(d, RETRIEVER, 1.25),
  shorthair: (d) => pet(d, SHORTHAIR, 0.65),
  // spike: new plants, level-1 drafts
  geranium: () => [
    placed(new IcosahedronGeometry(0.22, 0), '#5f8a48', { y: 0.12, sy: 0.6 }),
    ...[0, 1, 2, 3, 4].map((i) =>
      placed(new IcosahedronGeometry(0.04, 0), '#7f86d6', {
        x: Math.cos(i * 1.3) * 0.15,
        z: Math.sin(i * 1.3) * 0.15,
        y: 0.24,
      }),
    ),
  ],
  heuchera: () => [
    placed(new IcosahedronGeometry(0.2, 0), '#6b3550', { y: 0.1, sy: 0.6 }),
    ...flower([placed(new IcosahedronGeometry(0.03, 0), '#e6a3b5', { y: 0.4, sy: 2 })], 0.37),
  ],
  rudbeckia: () =>
    flower(
      [
        placed(new ConeGeometry(0.08, 0.03, 10), '#e8b930', { y: 0.55, rx: Math.PI }),
        placed(new IcosahedronGeometry(0.03, 0), '#5a3a22', { y: 0.57 }),
      ],
      0.55,
    ),
  salvia: () => [
    ...tuft({ blades: 8, height: 0.2, spread: 0.08, colors: ['#6f8f5a', '#7f9f6a'], seed: 21 }),
    placed(new IcosahedronGeometry(0.04, 0), '#5a4fc0', { y: 0.45, sy: 4 }),
  ],
  yarrow: () =>
    flower([placed(new CylinderGeometry(0.08, 0.06, 0.03, 8), '#efe3b0', { y: 0.62 })], 0.6),
  sedum: () => [
    placed(new IcosahedronGeometry(0.18, 0), '#8fae8a', { y: 0.15, sy: 0.9 }),
    placed(new CylinderGeometry(0.12, 0.1, 0.04, 8), '#d58aa0', { y: 0.32 }),
  ],
  poker: () => [
    ...tuft({ blades: 10, height: 0.45, spread: 0.2, colors: ['#5f7f48', '#6f8f58'], seed: 22 }),
    ...flower([placed(new ConeGeometry(0.05, 0.22, 6), '#e0582a', { y: 0.95, rx: Math.PI })], 0.9),
  ],
  daisy: () =>
    flower(
      [
        placed(new CylinderGeometry(0.07, 0.07, 0.01, 10), '#ece8dc', { y: 0.55 }),
        placed(new IcosahedronGeometry(0.025, 0), '#e8b930', { y: 0.56 }),
      ],
      0.55,
    ),
  verbena: () =>
    flower([placed(new IcosahedronGeometry(0.05, 0), '#8a4fc0', { y: 1.1, sy: 0.6 })], 1.05),
}

Object.assign(BUILDERS, {
  monstera: () => [placed(new IcosahedronGeometry(0.55, 0), '#3f6e3a', { y: 0.5, sy: 0.75 })],
  anthurium: () => [
    placed(new IcosahedronGeometry(0.24, 0), '#3f6a38', { y: 0.2, sy: 0.8 }),
    ...[0, 1, 2].map((i) =>
      placed(new ConeGeometry(0.05, 0.1, 5), '#c8283a', {
        x: Math.cos(i * 2.1) * 0.12,
        z: Math.sin(i * 2.1) * 0.12,
        y: 0.38,
      }),
    ),
  ],
  alocasia: () => [
    ...[0, 1, 2, 3].map((i) =>
      placed(new ConeGeometry(0.16, 0.45, 4), '#3f5c40', {
        x: Math.cos(i * 1.6) * 0.15,
        z: Math.sin(i * 1.6) * 0.15,
        y: 0.8,
        ry: i,
        sz: 0.3,
      }),
    ),
    placed(new CylinderGeometry(0.02, 0.03, 0.6, 5), '#6f8f5a', { y: 0.3 }),
  ],
  caladium: () => [
    placed(new IcosahedronGeometry(0.24, 0), '#8fbf7e', { y: 0.18, sy: 0.7 }),
    placed(new IcosahedronGeometry(0.17, 0), '#f4a6bf', { y: 0.27, sy: 0.6 }),
  ],
  calathea: () => [placed(new IcosahedronGeometry(0.24, 0), '#6b9a58', { y: 0.3, sy: 1.2 })],
  strelitzia: () => [
    placed(new IcosahedronGeometry(0.3, 0), '#5f8a55', { y: 0.65, sx: 1.3, sy: 2, sz: 0.5 }),
    placed(new ConeGeometry(0.05, 0.2, 5), '#e8862a', { y: 1.15, rz: Math.PI / 2 }),
  ],
  banana: () => [
    trunk(1.8, 0.1, '#7e9a4e'),
    placed(new IcosahedronGeometry(0.9, 0), '#8db04e', { y: 2.1, sy: 0.5 }),
  ],
})

export const MODEL_IDS = [...Object.keys(BUILDERS), ...RIG_IDS]

// Extents in metres, used by the tests and by the scene to size selection rings.
export const FOOTPRINT: Record<string, { radius: number; height: number }> = {
  feather: { radius: 0.4, height: 1.2 },
  fescue: { radius: 0.25, height: 0.35 },
  fountain: { radius: 0.65, height: 0.85 },
  allium: { radius: 0.15, height: 0.75 },
  cone: { radius: 0.15, height: 0.6 },
  geranium: { radius: 0.4, height: 0.5 },
  heuchera: { radius: 0.35, height: 0.5 },
  rudbeckia: { radius: 0.3, height: 0.7 },
  salvia: { radius: 0.25, height: 0.65 },
  yarrow: { radius: 0.25, height: 0.75 },
  sedum: { radius: 0.25, height: 0.45 },
  poker: { radius: 0.25, height: 1.2 },
  verbena: { radius: 0.32, height: 1.3 },
  daisy: { radius: 0.3, height: 0.7 },
  monstera: { radius: 0.75, height: 1.0 },
  anthurium: { radius: 0.3, height: 0.5 },
  alocasia: { radius: 0.45, height: 1.1 },
  caladium: { radius: 0.3, height: 0.4 },
  calathea: { radius: 0.35, height: 0.55 },
  strelitzia: { radius: 0.35, height: 1.25 },
  banana: { radius: 1.25, height: 2.5 },
  phuong: { radius: 3, height: 5 },
  mai: { radius: 2.3, height: 4.2 },
  dao: { radius: 2.3, height: 4.2 },
  tre: { radius: 2.7, height: 5 },
  banglang: { radius: 2.5, height: 4.5 },
  da: { radius: 3.5, height: 5.2 },
  thong: { radius: 2.4, height: 5.5 },
  dua: { radius: 2.8, height: 5.6 },
  mespilus: { radius: 2.6, height: 3.2 },
  birch: { radius: 2.1, height: 4.8 },
  paperbark: { radius: 2.9, height: 4.1 },
  crabapple: { radius: 3.0, height: 3.7 },
  katsura: { radius: 2.4, height: 4.9 },
  ironwood: { radius: 4.4, height: 4.3 },
  rowan: { radius: 2.1, height: 4.5 },
  scotspine: { radius: 2.2, height: 5.3 },
  cabbage: { radius: 2.0, height: 4.0 },
  datepalm: { radius: 2.5, height: 4.6 },
  screwpine: { radius: 2.7, height: 3.4 },
  rocks: { radius: 0.8, height: 0.6 },
  fern: { radius: 0.55, height: 0.4 },
  lavender: { radius: 0.35, height: 0.8 },
  hydrangea: { radius: 0.55, height: 0.7 },
  boulder: { radius: 0.75, height: 0.9 },
  cairn: { radius: 0.45, height: 0.8 },
  lantern: { radius: 0.4, height: 1.4 },
  bench: { radius: 0.8, height: 0.95 },
  corgi: { radius: 0.6, height: 0.7 },
  retriever: { radius: 0.7, height: 0.95 },
  shorthair: { radius: 0.35, height: 0.45 },
  songbird: { radius: 0.15, height: 0.15 },
  butterfly: { radius: 0.1, height: 0.06 },
}

const TREE_IDS = [
  ...['phuong', 'mai', 'dao', 'tre', 'banglang', 'da', 'thong', 'dua'],
  ...['mespilus', 'birch', 'paperbark', 'crabapple', 'katsura', 'ironwood', 'rowan'],
  ...['scotspine', 'cabbage', 'datepalm', 'screwpine'],
]

// Trees past level 1 come in a few shapes, picked per item by its seed.
export const variants = (id: string, detail: number) =>
  detail > 1 && TREE_IDS.includes(id) ? 4 : 1
export const variantOf = (id: string, seed: number, detail: number) => seed % variants(id, detail)

// Level 1 is the original low-poly model; above it, models carry texture coordinates into
// the leaf texture and are drawn with the cut-out material.
// Trees and plants carry baked shade from level 2; shade = false builds them without it.
export function model(id: string, detail = 1, variant = 0, shade = true): BufferGeometry {
  if (isRig(id)) return restModel(id, detail)
  if (detail === 1) return build(BUILDERS[id](1))
  const g = built(id, detail, variant, shade)
  if (!shade || !(TREE_IDS.includes(id) || id in PLANTS)) return g
  // Broadleaf colours and pine bark are exempt from the botanical band, so they darken freely.
  return bake(g, {
    raw: id in TREE_STYLES || id === 'thong' || id === 'scotspine',
    // Broadleaf crowns shade clump by clump in tree() instead.
    depth: !(id in TREE_STYLES),
    tree: TREE_IDS.includes(id),
  })
}

function built(id: string, detail: number, variant: number, shade: boolean): BufferGeometry {
  if (id in TREE_STYLES)
    return tree(TREE_STYLES[id as keyof typeof TREE_STYLES], detail, variant, shade)
  if (id === 'tre') return bambooClump(detail, variant)
  if (id === 'thong') return conifer(THONG, detail, variant)
  if (id === 'scotspine') return conifer(SCOTS_PINE, detail, variant)
  if (id === 'dua') return palm(detail, variant)
  if (id === 'datepalm') return palm(detail, variant, DATE_PALM)
  if (id === 'cabbage') return rosette(CABBAGE_TREE, detail, variant)
  if (id === 'screwpine') return rosette(SCREW_PINE, detail, variant)
  if (id in PLANTS) return PLANTS[id](detail)
  if (detail >= 3 && isDecor(id)) return decor(id, detail)
  const sink = new Sink()
  for (const part of BUILDERS[id](detail)) sink.solid(part.geometry, part.color)
  return sink.geometry()
}

// A per-instance colour multiplier, so a drift of the same plant never looks stamped.
export function tint(seed: number): Color {
  const rand = mulberry32(seed)
  const l = 0.92 + rand() * 0.08
  return new Color(l * (0.98 + rand() * 0.02), l, l * (0.98 + rand() * 0.02))
}
