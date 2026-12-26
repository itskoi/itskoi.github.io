import {
  type BufferGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  Float32BufferAttribute,
  BufferGeometry as Geometry,
  IcosahedronGeometry,
  Quaternion,
  Vector3,
} from 'three'
import { deepen, paint } from '../palette'
import { mulberry32, type Rand } from '../random'
import { ATTACH, CENTRED, PADDLE_CARD, type Shape, uv } from './leaves'
import { SHADE } from './shade'

// Values for detail levels 1..5.
export type Levels<T> = readonly [T, T, T, T, T]
export const at = <T>(detail: number, values: Levels<T>): T => values[detail - 1]

const UP = new Vector3(0, 1, 0)

// Collects triangles with position, normal, colour and texture coordinates, so a whole
// model, solids and cut-out cards alike, is one geometry drawn with one material.
export class Sink {
  pos: number[] = []
  nor: number[] = []
  col: number[] = []
  uvs: number[] = []
  flt: number[] = [] // how far the breeze moves each vertex: only leaf-card tips move

  private vertex(
    p: Vector3,
    n: Vector3,
    c: Color,
    u: number,
    v: number,
    soft = paint(c),
    flutter = 0,
  ) {
    this.pos.push(p.x, p.y, p.z)
    this.nor.push(n.x, n.y, n.z)
    this.col.push(soft.r, soft.g, soft.b)
    this.uvs.push(u, v)
    this.flt.push(flutter)
  }

  // A closed solid, flat-shaded, sampling the texture's white patch.
  solid(geometry: BufferGeometry, color: string | Color) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry
    g.computeVertexNormals()
    const p = g.getAttribute('position')
    const n = g.getAttribute('normal')
    const c = new Color(color)
    const w = uv('white')
    const a = new Vector3()
    const b = new Vector3()
    for (let i = 0; i < p.count; i++)
      this.vertex(a.fromBufferAttribute(p, i), b.fromBufferAttribute(n, i), c, w.u0, w.v0)
  }

  // Round wood: keeps the geometry's own smooth normals and shades each vertex after the
  // palette, so the shading is not clamped away again. `raw` keeps the colour and scales it.
  bark(
    geometry: BufferGeometry,
    color: Color,
    shadeAt: (p: Vector3, n: Vector3, i: number) => number,
    raw = false,
  ) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry
    const p = g.getAttribute('position')
    const n = g.getAttribute('normal')
    const soft = paint(color)
    const w = uv('white')
    for (let i = 0; i < p.count; i++) {
      const a = new Vector3().fromBufferAttribute(p, i)
      const b = new Vector3().fromBufferAttribute(n, i)
      const k = shadeAt(a, b, i)
      this.vertex(a, b, color, w.u0, w.v0, raw ? color.clone().multiplyScalar(k) : deepen(soft, k))
    }
  }

  // A flat card showing one shape. `up` runs from the shape's base to its top; every corner
  // shares `normal`, so a crown of cards lights as one soft volume rather than as paper.
  // `raw` skips the palette, `root` darkens the base corners, `flutter` lets the top sway.
  card(o: {
    at: Vector3
    up: Vector3
    side: Vector3
    width: number
    height: number
    shape: Shape
    color: Color
    normal: Vector3
    raw?: boolean
    root?: number
    flutter?: number
    span?: [number, number] // the slice of the shape, base to top, this card shows
  }) {
    const base = CENTRED.includes(o.shape)
      ? o.at.clone().addScaledVector(o.up, -o.height / 2)
      : o.at
    const s = o.side.clone().multiplyScalar(o.width / 2)
    const top = base.clone().addScaledVector(o.up, o.height)
    const [bl, br, tl, tr] = [
      base.clone().sub(s),
      base.clone().add(s),
      top.clone().sub(s),
      top.clone().add(s),
    ]
    const full = uv(o.shape)
    const [s0, s1] = o.span ?? [0, 1]
    const dv = full.v1 - full.v0
    const r = { ...full, v0: full.v0 + dv * s0, v1: full.v0 + dv * s1 }
    const n = o.normal
    const tip = o.raw ? o.color : paint(o.color)
    const foot = tip.clone().multiplyScalar(o.root ?? 1)
    const f = o.flutter ?? 0
    this.vertex(bl, n, o.color, r.u0, r.v0, foot)
    this.vertex(br, n, o.color, r.u1, r.v0, foot)
    this.vertex(tr, n, o.color, r.u1, r.v1, tip, f)
    this.vertex(bl, n, o.color, r.u0, r.v0, foot)
    this.vertex(tr, n, o.color, r.u1, r.v1, tip, f)
    this.vertex(tl, n, o.color, r.u0, r.v1, tip, f)
  }

  // A tapering ribbon along a spine (grass blades, strap leaves), lit mostly from above.
  ribbon(spine: Vector3[], width: number, side: Vector3, color: Color, normal: Vector3) {
    const w = uv('white')
    for (let k = 0; k < spine.length - 1; k++) {
      const t0 = k / (spine.length - 1)
      const t1 = (k + 1) / (spine.length - 1)
      const a = spine[k]
      const b = spine[k + 1]
      const sa = side.clone().multiplyScalar(width * (1 - t0 * 0.9))
      const sb = side.clone().multiplyScalar(width * (1 - t1 * 0.9))
      const quad = [a.clone().sub(sa), a.clone().add(sa), b.clone().add(sb), b.clone().sub(sb)]
      for (const i of [0, 1, 2, 0, 2, 3]) this.vertex(quad[i], normal, color, w.u0, w.v0)
    }
  }

  geometry(): BufferGeometry {
    const g = new Geometry()
    g.setAttribute('position', new Float32BufferAttribute(this.pos, 3))
    g.setAttribute('normal', new Float32BufferAttribute(this.nor, 3))
    g.setAttribute('color', new Float32BufferAttribute(this.col, 3))
    g.setAttribute('uv', new Float32BufferAttribute(this.uvs, 2))
    g.setAttribute('flutter', new Float32BufferAttribute(this.flt, 1))
    return g
  }
}

const randomUnit = (rand: Rand) => {
  const z = rand() * 2 - 1
  const a = rand() * Math.PI * 2
  const r = Math.sqrt(1 - z * z)
  return new Vector3(r * Math.cos(a), z, r * Math.sin(a))
}

const shade = (hex: string, l: number) => new Color(hex).multiplyScalar(l)

const GROOVE_RELIEF_FROM = 0.06 // metres of radius; thinner limbs get groove colour only

// A tapered cylinder from `from` to `to`, shaded as round wood: darker toward the ground and
// on its underside, and with lengthwise grooves when `grooves` is set. With `streak` the bark is
// raw, and each side of the ring gets its own brightness, so it streaks along its length (jx3d).
function limb(
  sink: Sink,
  from: Vector3,
  to: Vector3,
  r0: number,
  r1: number,
  sides: number,
  bark: Color,
  grooves = false,
  streak?: Rand,
) {
  const dir = to.clone().sub(from)
  const len = dir.length()
  const g = new CylinderGeometry(r1, r0, len * 1.04, sides, 1, true)
  // Every other column of the ring is a groove; the seam column matches column 0, as sides is even.
  const pos = g.getAttribute('position')
  const groove = new Float32Array(pos.count)
  for (let i = 0; i < pos.count; i++) {
    groove[i] = grooves && (i % (sides + 1)) % 2 === 1 ? 1 : 0
    if (groove[i] && r0 >= GROOVE_RELIEF_FROM)
      pos.setXYZ(i, pos.getX(i) * 0.93, pos.getY(i), pos.getZ(i) * 0.93)
  }
  g.translate(0, (len * 1.04) / 2, 0) // the 4% overrun goes into the next limb, never below this one
  g.applyQuaternion(new Quaternion().setFromUnitVectors(UP, dir.normalize()))
  g.translate(from.x, from.y, from.z)
  const flat = g.toNonIndexed()
  const index = g.index?.array ?? []
  const gains = Array.from({ length: sides }, () => (streak ? 0.82 + 0.58 * streak() : 1))
  sink.bark(
    flat,
    bark,
    (p, n, i) => {
      const t = Math.min(1, Math.max(0, p.y / 1.2))
      const ground = 0.3 + 0.7 * t * t * (3 - 2 * t)
      const under = 1 + 0.6 * Math.min(0, n.y)
      const k = ground * under * (groove[index[i]] ? 0.6 : 1)
      // The seam column (index `sides`) is the same side as column 0.
      return streak ? gains[(index[i] % (sides + 1)) % sides] * (0.5 + 0.5 * k) : k
    },
    !!streak,
  )
}

// A blade leaning along `dir`: its spine bends near the tip, in `segments` pieces.
export function blade(
  sink: Sink,
  o: {
    base: Vector3
    height: number
    width: number
    lean: number
    dir: number
    segments: number
    color: Color
  },
) {
  const toward = new Vector3(Math.cos(o.dir), 0, Math.sin(o.dir))
  const spine = Array.from({ length: o.segments + 1 }, (_, k) => {
    const t = k / o.segments
    return o.base
      .clone()
      .addScaledVector(toward, o.lean * t * t)
      .setY(o.base.y + o.height * t)
  })
  const side = new Vector3(-toward.z, 0, toward.x)
  sink.ribbon(spine, o.width, side, o.color, UP.clone().addScaledVector(toward, 0.5).normalize())
  return spine
}

type Span = readonly [number, number]
const pick = (rand: Rand, [lo, hi]: Span) => lo + (hi - lo) * rand()

type TreeStyle = {
  height: number // metres from the trunk's foot to its tip
  spread: number // metres the longest branch reaches out from the trunk
  trunkRadius: number
  start: Span // share of the height where the lowest branch leaves the trunk
  rise: Span // how far a branch climbs, as a share of the trunk left above it
  arch: Span // how much a branch's inner joints lift, as a share of its climb
  bark: string
  leaf: Shape
  leafColors: string[]
  bloom: Shape
  bloomColors: string[]
  bloomShare: Levels<number>
  roots?: Levels<number> // aerial roots hanging from the outer branches
  clump: Span // metres: the radius of the leafy clump at each branch's end
  squash: number // a clump's height over its width: below 1 flat, above 1 tall
  peak?: number // share of the height where branches reach furthest
  stems?: Span // how many stems leave the ground, or the fork
  forkAt?: Span // metres: with `stems`, they split from one short trunk this high
  tilt?: Span // radians each stem leans out
  straight?: number // scales the trunk's lean, bow and wobble; 1 is the timer trees' look
}

// jx3d's oak greens: broadleaf leaves are drawn raw in these, not clamped into the band.
const OAK = ['#728638', '#566928', '#889146', '#576629', '#66803d', '#869449']

export const TREE_STYLES: Record<
  | 'phuong'
  | 'mai'
  | 'dao'
  | 'banglang'
  | 'da'
  | 'mespilus'
  | 'birch'
  | 'paperbark'
  | 'crabapple'
  | 'katsura'
  | 'ironwood'
  | 'rowan',
  TreeStyle
> = {
  phuong: {
    height: 2.9,
    spread: 1.45,
    trunkRadius: 0.22,
    start: [0.45, 0.5],
    rise: [0.03, 0.1],
    arch: [0.14, 0.3],
    bark: '#4a3a30',
    leaf: 'feather',
    leafColors: ['#86a02e', '#6f8a22', '#9bb23e', '#58731a', '#7e9a2c'],
    bloom: 'blossom',
    bloomColors: ['#b6492b', '#d2633e', '#b73324', '#97331e'],
    bloomShare: [0, 0.12, 0.16, 0.2, 0.22],
    clump: [0.4, 0.55],
    squash: 0.3,
    peak: 0.75,
  },
  mai: {
    height: 2.9,
    spread: 0.85,
    trunkRadius: 0.14,
    start: [0.3, 0.4],
    rise: [0.35, 0.65],
    arch: [0.2, 0.38],
    bark: '#4e3826',
    leaf: 'oval',
    leafColors: ['#5f9134', '#4f802b', '#70a03f', '#3f6b24', '#679a3a'],
    bloom: 'blossom',
    bloomColors: ['#d3bd3b', '#cab025', '#ba9d2b'],
    bloomShare: [0, 0.45, 0.5, 0.55, 0.55],
    clump: [0.22, 0.3],
    squash: 0.9,
  },
  dao: {
    height: 2.9,
    spread: 0.85,
    trunkRadius: 0.14,
    start: [0.3, 0.4],
    rise: [0.15, 0.3],
    arch: [0.2, 0.38],
    bark: '#4e3826',
    leaf: 'lance',
    leafColors: ['#879a70', '#758a62', '#97a882', '#62765a', '#7e9168'],
    bloom: 'blossom',
    bloomColors: ['#d58192', '#f8b4c1', '#ca6f8b', '#f6c1bd'],
    bloomShare: [0, 0.45, 0.5, 0.55, 0.55],
    clump: [0.3, 0.4],
    squash: 0.8,
    peak: 1,
  },
  banglang: {
    height: 2.75,
    spread: 0.5,
    trunkRadius: 0.17,
    start: [0.3, 0.4],
    rise: [0.6, 0.85],
    arch: [0.2, 0.38],
    bark: '#5a4636',
    leaf: 'oblong',
    leafColors: ['#4a7a3e', '#3e6a35', '#578847', '#335b2d', '#508043'],
    bloom: 'blossom',
    bloomColors: ['#7f4fa8', '#9363bf', '#6d4196', '#a57acb'],
    bloomShare: [0, 0.4, 0.45, 0.5, 0.5],
    clump: [0.26, 0.34],
    squash: 2.4,
  },
  da: {
    height: 3.9,
    spread: 1.9,
    trunkRadius: 0.3,
    start: [0.4, 0.5],
    rise: [0.1, 0.3],
    arch: [0.14, 0.3],
    bark: '#5e4e40',
    leaf: 'ficus',
    leafColors: ['#3a6030', '#2f5228', '#466c39', '#284722', '#406636'],
    bloom: 'leaf',
    bloomColors: ['#4f5e18'],
    bloomShare: [0, 0, 0, 0, 0],
    roots: [0, 4, 8, 12, 16],
    clump: [0.55, 0.75],
    squash: 0.6,
  },
  // Garden trees: each with its own trunk form, tuned in the add-garden-trees mockup.
  mespilus: {
    height: 1.9,
    spread: 0.9,
    trunkRadius: 0.14,
    start: [0.4, 0.5],
    rise: [0.3, 0.5],
    arch: [0.2, 0.38],
    bark: '#6b5a4c',
    leaf: 'oval',
    leafColors: ['#6f8a3c', '#5f7a33', '#7d944a', '#66803d'],
    bloom: 'blossom',
    bloomColors: ['#f4f1ea', '#ece8dc', '#fbfaf5'],
    bloomShare: [0, 0.5, 0.5, 0.5, 0.5],
    clump: [0.22, 0.3],
    squash: 0.9,
    peak: 0.5,
    stems: [4, 6],
    tilt: [0.25, 0.45],
  },
  birch: {
    height: 3.5,
    spread: 0.75,
    trunkRadius: 0.12,
    start: [0.3, 0.38],
    rise: [0.06, 0.16],
    arch: [0.05, 0.12],
    straight: 0.2,
    bark: '#ece8de',
    leaf: 'toothed',
    leafColors: ['#7d9440', '#8aa04a', '#6f8838', '#94a852'],
    bloom: 'toothed',
    bloomColors: ['#7d9440'],
    bloomShare: [0, 0, 0, 0, 0],
    clump: [0.22, 0.28],
    squash: 1.6,
    peak: 0.45,
  },
  paperbark: {
    height: 2.7,
    spread: 1.0,
    trunkRadius: 0.15,
    start: [0.35, 0.45],
    rise: [0.25, 0.45],
    arch: [0.2, 0.38],
    bark: '#a5452a',
    leaf: 'trifoliate',
    leafColors: ['#5f7a35', '#6b8540', '#566e2f', '#73893f'],
    bloom: 'trifoliate',
    bloomColors: ['#5f7a35'],
    bloomShare: [0, 0, 0, 0, 0],
    clump: [0.3, 0.4],
    squash: 0.8,
    peak: 0.6,
    stems: [2, 4],
    forkAt: [0.45, 0.8],
    tilt: [0.2, 0.4],
  },
  crabapple: {
    height: 2.4,
    spread: 1.0,
    trunkRadius: 0.17,
    start: [0.25, 0.35],
    rise: [0.08, 0.2],
    arch: [0.2, 0.38],
    bark: '#5a4232',
    leaf: 'oval',
    leafColors: OAK,
    bloom: 'blossom',
    bloomColors: ['#e88aa8', '#f2a7bd', '#d9708f', '#f6c0cf'],
    bloomShare: [0, 0.5, 0.5, 0.55, 0.55],
    clump: [0.28, 0.36],
    squash: 0.6,
    peak: 0.5,
    stems: [3, 5],
    forkAt: [0.6, 0.9],
    tilt: [0.5, 0.75],
  },
  katsura: {
    height: 3.6,
    spread: 1.0,
    trunkRadius: 0.16,
    start: [0.12, 0.2],
    rise: [0.15, 0.3],
    arch: [0.2, 0.38],
    straight: 0.35,
    bark: '#5e5046',
    leaf: 'heart',
    leafColors: ['#6f8a4a', '#5f7d45', '#7a9450', '#688447'],
    bloom: 'heart',
    bloomColors: ['#6f8a4a'],
    bloomShare: [0, 0, 0, 0, 0],
    clump: [0.26, 0.34],
    squash: 1.1,
    peak: 0.1,
  },
  ironwood: {
    height: 3.0,
    spread: 1.3,
    trunkRadius: 0.17,
    start: [0.3, 0.4],
    rise: [0.1, 0.25],
    arch: [0.2, 0.38],
    bark: '#6e6258',
    leaf: 'oblong',
    leafColors: ['#5d7430', '#6a8038', '#526a2a', '#73883f'],
    bloom: 'oblong',
    bloomColors: ['#5d7430'],
    bloomShare: [0, 0, 0, 0, 0],
    clump: [0.35, 0.45],
    squash: 0.55,
    peak: 0.75,
    stems: [3, 5],
    tilt: [0.45, 0.7],
  },
  rowan: {
    height: 3.0,
    spread: 0.65,
    trunkRadius: 0.14,
    start: [0.4, 0.5],
    rise: [0.5, 0.75],
    arch: [0.2, 0.38],
    straight: 0.35,
    bark: '#6a625a',
    leaf: 'pinnate',
    leafColors: ['#647e36', '#56702e', '#718b40', '#5d7733'],
    bloom: 'floret',
    bloomColors: ['#f1eee2', '#f4f1e6', '#f7f4ea'],
    bloomShare: [0, 0.3, 0.3, 0.32, 0.32],
    clump: [0.28, 0.36],
    squash: 1.2,
    peak: 0.45,
  },
}

export const TREE_LEAVES: Levels<number> = [0, 400, 1200, 2500, 3000]
// jx3d stacks 9–12 pieces; 12 at level 3 gives enough branches to fill the crown.
export const TRUNK_STEPS: Levels<number> = [0, 8, 12, 14, 16]
const LIMB_SIDES: Levels<number> = [6, 8, 10, 12, 14]
const GROOVES_FROM = 3
const CARD_SIZE: Levels<number> = [0, 0.85, 0.7, 0.6, 0.55]
export const ROOTS: Levels<number> = [0, 4, 5, 6, 6]
export const TWIGS: Levels<number> = [0, 0, 5, 7, 8] // per last branch
const TWIG_SIDES = 4
const SPRAY_FROM = 3 // level where leaves hang as sprigs from twigs
// A sprig on a twig carries more leaves than a bare card, so it is drawn about 1.2–1.3× larger.
const SPRAY_SIZE: Levels<number> = [0, 0, 0.8, 0.76, 0.7]
const LEAF_ROOT = 0.52 // a card's base colour, as a share of its tip's
const LEAF_FLUTTER = 0.024 // metres a card's tip moves per unit of wind, per metre of card

type Spine = { points: Vector3[]; radii: number[]; firstBranch: number }

// jx3d's trunk: short pieces from the foot to the tip, tapering almost to a point, bowed one way
// and wobbling at each joint. `firstBranch` is the piece where branches start.
export function trunkSpine(style: TreeStyle, detail: number, rand: Rand): Spine {
  const n = at(detail, TRUNK_STEPS)
  const H = style.height
  // Scales the same draws, so a style's random sequence never depends on how straight it is.
  const straight = style.straight ?? 1
  const lean = new Vector3(
    (rand() - 0.5) * 0.12 * straight,
    1,
    (rand() - 0.5) * 0.12 * straight,
  ).normalize()
  const base = new Vector3(0, style.trunkRadius * 0.2, 0)
  const top = base.clone().addScaledVector(lean, H)
  const a = rand() * Math.PI * 2
  const bow = new Vector3(Math.cos(a), 0, Math.sin(a)).multiplyScalar(
    H * (0.04 + 0.04 * rand()) * straight,
  )
  const points = Array.from({ length: n + 1 }, (_, k) => {
    const t = k / n
    const p = base.clone().lerp(top, t)
    if (k === 0 || k === n) return p
    // A wobble at each joint, not a random walk, so the trunk never drifts off its line.
    const wobble = new Vector3(
      (rand() * 2 - 1) * 0.022 * H * straight,
      0,
      (rand() * 2 - 1) * 0.022 * H * straight,
    )
    return p.addScaledVector(bow, Math.sin(Math.PI * t)).add(wobble)
  })
  // The foot's rim tilts with the first piece, so the whole trunk rises until it clears the ground.
  const rise = style.trunkRadius * 1.17 * Math.sin(UP.angleTo(points[1].clone().sub(points[0])))
  for (const p of points) p.y += rise
  const radii = points.map((_, k) => style.trunkRadius * (1 - k / n) ** 1.42)
  return { points, radii, firstBranch: Math.ceil(n * pick(rand, style.start)) }
}

type Piece = { from: Vector3; to: Vector3; r0: number; r1: number }

// One branch per trunk piece from `firstBranch` up, each turned about 137° from the one below,
// longest midway up, arching out and up in three pieces.
export function branches(style: TreeStyle, spine: Spine, rand: Rand) {
  const { points, radii, firstBranch } = spine
  const n = points.length - 1
  const H = style.height
  const side = rand() * Math.PI * 2
  const lateral = 0.66 + rand() * 0.34
  const arch = pick(rand, style.arch)
  const out: { angle: number; pieces: Piece[] }[] = []
  for (let i = firstBranch; i < n; i++) {
    const f = i / n
    const angle = side + 2.4 * i + (rand() - 0.5) * 0.52
    const size =
      style.spread *
      pick(rand, [0.62, 1.04]) *
      Math.sin(0.77 + 2.12 * (f - (style.peak ?? 0.38) + 0.38))
    const climb = H * (1 - f) * pick(rand, style.rise)
    const dir = new Vector3(Math.cos(angle) * size, climb, Math.sin(angle) * size * lateral)
    const pieces: Piece[] = []
    let from = points[i]
    for (let s = 1; s <= 3; s++) {
      const to = points[i]
        .clone()
        .addScaledVector(dir, s / 3)
        .add(
          new Vector3(
            ((rand() * 2 - 1) * 0.07 * H) / 3,
            (rand() * 2 - 1) * 0.012 * H,
            ((rand() * 2 - 1) * 0.07 * H) / 3,
          ),
        )
      if (s < 3) to.y += climb * arch
      const r = radii[i] * 0.21
      pieces.push({ from, to, r0: r * (4 - s) + 0.006, r1: r * (3.5 - s) + 0.004 })
      from = to
    }
    out.push({ angle, pieces })
  }
  return out
}

// The tree's stem or stems, each with its branches. Several stems rise from the ground or, with
// `forkAt`, from one short trunk `fork` metres high, each thinner and leaning out.
export function stems(style: TreeStyle, detail: number, variant: number, rand: Rand) {
  // The stems' layout draws from its own stream, so a one-stem tree reads `rand` as it always did;
  // it ignores the level, so a tree keeps its stems at every level.
  const own = mulberry32(7000 + variant * 97)
  const count = style.stems ? Math.round(pick(own, style.stems)) : 1
  const fork = count > 1 && style.forkAt ? pick(own, style.forkAt) : 0
  const each =
    count > 1
      ? {
          ...style,
          height: style.height - fork,
          trunkRadius: (style.trunkRadius / Math.sqrt(count)) * (fork ? 1.25 : 1),
          spread: style.spread * 0.8,
        }
      : style
  const out = Array.from({ length: count }, (_, k) => {
    const spine = trunkSpine(each, detail, rand)
    if (count > 1) {
      const az = (k / count) * Math.PI * 2 + own() * 0.6
      const outward = new Vector3(Math.cos(az), 0, Math.sin(az))
      const tilt = Math.tan(pick(own, style.tilt ?? [0.15, 0.3]))
      const apart = fork ? 0.02 : 0.1 + own() * 0.1
      // A leaning stem's foot rim dips by its radius times the lean: lift it clear of the ground.
      const lift = fork + each.trunkRadius * 1.17 * Math.sin(Math.atan(tilt))
      for (const p of spine.points) p.addScaledVector(outward, apart + p.y * tilt).y += lift
    }
    return { spine, limbs: branches(each, spine, rand) }
  })
  return { fork, radius: each.trunkRadius, stems: out }
}

export type Clump = { centre: Vector3; radius: number; squash: number }

const unit = (t: number) => Math.min(1, Math.max(0, t))

// Baked shade on a leaf at p: its clump's underside, the creases where clumps meet, and clumps
// under higher ones sit in shade.
function clumpShade(p: Vector3, own: Clump, clumps: Clump[]): number {
  const under = unit(0.5 + (0.5 * (p.y - own.centre.y)) / (own.radius * own.squash))
  let cover = 1
  for (const o of clumps) {
    if (o === own) continue
    const d = p.distanceTo(o.centre) / o.radius
    if (d < 1.4) cover *= 0.55 + 0.45 * unit((d - 0.7) / 0.7)
    else if (o.centre.y > p.y + 0.1 && Math.hypot(o.centre.x - p.x, o.centre.z - p.z) < o.radius)
      cover *= 0.85
  }
  const ball = (0.45 + 0.55 * under) * Math.max(0.5, cover)
  return SHADE.clump + (1 - SHADE.clump) * ball
}

// One leafy clump at the end of each branch; long branches carry bigger ones.
export function crownClumps(style: TreeStyle, limbs: { pieces: Piece[] }[], rand: Rand): Clump[] {
  const length = (b: { pieces: Piece[] }) =>
    b.pieces.reduce((sum, p) => sum + p.from.distanceTo(p.to), 0)
  const longest = Math.max(...limbs.map(length))
  return limbs.map((b) => ({
    centre: b.pieces[b.pieces.length - 1].to.clone(),
    radius: pick(rand, style.clump) * (0.8 + (0.4 * length(b)) / longest),
    squash: style.squash,
  }))
}

// A point on a clump's shell, `depth` of the way out from its centre.
const onShell = (c: Clump, depth: number, rand: Rand) => {
  const u = randomUnit(rand)
  u.y *= c.squash
  return c.centre.clone().addScaledVector(u, c.radius * depth)
}

// A tree grown the way jx3d grows one: a trunk up the middle, branches spiralling off it, and
// leaf cards hung from the outer pieces of each branch.
export function tree(
  style: TreeStyle,
  detail: number,
  variant: number,
  shaded = true,
): BufferGeometry {
  const rand = mulberry32(1000 + variant * 97 + detail)
  // Bark streaks draw from their own stream, so they never reshape the tree.
  const streak = mulberry32(3000 + variant * 97 + detail)
  const sink = new Sink()
  const bark = new Color(style.bark)
  const sides = at(detail, LIMB_SIDES)
  const grooves = detail >= GROOVES_FROM
  const tips: { from: Vector3; to: Vector3; branch: number }[] = []
  const forks: Vector3[] = []

  const trunks = stems(style, detail, variant, rand)
  const { fork } = trunks
  const R = style.trunkRadius
  if (fork)
    limb(
      sink,
      new Vector3(),
      new Vector3(0, fork + 0.05, 0),
      R * 1.17,
      R * 0.9,
      sides,
      bark,
      grooves,
      streak,
    )
  for (const { spine } of trunks.stems) {
    const { points, radii } = spine
    // Each piece starts wider than the last one ends, so every joint bulges like a knot.
    for (let k = 0; k + 1 < points.length; k++)
      limb(
        sink,
        points[k],
        points[k + 1],
        radii[k] * 1.17,
        radii[k] * 0.95,
        sides,
        bark,
        grooves,
        streak,
      )
  }
  const limbs = trunks.stems.flatMap((st) => st.limbs)
  // Clumps draw from their own stream, so they never reshape the roots below.
  const clumps = crownClumps(style, limbs, mulberry32(5000 + variant * 97 + detail))
  limbs.forEach((b, branch) => {
    b.pieces.forEach((p, s) => {
      limb(sink, p.from, p.to, p.r0, p.r1, sides, bark, grooves, streak)
      if (s === 0) return
      tips.push({ from: p.from, to: p.to, branch })
      forks.push(p.to)
    })
  })

  // Aerial roots drop from the outermost forks, so they hang clear of the trunk.
  const roots = style.roots ? at(detail, style.roots) : 0
  const outward = forks.sort((a, b) => Math.hypot(b.x, b.z) - Math.hypot(a.x, a.z))
  for (let i = 0; i < roots && outward.length > 0; i++) {
    const top = outward[i % outward.length]
    const jitter = new Vector3((rand() - 0.5) * 0.3, 0, (rand() - 0.5) * 0.3)
    const start = top.clone().add(jitter)
    limb(sink, start, start.clone().setY(0.2), 0.022, 0.016, sides, bark, false, streak)
  }

  // jx3d's roots: splaying from inside the trunk down to the ground around it, at each foot.
  const r = fork ? R : trunks.radius
  const feet = fork ? [new Vector3()] : trunks.stems.map((st) => st.spine.points[0])
  const flare = at(detail, ROOTS)
  for (const foot of feet) {
    const roots0 = rand() * Math.PI * 2
    for (let k = 0; k < flare; k++) {
      const az = roots0 + (k / flare) * Math.PI * 2 + (rand() - 0.5) * 0.3
      const out = new Vector3(Math.cos(az), 0, Math.sin(az))
      const to = out.multiplyScalar(r * pick(rand, [1.9, 3.6])).setY(0.05) // overrun and rim clear the ground
      to.x += foot.x
      to.z += foot.z
      limb(
        sink,
        new Vector3(foot.x, 2.5 * r, foot.z),
        to,
        0.76 * r,
        0.022,
        sides,
        bark,
        false,
        streak,
      )
    }
  }

  const centre = tips.reduce((c, t) => c.add(t.to), new Vector3()).divideScalar(tips.length)
  centre.y -= 0.35
  let low = Infinity
  let high = -Infinity
  for (const t of tips) {
    low = Math.min(low, t.to.y)
    high = Math.max(high, t.to.y)
  }
  let reachOut = 0
  for (const t of tips) reachOut = Math.max(reachOut, t.to.distanceTo(centre))

  // Where leaves hang: at level 2 on each branch's clump shell; from level 3 on twigs that reach
  // from the branch's outer pieces to its clump's shell, each in two pieces with a node midway.
  // End nodes are listed twice, so cards gather on the clump's outside.
  const nodes: { at: Vector3; dir: Vector3; clump: Clump }[] = []
  const twigs = at(detail, TWIGS)
  if (twigs === 0)
    for (const c of clumps)
      for (let k = 0; k < 6; k++) {
        const p = onShell(c, 0.6 + rand() * 0.4, rand)
        nodes.push({ at: p, dir: p.clone().sub(c.centre).normalize(), clump: c })
      }
  for (const tip of twigs === 0 ? [] : tips) {
    const c = clumps[tip.branch]
    for (let k = 0; k < twigs; k++) {
      const start = tip.from.clone().lerp(tip.to, 0.4 + rand() * 0.6)
      const end = onShell(c, 0.75 + rand() * 0.25, rand)
      const mid = start
        .clone()
        .lerp(end, 0.55)
        .addScaledVector(randomUnit(rand), 0.15 * start.distanceTo(end))
      // A twig from low on its branch would leave its middle outside the clump: bend it in.
      const q = mid.clone().sub(c.centre)
      const reach = Math.hypot(q.x, q.y / c.squash, q.z) / c.radius
      if (reach > 0.9) mid.copy(c.centre).addScaledVector(q, 0.9 / reach)
      limb(sink, start, mid, 0.012, 0.009, TWIG_SIDES, bark, false, streak)
      limb(sink, mid, end, 0.009, 0.006, TWIG_SIDES, bark, false, streak)
      const first = mid.clone().sub(start).normalize()
      const second = end.clone().sub(mid).normalize()
      nodes.push(
        { at: mid, dir: first, clump: c },
        { at: end, dir: second, clump: c },
        { at: end, dir: second, clump: c },
      )
    }
  }

  const cards = at(detail, TREE_LEAVES)
  const size = at(detail, detail >= SPRAY_FROM ? SPRAY_SIZE : CARD_SIZE)
  const bloom = at(detail, style.bloomShare)
  for (let i = 0; i < cards; i++) {
    const node = nodes[i % nodes.length]
    const p = node.at.clone().add(randomUnit(rand).multiplyScalar(0.03 * Math.sqrt(rand())))
    const out = p.clone().sub(centre).normalize()
    // Lit like a ball: each clump faces out from its own centre, the crown from its own.
    const normal = p
      .clone()
      .sub(node.clump.centre)
      .normalize()
      .multiplyScalar(0.42)
      .addScaledVector(out, 0.45)
      .addScaledVector(node.dir, 0.13)
      .normalize()
    // Sprays fan out along their twig and away from the crown, hanging a little.
    const up = node.dir
      .clone()
      .add(out)
      .addScaledVector(randomUnit(rand), 0.7)
      .add(new Vector3(0, -0.2, 0))
      .normalize()
    up.y = Math.max(up.y, -0.3) // hanging, never pointing at the ground
    up.normalize()
    const side = new Vector3().crossVectors(up, randomUnit(rand)).normalize()
    // Tops catch more light, and leaves deep in the crown sit in its shade.
    const sun = 0.8 + 0.35 * Math.min(1, Math.max(0, (p.y - low) / Math.max(0.01, high - low)))
    const depthShade = 0.45 + 0.55 * Math.min(1, p.distanceTo(centre) / reachOut) ** 1.5
    const lit = sun * depthShade * (shaded ? clumpShade(p, node.clump, clumps) : 1)
    // Flowers open on the sunny outside of the crown, so they stay bright.
    const outer = p.distanceTo(centre) / reachOut
    const flower = rand() < bloom * (outer > 0.6 ? 1.6 : 0.3)
    const colors = flower ? style.bloomColors : style.leafColors
    const pick = colors[Math.floor(rand() * colors.length)]
    const color = shade(pick, (flower ? 0.9 + 0.2 * sun : lit) * (0.85 + rand() * 0.3))
    const s = size * (flower ? 0.8 : 1) * (0.8 + rand() * 0.4)
    sink.card({
      at: p,
      up,
      side,
      width: s,
      height: s,
      shape: flower ? style.bloom : style.leaf,
      color,
      normal,
      raw: true,
      root: flower ? 1 : LEAF_ROOT,
      flutter: LEAF_FLUTTER * s,
    })
  }
  return sink.geometry()
}

// Tre's canes, as curves from foot (0) to tip (1): slender, rising from a tight base, arching
// outward and nodding at the tip. Outer canes lean further and stand lower, so the clump opens
// like a fountain. They draw from their own random stream, so tests can rebuild them.
export function bambooCanes(detail: number, variant: number): ((t: number) => Vector3)[] {
  const rand = mulberry32(2000 + variant * 31 + detail)
  return Array.from({ length: at(detail, [8, 10, 12, 14, 16]) }, () => {
    const a = rand() * Math.PI * 2
    const out = new Vector3(Math.cos(a), 0, Math.sin(a))
    const foot = out.clone().multiplyScalar(0.06 + rand() * 0.2)
    const lean = rand()
    const h = 5.1 - lean * 1.2
    const arch = 0.85 + lean * 0.65 // metres the tip leans out past the foot
    return (t: number) =>
      foot
        .clone()
        .addScaledVector(out, arch * t ** 2.2)
        .setY(h * (t - 0.24 * t ** 3))
  })
}

// Tre: a clump of jointed canes with sprays of drooping leaves on branchlets from a third of the
// way up to the tip.
export function bamboo(detail: number, variant: number): BufferGeometry {
  const rand = mulberry32(2500 + variant * 31 + detail)
  const sink = new Sink()
  const leaves = at(detail, [0, 150, 300, 450, 600])
  const sides = at(detail, LIMB_SIDES)
  const sprays: { at: Vector3; dir: Vector3 }[] = []
  bambooCanes(detail, variant).forEach((cane, i) => {
    const out = cane(1).setY(0).sub(cane(0).setY(0)).normalize()
    const h = cane(1).y
    const green = shade(i % 2 ? '#7fa04e' : '#6b8f3f', 0.9 + rand() * 0.2)
    const joints = Math.round(h / 0.4)
    const radius = (t: number) => 0.034 * (1 - 0.65 * t)
    for (let j = 0; j < joints; j++) {
      const [t0, t1] = [j / joints, (j + 1) / joints]
      const [p, q] = [cane(t0), cane(t1)]
      limb(sink, p, q, radius(t0), radius(t1), sides, green)
      sink.solid(
        new CylinderGeometry(radius(t1) * 1.15, radius(t1) * 1.15, 0.025, sides).translate(
          q.x,
          q.y,
          q.z,
        ),
        shade('#5f7f37', 1),
      )
      if (t1 < 0.35) continue
      // Branchlets alternate sides up the cane, shorter toward the tip, each holding a few sprays.
      const side = new Vector3(-out.z, 0, out.x).multiplyScalar(j % 2 ? -1 : 1)
      const dir = out
        .clone()
        .multiplyScalar(0.7)
        .addScaledVector(side, 0.7)
        .add(new Vector3(0, 0.1, 0))
      dir.addScaledVector(randomUnit(rand), 0.3).normalize()
      const end = q.clone().addScaledVector(dir, (0.25 + rand() * 0.25) * (1.25 - 0.7 * t1))
      limb(sink, q, end, 0.01, 0.005, TWIG_SIDES, green)
      for (const u of [0.35, 0.7, 1]) sprays.push({ at: q.clone().lerp(end, u), dir })
    }
    // The nodding tip carries leaves too, so no cane ends bare.
    for (const t of [0.92, 1])
      sprays.push({
        at: cane(t),
        dir: cane(t)
          .sub(cane(t - 0.05))
          .normalize(),
      })
  })
  for (let k = 0; k < leaves && sprays.length > 0; k++) {
    const f = sprays[k % sprays.length]
    // Sprays reach out along their branchlet and droop, lying in loose layers.
    const up = f.dir
      .clone()
      .setY(0)
      .normalize()
      .addScaledVector(randomUnit(rand), 0.4)
      .add(new Vector3(0, -0.35 - rand() * 0.5, 0))
      .normalize()
    const side = new Vector3()
      .crossVectors(up, new Vector3(0, 1, 0).addScaledVector(randomUnit(rand), 0.6))
      .normalize()
    const s = 0.5 + rand() * 0.25
    const color = shade(
      ['#5f8a3e', '#6f9a45', '#4f7a35'][Math.floor(rand() * 3)],
      0.9 + rand() * 0.2,
    )
    const normal = f.at
      .clone()
      .setY(0)
      .normalize()
      .add(new Vector3(0, 0.6, 0))
      .normalize()
    sink.card({ at: f.at, up, side, width: s * 0.8, height: s, shape: 'bamboo', color, normal })
  }
  return sink.geometry()
}

// A pine: a straight trunk with whorls of limbs, each limb carrying flat shelves of needle twigs.
type ConiferStyle = {
  height: Span
  trunkRadius: number
  bark: string
  barkTop?: string // bark blends to this from 30% to 60% of the height
  crown: Span // share of the height where the lowest whorl leaves the trunk
  tiers: Levels<number>
  perTier: Span
  profile: 'cone' | 'round' // how a whorl's reach changes up the crown
  reach: number // metres: the longest limb
  lift: Span // radians a limb climbs, lower whorls taking the lower end
  crook: number // how far a limb's middle joint strays
  pad: Span // metres: the radius of a needle shelf
  padFlat: number // a shelf's dome height over its radius
  split: boolean // long limbs fork into two shelves at different heights
  cards: Levels<number> // needle cards per shelf, before scaling for its size
  greens: string[]
  leader: boolean // the trunk runs on above the top whorl as a spire
  seed: number
}

// Thông: a full cone of layered shelves down to a third of the height.
export const THONG: ConiferStyle = {
  height: [4.5, 4.8],
  trunkRadius: 0.15,
  bark: '#55443a',
  crown: [0.28, 0.34],
  tiers: [0, 6, 8, 9, 10],
  perTier: [3, 5],
  profile: 'cone',
  reach: 1.25,
  lift: [0.0, 0.3],
  crook: 0.12,
  pad: [0.34, 0.46],
  padFlat: 0.35,
  split: false,
  cards: [0, 10, 16, 20, 24],
  greens: ['#3f6a3a', '#4a7544', '#365f33', '#52804a'],
  leader: true,
  seed: 8000,
}

// Scots pine: a younger tree, a rounded, uneven crown over the orange upper trunk.
export const SCOTS_PINE: ConiferStyle = {
  height: [4.95, 5.2],
  trunkRadius: 0.15,
  bark: '#5a4636',
  barkTop: '#c0703a',
  crown: [0.45, 0.5],
  tiers: [0, 5, 6, 7, 8],
  perTier: [2, 4],
  profile: 'round',
  reach: 1.15,
  lift: [0.2, 0.5],
  crook: 0.3,
  pad: [0.38, 0.5],
  padFlat: 0.4,
  split: true,
  cards: [0, 11, 16, 20, 24],
  greens: ['#3d6650', '#476f56', '#365c48', '#507a5c'],
  leader: false,
  seed: 8300,
}

// A pine's height and the line of its trunk, read first from its random stream.
export function coniferTrunk(style: ConiferStyle, detail: number, variant: number) {
  const rand = mulberry32(style.seed + variant * 59 + detail)
  const height = pick(rand, style.height)
  const lean = new Vector3((rand() - 0.5) * 0.05, 1, (rand() - 0.5) * 0.05)
  return { rand, height, axis: (y: number) => new Vector3(lean.x * y, y, lean.z * y) }
}

export function conifer(style: ConiferStyle, detail: number, variant: number): BufferGeometry {
  const { rand, height: H, axis } = coniferTrunk(style, detail, variant)
  // Bark is raw and streaked, like a broadleaf's, from its own stream so it never reshapes the tree.
  const streak = mulberry32(style.seed + 500 + variant * 59 + detail)
  const sink = new Sink()
  const sides = at(detail, LIMB_SIDES)
  const low = new Color(style.bark)
  const high = new Color(style.barkTop ?? style.bark)
  const barkAt = (y: number) =>
    low.clone().lerp(high, Math.min(1, Math.max(0, (y / H - 0.3) / 0.3)))
  const top = style.leader ? H : H * 0.93
  const pieces = 10
  const R = (y: number) => style.trunkRadius * (1 - (y / H) * 0.8)
  for (let k = 0; k < pieces; k++) {
    const [y0, y1] = [(top * k) / pieces, (top * (k + 1)) / pieces]
    limb(
      sink,
      axis(y0 + 0.02),
      axis(y1),
      R(y0),
      R(y1),
      sides,
      barkAt(y0),
      detail >= GROOVES_FROM,
      streak,
    )
  }
  // Root flare, smaller than a broadleaf's.
  const flare = at(detail, ROOTS)
  for (let k = 0; k < flare; k++) {
    const az = (k / flare) * Math.PI * 2 + rand() * 0.4
    const to = new Vector3(Math.cos(az), 0, Math.sin(az))
      .multiplyScalar(style.trunkRadius * (1.6 + rand() * 0.8))
      .setY(0.05)
    const foot = new Vector3(0, 1.6 * style.trunkRadius, 0)
    limb(sink, foot, to, 0.6 * style.trunkRadius, 0.022, sides, low, false, streak)
  }

  // A shelf: needle cards lying almost flat in a low dome, all pointing out from its centre, in an
  // ellipse `length` metres longer along `toward` than across, with cards scaled for its area.
  const pad = (centre: Vector3, radius: number, toward: Vector3, light: number, length = 0) => {
    const n = Math.round(at(detail, style.cards) * (1 + length / radius) * 1.6)
    const across = new Vector3(-toward.z, 0, toward.x).normalize()
    const along = toward.clone().setY(0).normalize()
    for (let i = 0; i < n; i++) {
      const phi = rand() * Math.PI * 2
      const q = Math.sqrt(rand())
      const dome = style.padFlat * radius * (1 - q) * (0.4 + 0.6 * rand())
      const radial = new Vector3(Math.cos(phi), 0, Math.sin(phi))
      const p = centre
        .clone()
        .addScaledVector(along, Math.cos(phi) * q * (radius + length / 2))
        .addScaledVector(across, Math.sin(phi) * q * radius)
        .add(new Vector3(0, dome - 0.04, 0))
      const up = radial
        .clone()
        .lerp(toward, 0.35)
        .setY(0.28 + rand() * 0.2)
        .normalize()
      const side = new Vector3().crossVectors(up, UP).normalize()
      const normal = new Vector3().crossVectors(side, up).normalize()
      if (normal.y < 0) normal.negate()
      const s = 0.36 + rand() * 0.14
      const lit = light * (0.78 + 0.32 * (dome / (style.padFlat * radius + 1e-6)))
      const green = style.greens[Math.floor(rand() * style.greens.length)]
      sink.card({
        at: p.addScaledVector(up, -s * 0.25),
        up,
        side,
        width: s * 0.75,
        height: s,
        shape: 'needles',
        color: shade(green, lit * (0.92 + rand() * 0.16)),
        normal,
      })
    }
  }

  const tiers = at(detail, style.tiers)
  const y0 = H * pick(rand, style.crown)
  const span = top - 0.25 - y0
  const az0 = rand() * Math.PI * 2
  for (let t = 0; t < tiers; t++) {
    const u = tiers === 1 ? 0 : t / (tiers - 1)
    const yt = y0 + span * u + (rand() - 0.5) * (span / tiers) * 0.6
    const size =
      style.profile === 'cone' ? 0.22 + 0.78 * (1 - u) ** 0.9 : Math.sin(Math.PI * (0.2 + 0.65 * u))
    const count = Math.round(pick(rand, style.perTier))
    for (let b = 0; b < count; b++) {
      // A whorl can lose a limb, so tiers never look stamped out.
      if (rand() < 0.15) continue
      const az = az0 + t * 2.4 + (b / count) * Math.PI * 2 + (rand() - 0.5) * 0.7
      const out = new Vector3(Math.cos(az), 0, Math.sin(az))
      const lift = style.lift[0] + (style.lift[1] - style.lift[0]) * (u * 0.6 + rand() * 0.4)
      const len = style.reach * size * (0.8 + rand() * 0.4)
      const dir = out.clone().multiplyScalar(Math.cos(lift)).setY(Math.sin(lift))
      const from = axis(yt)
      const stray = new Vector3(
        (rand() - 0.5) * 2,
        rand() - 0.5,
        (rand() - 0.5) * 2,
      ).multiplyScalar(style.crook * len * 0.4)
      const mid = from
        .clone()
        .addScaledVector(dir, len * 0.5)
        .add(stray)
      // The outer half levels off, so shelves sit flat.
      const level = out
        .clone()
        .setY(Math.sin(lift) * 0.3)
        .normalize()
      const end = mid.clone().addScaledVector(level, len * 0.5)
      const r = Math.max(0.02, R(yt) * 0.45)
      limb(sink, from, mid, r, r * 0.75, sides, barkAt(yt), false, streak)
      limb(sink, mid, end, r * 0.75, r * 0.45, sides, barkAt(yt), false, streak)
      const light = 0.85 + 0.3 * u
      const radius = pick(rand, style.pad) * (0.7 + 0.3 * size)
      const length = len * 0.45
      if (style.split && detail >= 3 && len > 0.6) {
        const across = new Vector3(-out.z, 0, out.x)
        for (const s of [-1, 1]) {
          const c = end
            .clone()
            .addScaledVector(across, s * radius * 0.7)
            .add(new Vector3(0, s * 0.1 * rand(), 0))
          limb(sink, mid, c, r * 0.6, r * 0.3, sides, barkAt(yt), false, streak)
          const toward = c.clone().sub(mid).normalize()
          pad(mid.clone().lerp(c, 0.6), radius * 0.85, toward, light, length * 0.8)
        }
      } else pad(mid.clone().lerp(end, 0.55), radius, out, light, length)
    }
  }
  if (style.leader) pad(axis(H - 0.15), 0.22, new Vector3(1, 0, 0), 1.15)
  return sink.geometry()
}

// Dừa's trunk, from foot (0) to top (1): a quadratic curve, straight up at the foot and leaning
// out toward the top. It draws from its own random stream, so tests can rebuild it.
type PalmStyle = {
  height: [number, number] // metres: a base and a random extra
  lean: number // share of Dừa's lean
  radius: number // metres at the foot
  taper: number // metres the radius loses up to the top
  segments: Levels<number>
  fronds: Levels<number>
  rise: [number, number] // a frond's rise is rise[0] + rise[1] · age, in radians
  length: number // metres: the oldest frond
  shorten: number // share shorter the youngest frond is
  droop: number
  hang: number // how far leaflets turn down from the frond's sides
  greens: string[]
  dead: number // dead fronds hanging from level 3
  nuts: number
  trunk: string
  ring: string
  ringOut?: number // flush rings this share of the trunk's radius, alternating in shade
  leaflet?: number // metres: wider leaflets this long at the frond's base
  knob?: boolean // a swollen crown of old leaf bases under the fronds
  seed: number
}

export const DUA: PalmStyle = {
  height: [4.1, 0.4],
  lean: 1,
  radius: 0.15,
  taper: 0.05,
  segments: [0, 8, 10, 12, 14],
  fronds: [0, 12, 16, 18, 20],
  rise: [-0.25, 1.15],
  length: 1.9,
  shorten: 0.3,
  droop: 0.55,
  hang: 0.55,
  greens: ['#6f9e4e', '#7fae5e', '#5f8e44'],
  dead: 2,
  nuts: 4,
  trunk: '#8a7a62',
  ring: '#6f6250',
  seed: 4000,
}

// Canary Island date palm: a thick, straight trunk under a round crown of long, arching fronds.
export const DATE_PALM: PalmStyle = {
  height: [3.0, 0.3],
  lean: 0,
  radius: 0.27,
  taper: 0.03,
  segments: [0, 14, 18, 22, 26],
  fronds: [0, 30, 38, 44, 50],
  rise: [-0.1, 1.5],
  length: 2.2,
  shorten: 0.15,
  droop: 0.45,
  hang: -0.3,
  greens: ['#4f7a3a', '#5a8a42', '#46703a'],
  dead: 0,
  nuts: 0,
  trunk: '#7a6650',
  ring: '#6c5a46',
  ringOut: 1.03,
  leaflet: 0.5,
  knob: true,
  seed: 4200,
}

export function palmTrunk(
  detail: number,
  variant: number,
  style: PalmStyle = DUA,
): (t: number) => Vector3 {
  const rand = mulberry32(style.seed + variant * 71 + detail)
  const az = rand() * Math.PI * 2
  const lean = new Vector3(Math.cos(az), 0, Math.sin(az))
  const height = style.height[0] + rand() * style.height[1]
  const offset = (0.45 + rand() * 0.25) * style.lean
  return (t) => new Vector3().addScaledVector(lean, offset * t * t).setY(height * t)
}

// Dừa: a curved, ringed trunk under tiers of full fronds, young ones standing up from the middle
// and old ones drooping below, with a few dead brown fronds hanging against the trunk.
export function palm(detail: number, variant: number, style: PalmStyle = DUA): BufferGeometry {
  const rand = mulberry32(style.seed + 500 + variant * 71 + detail)
  const sink = new Sink()
  const sides = at(detail, LIMB_SIDES)
  const trunk = new Color(style.trunk)
  const at01 = palmTrunk(detail, variant, style)
  const height = at01(1).y
  const segments = at(detail, style.segments)
  const ring = style.ringOut ?? 1.12
  for (let k = 0; k < segments; k++) {
    const [t0, t1] = [k / segments, (k + 1) / segments]
    const r = (t: number) => style.radius - t * style.taper
    const from = at01(t0).setY(Math.max(0.02, height * t0))
    limb(sink, from, at01(t1), r(t0), r(t1), sides, trunk)
    if (detail >= 3 && k > 0)
      sink.solid(
        new CylinderGeometry(
          r(t0) * ring,
          r(t0) * ring,
          style.ringOut ? 0.06 : 0.03,
          sides,
        ).translate(from.x, from.y, from.z),
        shade(style.ring, style.ringOut ? 0.95 + 0.1 * (k % 2) : 1),
      )
  }
  const top = at01(1)
  if (style.knob) {
    const r = style.radius - style.taper
    const knob = (y: number) => top.clone().setY(top.y + y)
    limb(sink, knob(-0.4), knob(-0.12), r, r * 1.45, sides, shade(style.ring, 1.1))
    limb(sink, knob(-0.12), knob(0.12), r * 1.45, r * 0.9, sides, shade(style.ring, 1.1))
  }
  const fronds = at(detail, style.fronds)
  // palmlet cards along each side of a frond; wider leaflets come in more stretches
  const stretches = at(detail, style.leaflet ? [0, 8, 10, 11, 13] : [0, 5, 6, 7, 8])
  const greens = style.greens
  // Old fronds droop below the crown, young ones stand up from its middle.
  const frond = (a: number, rise: number, len: number, color: Color, dead: boolean) => {
    const out = new Vector3(Math.cos(a), 0, Math.sin(a))
    const side = new Vector3(-out.z, 0, out.x)
    const spine = (t: number) =>
      top
        .clone()
        .addScaledVector(out, len * t * Math.cos(rise))
        .add(new Vector3(0, len * (Math.sin(rise) * t - style.droop * t * t), 0))
    // Level 2 keeps its trunk as its only solid; the rachis comes with the rings at level 3.
    if (detail >= 3)
      for (let k = 0; k < 4; k++)
        limb(sink, spine(k / 4), spine((k + 1) / 4), 0.016, 0.008, sides, color)
    for (let n = 0; n < stretches; n++) {
      const [t0, t1] = [0.1 + (0.88 * n) / stretches, 0.1 + (0.88 * (n + 1)) / stretches]
      const [p, q] = [spine(t0), spine(t1)]
      const tangent = q.clone().sub(p).normalize()
      const mid = p.clone().lerp(q, 0.5)
      for (const s of [-1, 1]) {
        // Leaflets hang from the rachis in an upturned V, drooping more as fronds age.
        const up = side
          .clone()
          .multiplyScalar(s)
          .add(new Vector3(0, dead ? -1.4 : -style.hang, 0))
          .normalize()
        sink.card({
          at: mid,
          up,
          side: tangent,
          width: p.distanceTo(q) * (style.leaflet ? 1.7 : 1.5),
          height: (style.leaflet ?? 1.05) * (1 - 0.45 * t0),
          shape: 'palmlet',
          color,
          normal: UP.clone().addScaledVector(out, 0.4).normalize(),
        })
      }
    }
  }
  for (let f = 0; f < fronds; f++) {
    const a = f * 2.4 + (rand() - 0.5) * 0.3
    const age = f / fronds // 0 the oldest, lowest frond; 1 the youngest
    const rise = style.rise[0] + age * style.rise[1] + (rand() - 0.5) * 0.15
    const len = style.length * (1 - age * style.shorten) * (0.9 + rand() * 0.2)
    frond(a, rise, len, shade(greens[f % greens.length], 0.9 + rand() * 0.2), false)
  }
  if (detail >= 3)
    for (let d = 0; d < style.dead; d++)
      frond(rand() * Math.PI * 2, -1.1, 1.3, shade('#8a7048', 0.9 + rand() * 0.2), true)
  if (detail >= 3)
    for (let c = 0; c < style.nuts; c++) {
      const a = (c / style.nuts) * Math.PI * 2 + rand()
      sink.solid(
        new IcosahedronGeometry(0.1, 1).translate(
          top.x + Math.cos(a) * 0.14,
          top.y - 0.16,
          top.z + Math.sin(a) * 0.14,
        ),
        '#9a7f50',
      )
    }
  return sink.geometry()
}

const BLADE_SEGMENTS: Levels<number> = [1, 2, 3, 4, 5]
// Tufts start at three pieces a blade, so a level-2 tuft never has fewer triangles than level 1's.
const TUFT_SEGMENTS: Levels<number> = [1, 3, 3, 4, 5]

function grasses(
  detail: number,
  o: {
    seed: number
    blades: Levels<number>
    height: number
    spread: number
    colors: string[]
    plume?: string
    droop?: boolean
  },
) {
  const rand = mulberry32(o.seed)
  const sink = new Sink()
  const n = at(detail, o.blades)
  for (let i = 0; i < n; i++) {
    const height = o.height * (0.7 + rand() * 0.3)
    const dir = (i / n) * Math.PI * 2 + rand() * 0.4
    const plumed = o.plume && i % 3 === 0
    const spine = blade(sink, {
      base: new Vector3(Math.cos(dir) * 0.03, 0, Math.sin(dir) * 0.03),
      height: plumed ? height * (o.droop ? 1.05 : 1.25) : height,
      width: plumed ? 0.006 : 0.011,
      lean: plumed && !o.droop ? o.spread * 0.4 : o.spread * (0.6 + rand() * 0.7),
      dir,
      segments: at(detail, TUFT_SEGMENTS),
      color: shade(o.colors[i % o.colors.length], 0.9 + rand() * 0.2),
    })
    if (plumed && o.plume) {
      const tip = spine[spine.length - 1]
      const up = tip
        .clone()
        .sub(spine[spine.length - 2])
        .normalize()
      const side = new Vector3(-Math.sin(dir), 0, Math.cos(dir))
      sink.card({
        at: tip,
        up,
        side,
        width: o.droop ? 0.07 : 0.11,
        height: o.height * (o.droop ? 0.38 : 0.42),
        shape: 'plume',
        color: shade(o.plume, 0.9 + rand() * 0.15),
        normal: up.clone().add(UP).normalize(),
      })
    }
  }
  return sink
}

function stem(sink: Sink, height: number, color = '#6f8f5a') {
  sink.solid(new CylinderGeometry(0.008, 0.012, height, 5).translate(0, height / 2, 0), color)
}

function strapLeaves(sink: Sink, rand: Rand, count: number, height: number, detail: number) {
  for (let i = 0; i < count; i++)
    blade(sink, {
      base: new Vector3(),
      height: height * (0.6 + rand() * 0.4),
      width: 0.03,
      lean: height * 0.4,
      dir: (i / count) * Math.PI * 2 + rand(),
      segments: at(detail, BLADE_SEGMENTS),
      color: shade('#6f8f5a', 0.9 + rand() * 0.2),
    })
}

export const PLANTS: Record<string, (detail: number) => BufferGeometry> = {
  feather: (d) =>
    grasses(d, {
      seed: 1,
      blades: [14, 40, 50, 60, 72],
      height: 0.7,
      spread: 0.22,
      colors: ['#c9a45e', '#d8b874', '#b8924d'],
      plume: '#ecdcaa',
    }).geometry(),
  fescue: (d) =>
    grasses(d, {
      seed: 2,
      blades: [16, 40, 52, 64, 76],
      height: 0.28,
      spread: 0.12,
      colors: ['#6f8e9e', '#87a3b1', '#5f7f8f'],
    }).geometry(),
  fountain: (d) =>
    grasses(d, {
      seed: 3,
      blades: [14, 40, 50, 60, 72],
      height: 0.6,
      spread: 0.32,
      colors: ['#9fa070', '#a8916a', '#8f9a62'],
      plume: '#e0c9b8',
      droop: true,
    }).geometry(),
  allium: (d) => {
    const rand = mulberry32(4)
    const sink = new Sink()
    stem(sink, 0.6)
    strapLeaves(sink, rand, 3, 0.3, d)
    const head = new Vector3(0, 0.63, 0)
    const n = at(d, [0, 40, 60, 90, 120])
    for (let i = 0; i < n; i++) {
      const out = randomUnit(rand)
      const p = head.clone().addScaledVector(out, 0.075)
      const side = new Vector3().crossVectors(out, randomUnit(rand)).normalize()
      const color = shade(['#7a62c9', '#6d5fbf', '#8a72d6'][i % 3], 0.85 + rand() * 0.3)
      sink.card({
        at: p,
        up: out,
        side,
        width: 0.06,
        height: 0.06,
        shape: 'floret',
        color,
        normal: out,
      })
    }
    return sink.geometry()
  },
  cone: (d) => {
    const rand = mulberry32(5)
    const sink = new Sink()
    stem(sink, 0.5)
    sink.solid(new ConeGeometry(0.035, 0.05, 8).translate(0, 0.52, 0), '#5a3a2a')
    const n = at(d, [0, 8, 12, 14, 16])
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2
      const out = new Vector3(Math.cos(a), -0.35, Math.sin(a)).normalize()
      const side = new Vector3(-Math.sin(a), 0, Math.cos(a))
      const color = shade('#d8684c', 0.9 + rand() * 0.2)
      sink.card({
        at: new Vector3(0, 0.51, 0),
        up: out,
        side,
        width: 0.04,
        height: 0.1,
        shape: 'petal',
        color,
        normal: UP,
      })
    }
    for (let i = 0; i < at(d, [0, 2, 3, 4, 4]); i++) {
      const a = (i / 4) * Math.PI * 2 + rand()
      const up = new Vector3(Math.cos(a), 2, Math.sin(a)).normalize()
      const side = new Vector3(-Math.sin(a), 0, Math.cos(a))
      sink.card({
        at: new Vector3(),
        up,
        side,
        width: 0.13,
        height: 0.18,
        shape: 'leaf',
        color: shade('#6f8f5a', 1),
        normal: UP,
      })
    }
    return sink.geometry()
  },
  fern: (d) => {
    const rand = mulberry32(6)
    const sink = new Sink()
    const fronds = at(d, [0, 6, 7, 8, 9])
    const pieces = at(d, [0, 3, 3, 4, 4])
    for (let f = 0; f < fronds; f++) {
      const a = (f / fronds) * Math.PI * 2 + rand() * 0.5
      const out = new Vector3(Math.cos(a), 0, Math.sin(a))
      const len = 0.42 * (0.85 + rand() * 0.3)
      // Each frond rises, then arches over toward the ground.
      const spine = (t: number) =>
        out
          .clone()
          .multiplyScalar(len * t)
          .setY(len * (0.95 * t - 0.6 * t * t))
      for (let k = 0; k < pieces; k++) {
        const [t0, t1] = [k / pieces, (k + 1) / pieces]
        const base = spine(t0)
        const up = spine(t1).sub(base)
        const height = up.length() * 1.15
        sink.card({
          at: base,
          up: up.normalize(),
          side: new Vector3(-out.z, 0, out.x),
          width: 0.34 * (1 - t0 * 0.4),
          height,
          shape: 'frond',
          color: shade(['#5f8e4c', '#6f9e5c', '#7fae6a'][f % 3], 0.85 + 0.3 * t1),
          normal: UP.clone().addScaledVector(out, 0.4).normalize(),
        })
      }
    }
    return sink.geometry()
  },
  lavender: (d) => {
    const rand = mulberry32(7)
    const sink = new Sink()
    strapLeaves(sink, rand, at(d, [0, 8, 10, 12, 14]), 0.25, d)
    const stems = at(d, [0, 7, 9, 11, 13])
    const florets = at(d, [0, 6, 8, 9, 10])
    for (let i = 0; i < stems; i++) {
      const a = (i / stems) * Math.PI * 2 + rand()
      const tip = new Vector3(Math.cos(a) * 0.13, 0.55 + rand() * 0.12, Math.sin(a) * 0.13)
      const g = new CylinderGeometry(0.005, 0.008, tip.length(), 5)
      g.translate(0, tip.length() / 2, 0)
      g.applyQuaternion(new Quaternion().setFromUnitVectors(UP, tip.clone().normalize()))
      sink.solid(g, '#6f8f5a')
      for (let k = 0; k < florets; k++) {
        const p = tip.clone().multiplyScalar(0.7 + (0.3 * (k + 1)) / florets)
        const n = randomUnit(rand)
        sink.card({
          at: p,
          up: tip.clone().normalize(),
          side: new Vector3().crossVectors(UP, n).normalize(),
          width: 0.085,
          height: 0.085,
          shape: 'floret',
          color: shade(['#8c76cc', '#9d86d6', '#a792de'][k % 3], 0.9 + rand() * 0.2),
          normal: n.setY(Math.abs(n.y)),
        })
      }
    }
    return sink.geometry()
  },
  hydrangea: (d) => {
    const rand = mulberry32(8)
    const sink = new Sink()
    const leaves = at(d, [0, 40, 55, 70, 85])
    const mound = new Vector3(0, 0.16, 0)
    for (let i = 0; i < leaves; i++) {
      const out = randomUnit(rand)
      out.y = Math.abs(out.y) * 0.8 + 0.1
      out.normalize()
      const p = mound.clone().addScaledVector(out, 0.26)
      sink.card({
        at: p,
        up: out
          .clone()
          .add(new Vector3(0, 0.3, 0))
          .normalize(),
        side: new Vector3().crossVectors(out, randomUnit(rand)).normalize(),
        width: 0.24,
        height: 0.24,
        shape: 'leaf',
        color: shade(['#5f8a3e', '#6f9a45', '#4f7a35'][i % 3], 0.8 + 0.3 * out.y),
        normal: out,
      })
    }
    const heads = [
      [0.12, 0.42, 0.05, '#7f9fe0'],
      [-0.14, 0.44, -0.04, '#e894bb'],
      [0.02, 0.48, -0.16, '#a99ae0'],
      [-0.02, 0.4, 0.17, '#8faee6'],
    ] as const
    const per = at(d, [0, 20, 30, 40, 50])
    for (const [x, y, z, color] of heads) {
      const centre = new Vector3(x, y, z)
      for (let i = 0; i < per; i++) {
        const out = randomUnit(rand)
        sink.card({
          at: centre.clone().addScaledVector(out, 0.07 * Math.sqrt(rand())),
          up: out,
          side: new Vector3().crossVectors(out, randomUnit(rand)).normalize(),
          width: 0.1,
          height: 0.1,
          shape: 'floret',
          color: shade(color, 0.85 + rand() * 0.3),
          normal: out,
        })
      }
    }
    return sink.geometry()
  },
}

// spike: the new plants, detailed
function heads(
  sink: Sink,
  rand: Rand,
  o: { stems: number; height: number; reach: number; head: (tip: Vector3) => void },
) {
  for (let i = 0; i < o.stems; i++) {
    const a = (i / o.stems) * Math.PI * 2 + rand()
    const r = o.reach * Math.sqrt(rand())
    const tip = new Vector3(Math.cos(a) * r, o.height * (0.85 + rand() * 0.3), Math.sin(a) * r)
    const g = new CylinderGeometry(0.005, 0.008, tip.length(), 5)
    g.translate(0, tip.length() / 2, 0)
    g.applyQuaternion(new Quaternion().setFromUnitVectors(UP, tip.clone().normalize()))
    sink.solid(g, '#6f8f5a')
    o.head(tip)
  }
}
function mound(
  sink: Sink,
  rand: Rand,
  n: number,
  o: { r: number; y: number; size: number; shape: Shape; colors: string[] },
) {
  const c = new Vector3(0, o.y, 0)
  for (let i = 0; i < n; i++) {
    const out = randomUnit(rand)
    out.y = Math.abs(out.y) * 0.8 + 0.1
    out.normalize()
    sink.card({
      at: c.clone().addScaledVector(out, o.r),
      up: out
        .clone()
        .add(new Vector3(0, 0.3, 0))
        .normalize(),
      side: new Vector3().crossVectors(out, randomUnit(rand)).normalize(),
      width: o.size,
      height: o.size,
      shape: o.shape,
      color: shade(o.colors[i % o.colors.length], 0.8 + 0.3 * out.y),
      normal: out,
    })
  }
}
const ball = (
  sink: Sink,
  rand: Rand,
  at: Vector3,
  n: number,
  r: number,
  size: number,
  colors: string[],
  shape: Shape = 'floret',
) => {
  for (let i = 0; i < n; i++) {
    const out = randomUnit(rand)
    sink.card({
      at: at.clone().addScaledVector(out, r * Math.sqrt(rand())),
      up: out,
      side: new Vector3().crossVectors(out, randomUnit(rand)).normalize(),
      width: size,
      height: size,
      shape,
      color: shade(colors[i % colors.length], 0.85 + rand() * 0.3),
      normal: out,
    })
  }
}
const daisy = (
  sink: Sink,
  rand: Rand,
  tip: Vector3,
  n: number,
  len: number,
  petal: string,
  eye: string,
  droop = -0.25,
) => {
  sink.solid(
    new ConeGeometry(droop > -0.2 ? 0.02 : 0.025, 0.035, 8).translate(tip.x, tip.y + 0.01, tip.z),
    eye,
  )
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2
    sink.card({
      at: tip,
      up: new Vector3(Math.cos(a), droop, Math.sin(a)).normalize(),
      side: new Vector3(-Math.sin(a), 0, Math.cos(a)),
      width: len * 0.4,
      height: len,
      shape: 'petal',
      color: shade(petal, 0.9 + rand() * 0.2),
      normal: UP,
    })
  }
}
Object.assign(PLANTS, {
  geranium: (d: number) => {
    const rand = mulberry32(31)
    const sink = new Sink()
    mound(sink, rand, at(d, [0, 45, 55, 65, 75]), {
      r: 0.17,
      y: 0.1,
      size: 0.2,
      shape: 'toothed',
      colors: ['#5f8a48', '#6f9a52', '#4f7a3c'],
    })
    for (let i = 0; i < at(d, [0, 22, 28, 34, 40]); i++) {
      const out = randomUnit(rand)
      out.y = Math.abs(out.y) * 0.5 + 0.5
      sink.card({
        at: new Vector3(0, 0.1, 0).addScaledVector(out.normalize(), 0.2),
        up: out,
        side: new Vector3().crossVectors(out, randomUnit(rand)).normalize(),
        width: 0.11,
        height: 0.11,
        shape: 'blossom',
        color: shade(['#7f86d6', '#8e7fd0', '#9a92e0'][i % 3], 0.9 + rand() * 0.2),
        normal: UP,
      })
    }
    return sink.geometry()
  },
  heuchera: (d: number) => {
    const rand = mulberry32(32)
    const sink = new Sink()
    mound(sink, rand, at(d, [0, 30, 36, 42, 48]), {
      r: 0.13,
      y: 0.095,
      size: 0.22,
      shape: 'heart',
      colors: ['#6b3550', '#7a3f5c', '#5a2c45'],
    })
    heads(sink, rand, {
      stems: at(d, [0, 4, 5, 6, 7]),
      height: 0.33,
      reach: 0.1,
      head: (tip) =>
        ball(sink, rand, tip, at(d, [0, 6, 8, 10, 12]), 0.06, 0.055, ['#e6a3b5', '#f0b8c6']),
    })
    return sink.geometry()
  },
  rudbeckia: (d: number) => {
    const rand = mulberry32(33)
    const sink = new Sink()
    mound(sink, rand, at(d, [0, 16, 20, 24, 28]), {
      r: 0.1,
      y: 0.1,
      size: 0.16,
      shape: 'lance',
      colors: ['#5f8a48', '#6f9a52'],
    })
    heads(sink, rand, {
      stems: at(d, [0, 7, 8, 9, 10]),
      height: 0.55,
      reach: 0.18,
      head: (tip) => daisy(sink, rand, tip, at(d, [0, 11, 12, 13, 14]), 0.11, '#e8b930', '#5a3a22'),
    })
    return sink.geometry()
  },
  salvia: (d: number) => {
    const rand = mulberry32(34)
    const sink = new Sink()
    mound(sink, rand, at(d, [0, 14, 18, 22, 26]), {
      r: 0.08,
      y: 0.08,
      size: 0.14,
      shape: 'oval',
      colors: ['#6f8f5a', '#7f9f6a'],
    })
    heads(sink, rand, {
      stems: at(d, [0, 9, 11, 13, 14]),
      height: 0.5,
      reach: 0.12,
      head: (tip) => {
        for (let k = 0; k < at(d, [0, 7, 9, 10, 11]); k++) {
          const p = tip.clone().multiplyScalar(0.6 + (0.4 * (k + 1)) / 10)
          const n = randomUnit(rand)
          sink.card({
            at: p,
            up: tip.clone().normalize(),
            side: new Vector3().crossVectors(UP, n).normalize(),
            width: 0.09,
            height: 0.09,
            shape: 'floret',
            color: shade(['#5a4fc0', '#6a5cd0', '#4f45b0'][k % 3], 0.9 + rand() * 0.2),
            normal: n.setY(Math.abs(n.y)),
          })
        }
      },
    })
    return sink.geometry()
  },
  yarrow: (d: number) => {
    const rand = mulberry32(35)
    const sink = new Sink()
    mound(sink, rand, at(d, [0, 10, 12, 14, 16]), {
      r: 0.08,
      y: 0.1,
      size: 0.16,
      shape: 'feather',
      colors: ['#7f9f6a', '#8fae78'],
    })
    heads(sink, rand, {
      stems: at(d, [0, 4, 5, 6, 7]),
      height: 0.62,
      reach: 0.14,
      head: (tip) => {
        const cols = rand() < 0.6 ? ['#efe3b0', '#f5ecc4'] : ['#e7a7b5', '#efbcc8']
        for (let i = 0; i < at(d, [0, 26, 32, 38, 44]); i++) {
          const a = rand() * Math.PI * 2
          const r = 0.09 * Math.sqrt(rand())
          sink.card({
            at: tip.clone().add(new Vector3(Math.cos(a) * r, rand() * 0.01, Math.sin(a) * r)),
            up: new Vector3(Math.cos(a), 0, Math.sin(a)),
            side: new Vector3(-Math.sin(a), 0, Math.cos(a)),
            width: 0.06,
            height: 0.06,
            shape: 'floret',
            color: shade(cols[i % 2], 0.9 + rand() * 0.15),
            normal: UP,
          })
        }
      },
    })
    return sink.geometry()
  },
  sedum: (d: number) => {
    const rand = mulberry32(36)
    const sink = new Sink()
    mound(sink, rand, at(d, [0, 40, 48, 56, 64]), {
      r: 0.11,
      y: 0.1,
      size: 0.12,
      shape: 'oval',
      colors: ['#8fae8a', '#9cba96', '#7f9e7a'],
    })
    for (const [x, z] of [
      [0.06, 0.04],
      [-0.07, 0.03],
      [0, -0.08],
    ])
      ball(sink, rand, new Vector3(x, 0.24, z), at(d, [0, 16, 20, 24, 28]), 0.07, 0.07, [
        '#d58aa0',
        '#c97a92',
        '#e09aae',
      ])
    return sink.geometry()
  },
  poker: (d: number) => {
    const rand = mulberry32(37)
    const sink = new Sink()
    strapLeaves(sink, rand, at(d, [0, 10, 12, 14, 16]), 0.32, d)
    heads(sink, rand, {
      stems: at(d, [0, 3, 3, 4, 4]),
      height: 0.85,
      reach: 0.12,
      head: (tip) => {
        const n = at(d, [0, 22, 26, 30, 34])
        for (let k = 0; k < n; k++) {
          const t = k / n
          const p = tip.clone().addScaledVector(UP, 0.02 + t * 0.2)
          const out = randomUnit(rand).setY(-0.6).normalize()
          sink.card({
            at: p,
            up: out,
            side: new Vector3().crossVectors(UP, out).normalize(),
            width: 0.06,
            height: 0.1,
            shape: 'petal',
            color: shade(
              t < 0.25 ? '#e8b030' : t < 0.5 ? '#e0702a' : '#c8402a',
              0.9 + rand() * 0.15,
            ),
            normal: out,
          })
        }
      },
    })
    return sink.geometry()
  },
  daisy: (d: number) => {
    const rand = mulberry32(39)
    const sink = new Sink()
    mound(sink, rand, at(d, [0, 14, 18, 22, 26]), {
      r: 0.08,
      y: 0.08,
      size: 0.13,
      shape: 'lance',
      colors: ['#5f8a48', '#6f9a52'],
    })
    heads(sink, rand, {
      stems: at(d, [0, 6, 7, 8, 9]),
      height: 0.55,
      reach: 0.16,
      head: (tip) =>
        daisy(sink, rand, tip, at(d, [0, 15, 17, 18, 20]), 0.13, '#f7f5ee', '#e8b930', -0.05),
    })
    return sink.geometry()
  },
  verbena: (d: number) => {
    const rand = mulberry32(38)
    const sink = new Sink()
    strapLeaves(sink, rand, at(d, [0, 3, 4, 4, 4]), 0.15, d)
    heads(sink, rand, {
      stems: at(d, [0, 5, 6, 7, 8]),
      height: 1.05,
      reach: 0.25,
      head: (tip) =>
        ball(sink, rand, tip, at(d, [0, 14, 16, 18, 20]), 0.055, 0.06, [
          '#8a4fc0',
          '#9a5fd0',
          '#7a44b0',
        ]),
    })
    return sink.geometry()
  },
})

// One stepping stone: a flat, slightly bevelled slab raised just off the ground.
export function stone(detail: number, radius: number): BufferGeometry {
  const sink = new Sink()
  const sides = at(detail, [7, 7, 9, 12, 16])
  sink.solid(
    new CylinderGeometry(radius * 0.9, radius, 0.05, sides).translate(0, 0.035, 0),
    '#bdb7a6',
  )
  return sink.geometry()
}

export const LAWN_FLUTTER = 0.025 // metres a spray tip moves per unit of wind

// One spray of the lawn: a tuft card leaning toward +x, white so the instance colour is the
// whole colour, dark at the root, lit softly from above, and fluttering at the tip.
export function fieldSpray(): BufferGeometry {
  const sink = new Sink()
  const lean = 0.35
  sink.card({
    at: new Vector3(),
    up: new Vector3(Math.sin(lean), Math.cos(lean), 0),
    side: new Vector3(0, 0, 1),
    width: 0.3,
    height: 0.2,
    shape: 'tuft',
    color: new Color('#ffffff'),
    normal: new Vector3(0.51, 0.87, 0).normalize(),
    raw: true,
    root: 0.52,
    flutter: LAWN_FLUTTER,
  })
  return sink.geometry()
}

// A tree whose trunk forks like a candelabra, each branch tip carrying a tuft of strap leaves.
type RosetteStyle = {
  height: Span
  fork: Span // share of the height where the trunk first forks
  branches: Span
  forks: number // further forks on each branch
  spreadAngle: number // radians a fork's limbs part
  lean: number // radians the trunk leans
  length: Span // metres of one leaf
  width: number
  droop: number // how far a leaf's tip bends down, as a share of its length
  leaves: Levels<number> // per tuft
  greens: string[]
  dead: boolean // a skirt of dead leaves hanging under each tuft
  bark: string
  stilts: Levels<number>
  seed: number
}

export const CABBAGE_TREE: RosetteStyle = {
  height: [3.9, 4.2],
  fork: [0.4, 0.5],
  branches: [2, 3],
  forks: 2,
  spreadAngle: 0.55,
  lean: 0.06,
  length: [0.8, 1.0],
  width: 0.045,
  droop: 0.3,
  leaves: [0, 34, 46, 54, 62],
  greens: ['#6f8a48', '#7f9852', '#62803f', '#8aa05a'],
  dead: true,
  bark: '#7a6a58',
  stilts: [0, 0, 0, 0, 0],
  seed: 6000,
}

export const SCREW_PINE: RosetteStyle = {
  height: [3.2, 3.5],
  fork: [0.4, 0.5],
  branches: [2, 3],
  forks: 2,
  spreadAngle: 0.95,
  lean: 0.18,
  length: [1.1, 1.4],
  width: 0.11,
  droop: 0.6,
  leaves: [0, 30, 38, 44, 50],
  greens: ['#557a3a', '#628844', '#4a6e33', '#6a9049'],
  dead: false,
  bark: '#857460',
  stilts: [0, 5, 6, 8, 9],
  seed: 6500,
}

type Strap = { base: Vector3; out: Vector3; len: number; droop: number; color: Color; segs: number }

// Where a rosette tree's wood, leaves and roots go, before any of it is drawn.
export function rosettePlan(style: RosetteStyle, detail: number, variant: number) {
  // Seeded by shape alone, so a tree keeps its branches at every level.
  const rand = mulberry32(style.seed + variant * 61)
  const wood: (Piece & { grooves: boolean })[] = []
  const height = pick(rand, style.height)
  const forkY = height * pick(rand, style.fork)
  const R = 0.1 + height * 0.012
  const az0 = rand() * Math.PI * 2
  const sl = Math.sin(style.lean)
  const lean = new Vector3(Math.cos(az0) * sl, Math.cos(style.lean), Math.sin(az0) * sl)
  // A trunk in three pieces with a gentle bend, so it never reads as a pole.
  const bend = new Vector3((rand() - 0.5) * 0.12, 0, (rand() - 0.5) * 0.12)
  // The foot's rim tilts with the trunk's lean: start high enough that it clears the ground.
  let from = new Vector3(0, 0.02 + 1.15 * R * Math.sin(style.lean + 0.12), 0)
  for (let k = 1; k <= 3; k++) {
    const to = lean
      .clone()
      .multiplyScalar((forkY * k) / 3)
      .addScaledVector(bend, Math.sin((Math.PI * k) / 3))
    const grooves = detail >= GROOVES_FROM
    wood.push({ from, to, r0: R * (1.25 - 0.1 * k), r1: R * (1.15 - 0.1 * k), grooves })
    from = to
  }
  const tips: Vector3[] = []
  const parting = (a: number) =>
    UP.clone()
      .multiplyScalar(Math.cos(style.spreadAngle))
      .addScaledVector(new Vector3(Math.cos(a), 0, Math.sin(a)), Math.sin(style.spreadAngle))
      .normalize()
  // Limbs part at each fork, then bend back toward the sky.
  const grow = (start: Vector3, dir: Vector3, len: number, r: number, depth: number) => {
    const mid = start.clone().addScaledVector(dir, len * 0.5)
    const end = mid.clone().addScaledVector(dir.clone().lerp(UP, 0.45).normalize(), len * 0.5)
    wood.push({ from: start, to: mid, r0: r, r1: r * 0.9, grooves: false })
    wood.push({ from: mid, to: end, r0: r * 0.9, r1: r * 0.78, grooves: false })
    if (depth > 0 && (detail >= 3 || depth === style.forks)) {
      const n = rand() < 0.35 ? 3 : 2
      const az = rand() * Math.PI * 2
      for (let j = 0; j < n; j++)
        grow(
          end,
          parting(az + (j / n) * Math.PI * 2),
          len * (0.7 + rand() * 0.15),
          r * 0.75,
          depth - 1,
        )
    } else tips.push(end)
  }
  const count = Math.round(pick(rand, style.branches))
  const left = height - forkY
  const scale = style.forks === 2 ? 0.33 : 0.48
  for (let b = 0; b < count; b++) {
    const dir = parting(az0 + (b / count) * Math.PI * 2 + (rand() - 0.5) * 0.6)
    grow(from, dir, left * scale * (0.85 + rand() * 0.3), R * 0.72, style.forks - 1)
  }
  // A tuft at each tip: leaves spiral out from straight up to level, the outer ones arching over.
  const leaves = at(detail, style.leaves)
  const segs = detail >= 4 ? 4 : 3
  const tufts = tips.map((tip) => {
    const green: Strap[] = []
    const dead: Strap[] = []
    for (let n = 0; n < leaves; n++) {
      const t = (n + rand() * 0.5) / leaves
      const tilt = 0.15 + t * 1.45 // radians from straight up
      const az = n * 2.4 + rand() * 0.3
      const st = Math.sin(tilt)
      const out = new Vector3(Math.cos(az) * st, Math.cos(tilt), Math.sin(az) * st)
      const len = pick(rand, style.length) * (0.75 + 0.35 * t)
      const color = shade(style.greens[n % style.greens.length], 0.85 + 0.3 * (1 - t))
      green.push({ base: tip, out, len, droop: style.droop * (0.35 + 0.65 * t), color, segs })
    }
    if (style.dead && detail >= 3)
      for (let n = 0; n < Math.round(leaves * 0.25); n++) {
        const az = rand() * Math.PI * 2
        const out = new Vector3(Math.cos(az) * 0.35, -1, Math.sin(az) * 0.35).normalize()
        const len = pick(rand, style.length) * 0.7
        const color = shade('#9a8358', 0.85 + rand() * 0.3)
        dead.push({
          base: tip.clone().add(new Vector3(0, -0.05, 0)),
          out,
          len,
          droop: 0,
          color,
          segs: 2,
        })
      }
    return { tip, leaves: green, dead }
  })
  // Stilt roots: props from up the trunk, bowing out to the ground around it.
  const stiltCount = at(detail, style.stilts)
  const stilts = Array.from({ length: stiltCount }, (_, k) => {
    const az = (k / stiltCount) * Math.PI * 2 + rand() * 0.4
    const out = new Vector3(Math.cos(az), 0, Math.sin(az))
    const h = 0.5 + rand() * 0.6
    const top = lean.clone().multiplyScalar(h)
    const reach = 0.4 + rand() * 0.3
    const mid = top
      .clone()
      .addScaledVector(out, reach * 0.55)
      .setY(h * 0.45)
    return { top, mid, foot: out.multiplyScalar(reach).setY(0.06) }
  })
  return { wood, tufts, stilts }
}

// One long leaf as a chain of cards bending down along a parabola, ending in a pointed tip.
function strap(sink: Sink, leaf: Strap, width: number) {
  const { base, out, len, droop, color, segs } = leaf
  const pts = Array.from({ length: segs + 1 }, (_, k) => {
    const t = k / segs
    return base
      .clone()
      .addScaledVector(out, len * t)
      .add(new Vector3(0, -droop * len * t * t, 0))
  })
  const flat = new Vector3().crossVectors(out, UP)
  const side = flat.lengthSq() < 1e-4 ? new Vector3(1, 0, 0) : flat.normalize()
  for (let k = 0; k < segs; k++) {
    const up = pts[k + 1].clone().sub(pts[k])
    const normal = new Vector3().crossVectors(side, up).normalize()
    if (normal.y < 0) normal.negate()
    const last = k === segs - 1
    sink.card({
      at: pts[k],
      up: up.clone().normalize(),
      side,
      width: width * (last ? 1.6 : 1 - (0.3 * k) / segs),
      height: up.length() * (last ? 1.15 : 1.02),
      shape: last ? 'petal' : 'white',
      color,
      normal,
    })
  }
}

export function rosette(style: RosetteStyle, detail: number, variant: number): BufferGeometry {
  const { wood, tufts, stilts } = rosettePlan(style, detail, variant)
  const sink = new Sink()
  const sides = at(detail, LIMB_SIDES)
  const bark = new Color(style.bark)
  for (const w of wood) limb(sink, w.from, w.to, w.r0, w.r1, sides, bark, w.grooves)
  for (const tuft of tufts)
    for (const leaf of [...tuft.leaves, ...tuft.dead]) strap(sink, leaf, style.width)
  for (const s of stilts) {
    limb(sink, s.top, s.mid, 0.04, 0.036, sides, bark)
    limb(sink, s.mid, s.foot, 0.036, 0.032, sides, bark)
  }
  return sink.geometry()
}

type Tropical = keyof typeof ATTACH
const tropicalShade = (rand: Rand, colors: string[], i: number) =>
  shade(colors[i % colors.length], 0.9 + rand() * 0.2)

// A stalk from `from` out to a point, ending in one leaf card that points out at `tilt` above
// level; `inner` lays a smaller second card over the leaf for a two-coloured one (caladium).
function stalkLeaf(
  sink: Sink,
  o: {
    a: number
    out: number
    y: number
    size: number
    tilt: number
    shape: Tropical
    color: Color
    from?: Vector3
    width?: number
    inner?: { color: Color; scale: number }
  },
) {
  const h = new Vector3(Math.cos(o.a), 0, Math.sin(o.a))
  const from = o.from ?? new Vector3()
  const tip = h.clone().multiplyScalar(o.out).setY(o.y)
  const d = tip.clone().sub(from)
  const g = new CylinderGeometry(0.006, 0.011, d.length(), 5)
  g.translate(0, d.length() / 2, 0)
  g.applyQuaternion(new Quaternion().setFromUnitVectors(UP, d.clone().normalize()))
  g.translate(from.x, from.y, from.z)
  sink.solid(g, '#6f8f5a')
  const up = h
    .clone()
    .multiplyScalar(Math.cos(o.tilt))
    .add(new Vector3(0, Math.sin(o.tilt), 0))
  const side = new Vector3(-h.z, 0, h.x)
  const face = new Vector3().crossVectors(side, up).normalize()
  if (face.y < 0) face.negate()
  // Lit a little toward the sky, so a clump of big leaves reads as one soft mass.
  const normal = face
    .clone()
    .add(new Vector3(0, 0.5, 0))
    .normalize()
  const leaf = (size: number, color: Color, lift: number) =>
    sink.card({
      at: tip
        .clone()
        .addScaledVector(up, -size * ATTACH[o.shape])
        .addScaledVector(face, lift),
      up,
      side,
      width: (o.width ?? o.size) * (size / o.size),
      height: size,
      shape: o.shape,
      color,
      normal,
    })
  leaf(o.size, o.color, 0)
  if (o.inner) leaf(o.size * o.inner.scale, o.inner.color, 0.004)
  return { tip, up, h }
}

Object.assign(PLANTS, {
  monstera: (d: number) => {
    const rand = mulberry32(41)
    const sink = new Sink()
    const n = at(d, [0, 9, 11, 13, 15])
    for (let i = 0; i < n; i++)
      stalkLeaf(sink, {
        a: (i / n) * Math.PI * 2 + rand() * 0.5,
        out: 0.16 + rand() * 0.2,
        y: 0.4 + rand() * 0.42,
        size: 0.4 + rand() * 0.12,
        // Held out and tipped down, so each leaf faces out as well as up.
        tilt: -0.75 + rand() * 0.6,
        shape: 'monstera',
        color: tropicalShade(rand, ['#4a7d44', '#558a4c', '#437440'], i),
      })
    return sink.geometry()
  },
  anthurium: (d: number) => {
    const rand = mulberry32(42)
    const sink = new Sink()
    const n = at(d, [0, 8, 10, 12, 14])
    for (let i = 0; i < n; i++)
      stalkLeaf(sink, {
        a: (i / n) * Math.PI * 2 + rand() * 0.6,
        out: 0.05 + rand() * 0.08,
        y: 0.14 + rand() * 0.14,
        size: 0.18 + rand() * 0.06,
        tilt: 0.2 + rand() * 0.5,
        shape: 'arrow',
        color: tropicalShade(rand, ['#6f9f60', '#5f9055', '#7aa86a'], i),
      })
    const k = at(d, [0, 3, 4, 4, 5])
    for (let i = 0; i < k; i++) {
      const { tip, up, h } = stalkLeaf(sink, {
        a: (i / k) * Math.PI * 2 + rand(),
        out: 0.08 + rand() * 0.06,
        y: 0.33 + rand() * 0.08,
        size: 0.11,
        tilt: 0.45,
        shape: 'arrow',
        color: shade('#c8283a', 0.95 + rand() * 0.1),
      })
      // The spike stands up and out of the spathe's heart.
      const spike = up.clone().add(UP).normalize()
      const g = new ConeGeometry(0.008, 0.07, 6).translate(0, 0.035, 0)
      g.applyQuaternion(new Quaternion().setFromUnitVectors(UP, spike))
      const at0 = tip.clone().addScaledVector(up, 0.012).addScaledVector(h, 0.004)
      sink.solid(g.translate(at0.x, at0.y, at0.z), '#e8c440')
    }
    return sink.geometry()
  },
  alocasia: (d: number) => {
    const rand = mulberry32(43)
    const sink = new Sink()
    const n = at(d, [0, 5, 6, 7, 8])
    for (let i = 0; i < n; i++)
      stalkLeaf(sink, {
        a: (i / n) * Math.PI * 2 + rand() * 0.5,
        out: 0.06 + rand() * 0.1,
        y: 0.6 + rand() * 0.25,
        size: 0.36 + rand() * 0.08,
        tilt: 0.25 + rand() * 0.5,
        shape: 'arrow',
        color: tropicalShade(rand, ['#6a9a60', '#62935a', '#73a268'], i),
      })
    return sink.geometry()
  },
  caladium: (d: number) => {
    const rand = mulberry32(44)
    const sink = new Sink()
    const n = at(d, [0, 10, 12, 14, 16])
    for (let i = 0; i < n; i++)
      stalkLeaf(sink, {
        a: (i / n) * Math.PI * 2 + rand() * 0.6,
        out: 0.06 + rand() * 0.1,
        y: 0.16 + rand() * 0.12,
        size: 0.18 + rand() * 0.05,
        tilt: 0.3 + rand() * 0.5,
        shape: 'arrow',
        color: tropicalShade(rand, ['#8fbf7e', '#9cc48a'], i),
        inner: {
          color: tropicalShade(rand, ['#f4a6bf', '#f7c4d3', '#f3ece8'], i),
          scale: 0.72,
        },
      })
    return sink.geometry()
  },
  calathea: (d: number) => {
    const rand = mulberry32(45)
    const sink = new Sink()
    const n = at(d, [0, 10, 12, 14, 16])
    for (let i = 0; i < n; i++)
      stalkLeaf(sink, {
        a: (i / n) * Math.PI * 2 + rand() * 0.5,
        out: 0.04 + rand() * 0.08,
        y: 0.14 + rand() * 0.14,
        size: 0.24 + rand() * 0.06,
        tilt: 0.7 + rand() * 0.4,
        shape: 'banded',
        color: tropicalShade(rand, ['#7fae6a', '#86b072', '#74a462'], i),
      })
    return sink.geometry()
  },
  strelitzia: (d: number) => {
    const rand = mulberry32(46)
    const sink = new Sink()
    const n = at(d, [0, 8, 10, 12, 14])
    for (let i = 0; i < n; i++) {
      const size = 0.4 + rand() * 0.08
      stalkLeaf(sink, {
        // A fan in one plane, as the leaves grow from one flat base.
        a: (i % 2 ? Math.PI : 0) + (rand() - 0.5) * 0.9,
        out: 0.04 + rand() * 0.1,
        y: 0.45 + rand() * 0.25,
        size,
        width: size * PADDLE_CARD,
        tilt: 1.0 + rand() * 0.35,
        shape: 'paddle',
        color: tropicalShade(rand, ['#5f8a55', '#6a9460', '#56804e'], i),
      })
    }
    for (let i = 0; i < at(d, [0, 2, 2, 3, 3]); i++) {
      const a = rand() * Math.PI * 2
      const h = new Vector3(Math.cos(a), 0, Math.sin(a))
      const top = new Vector3(h.x * 0.08, 0.95 + rand() * 0.1, h.z * 0.08)
      sink.solid(
        new CylinderGeometry(0.008, 0.012, top.y, 5)
          .translate(0, top.y / 2, 0)
          .translate(top.x, 0, top.z),
        '#6f8f5a',
      )
      // A long beak lying level, with orange petals rising from it and one blue tongue.
      const beak = new ConeGeometry(0.028, 0.24, 6).translate(0, 0.12, 0)
      beak.applyQuaternion(new Quaternion().setFromUnitVectors(UP, h))
      sink.solid(beak.translate(top.x, top.y, top.z), '#6a7a5e')
      const side = new Vector3(-h.z, 0, h.x)
      const mid = top.clone().addScaledVector(h, 0.08)
      for (let k = 0; k < 3; k++) {
        const up = h
          .clone()
          .multiplyScalar(0.2 + k * 0.15)
          .add(new Vector3(0, 1, 0))
          .addScaledVector(side, (k - 1) * 0.35)
          .normalize()
        sink.card({
          at: mid,
          up,
          side,
          width: 0.08,
          height: 0.2,
          shape: 'petal',
          color: shade('#e8862a', 0.95 + rand() * 0.1),
          normal: UP,
        })
      }
      sink.card({
        at: mid,
        up: h
          .clone()
          .add(new Vector3(0, 0.5, 0))
          .normalize(),
        side,
        width: 0.06,
        height: 0.15,
        shape: 'petal',
        color: shade('#3d5fb0', 1),
        normal: UP,
      })
    }
    return sink.geometry()
  },
  banana: (d: number) => {
    const rand = mulberry32(47)
    const sink = new Sink()
    const trunk = 1.3
    sink.solid(new CylinderGeometry(0.09, 0.13, trunk, 8).translate(0, trunk / 2, 0), '#7e9a4e')
    const n = at(d, [0, 8, 9, 10, 11])
    const segs = 3
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + rand() * 0.4
      const h = new Vector3(Math.cos(a), 0, Math.sin(a))
      // The newest leaf stands almost upright; the rest arch out and down.
      const young = i === 0
      const tilt = young ? 1.3 : 0.55 + rand() * 0.4
      const droop = young ? 0.1 : 0.5 + rand() * 0.25
      const len = young ? 0.9 : 1.1 + rand() * 0.25
      const base = new Vector3(0, trunk, 0).addScaledVector(h, 0.05)
      const start = base
        .clone()
        .addScaledVector(h, young ? 0.02 : 0.14)
        .add(new Vector3(0, young ? 0.12 : 0.1, 0))
      sink.solid(
        new CylinderGeometry(0.012, 0.02, start.distanceTo(base), 5)
          .translate(0, start.distanceTo(base) / 2, 0)
          .applyQuaternion(
            new Quaternion().setFromUnitVectors(UP, start.clone().sub(base).normalize()),
          )
          .translate(base.x, base.y, base.z),
        '#7e9a4e',
      )
      const pts = Array.from({ length: segs + 1 }, (_, k) => {
        const t = k / segs
        return start
          .clone()
          .addScaledVector(h, len * t * Math.cos(tilt))
          .add(new Vector3(0, len * t * Math.sin(tilt) - droop * len * t * t, 0))
      })
      const side = new Vector3(-h.z, 0, h.x)
      const color = tropicalShade(rand, ['#8db04e', '#97b85a', '#83a646'], i)
      for (let k = 0; k < segs; k++) {
        const up = pts[k + 1].clone().sub(pts[k])
        const face = new Vector3().crossVectors(side, up).normalize()
        if (face.y < 0) face.negate()
        sink.card({
          at: pts[k],
          up: up.clone().normalize(),
          side,
          // An arching leaf's chords run shorter than its length, so it is drawn a little narrower.
          width: len * PADDLE_CARD * 0.9,
          height: up.length() * 1.02,
          shape: 'paddle',
          color,
          normal: face.add(new Vector3(0, 0.5, 0)).normalize(),
          span: [k / segs, (k + 1) / segs],
        })
      }
    }
    return sink.geometry()
  },
})
