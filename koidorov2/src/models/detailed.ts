import {
  type BufferGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  Float32BufferAttribute,
  BufferGeometry as Geometry,
  Quaternion,
  Vector3,
} from 'three'
import { deepen, pastel } from '../palette'
import { mulberry32, type Rand } from '../random'
import { CENTRED, type Shape, uv } from './leaves'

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

  private vertex(p: Vector3, n: Vector3, c: Color, u: number, v: number, soft = pastel(c)) {
    this.pos.push(p.x, p.y, p.z)
    this.nor.push(n.x, n.y, n.z)
    this.col.push(soft.r, soft.g, soft.b)
    this.uvs.push(u, v)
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
  // pastel lift, so the shading is not lifted away again.
  bark(
    geometry: BufferGeometry,
    color: Color,
    shadeAt: (p: Vector3, n: Vector3, i: number) => number,
  ) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry
    const p = g.getAttribute('position')
    const n = g.getAttribute('normal')
    const soft = pastel(color)
    const w = uv('white')
    for (let i = 0; i < p.count; i++) {
      const a = new Vector3().fromBufferAttribute(p, i)
      const b = new Vector3().fromBufferAttribute(n, i)
      this.vertex(a, b, color, w.u0, w.v0, deepen(soft, shadeAt(a, b, i)))
    }
  }

  // A flat card showing one shape. `up` runs from the shape's base to its top; every corner
  // shares `normal`, so a crown of cards lights as one soft volume rather than as paper.
  card(o: {
    at: Vector3
    up: Vector3
    side: Vector3
    width: number
    height: number
    shape: Shape
    color: Color
    normal: Vector3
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
    const r = uv(o.shape)
    const n = o.normal
    this.vertex(bl, n, o.color, r.u0, r.v0)
    this.vertex(br, n, o.color, r.u1, r.v0)
    this.vertex(tr, n, o.color, r.u1, r.v1)
    this.vertex(bl, n, o.color, r.u0, r.v0)
    this.vertex(tr, n, o.color, r.u1, r.v1)
    this.vertex(tl, n, o.color, r.u0, r.v1)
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
// on its underside, and with lengthwise grooves when `grooves` is set.
function limb(
  sink: Sink,
  from: Vector3,
  to: Vector3,
  r0: number,
  r1: number,
  sides: number,
  bark: Color,
  grooves = false,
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
  sink.bark(flat, bark, (p, n, i) => {
    const t = Math.min(1, Math.max(0, p.y / 1.2))
    const ground = 0.3 + 0.7 * t * t * (3 - 2 * t)
    const under = 1 + 0.6 * Math.min(0, n.y)
    return ground * under * (groove[index[i]] ? 0.6 : 1)
  })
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

type TreeStyle = {
  reach: number // metres from the trunk top to the crown's edge
  trunk: number
  trunkRadius: number
  spread: number // radians each split leans away from its parent
  lift: number // how much branches turn upward
  ratio: number // each branch's length over its parent's
  bark: string
  leaf: Shape
  leafColors: string[]
  bloom: Shape
  bloomColors: string[]
  bloomShare: Levels<number>
}

export const TREE_STYLES: Record<'phuong' | 'mai' | 'dao', TreeStyle> = {
  phuong: {
    reach: 2.0,
    trunk: 1.6,
    trunkRadius: 0.16,
    spread: 0.95,
    lift: 0.3,
    ratio: 0.72,
    bark: '#4a3a30',
    leaf: 'frond',
    leafColors: ['#3f7a2a', '#4f8a2f', '#5f9a35', '#356b25'],
    bloom: 'blossom',
    bloomColors: ['#f0561d', '#f46a24', '#e2441a', '#f7822e'],
    bloomShare: [0, 0.12, 0.16, 0.2, 0.22],
  },
  mai: {
    reach: 1.3,
    trunk: 1.3,
    trunkRadius: 0.1,
    spread: 0.7,
    lift: 0.45,
    ratio: 0.7,
    bark: '#4e3826',
    leaf: 'leaf',
    leafColors: ['#6f9a3a', '#7faa45', '#5f8a32'],
    bloom: 'blossom',
    bloomColors: ['#f5c431', '#f0b81e', '#f8d24a'],
    bloomShare: [0, 0.45, 0.5, 0.55, 0.55],
  },
  dao: {
    reach: 1.35,
    trunk: 1.35,
    trunkRadius: 0.1,
    spread: 0.75,
    lift: 0.4,
    ratio: 0.7,
    bark: '#4e3826',
    leaf: 'leaf',
    leafColors: ['#6f9a3a', '#7faa45', '#5f8a32'],
    bloom: 'blossom',
    bloomColors: ['#f2a7bb', '#ee93ab', '#f7bfcd'],
    bloomShare: [0, 0.45, 0.5, 0.55, 0.55],
  },
}

export const TREE_LEAVES: Levels<number> = [0, 400, 1200, 2500, 3000]
const SPLITS: Levels<number> = [0, 2, 3, 4, 4]
const LIMB_SIDES: Levels<number> = [6, 8, 10, 12, 14]
const GROOVES_FROM = 3
const CARD_SIZE: Levels<number> = [0, 0.85, 0.7, 0.6, 0.55]

// A branching tree from a seed: trunk, splits, and a cluster of leaf cards at each tip.
export function tree(style: TreeStyle, detail: number, variant: number): BufferGeometry {
  const rand = mulberry32(1000 + variant * 97 + detail)
  const sink = new Sink()
  const bark = new Color(style.bark)
  const depth = at(detail, SPLITS)
  const sides = at(detail, LIMB_SIDES)
  const tips: { from: Vector3; to: Vector3 }[] = []
  // The first split's length, so the crown reaches the same size at every depth.
  const first = (style.reach * (1 - style.ratio)) / (1 - style.ratio ** depth)

  function grow(from: Vector3, dir: Vector3, len: number, radius: number, d: number) {
    const to = from.clone().addScaledVector(dir, len)
    limb(sink, from, to, radius, radius * 0.68, sides, bark, detail >= GROOVES_FROM)
    if (d === 0) {
      tips.push({ from, to })
      return
    }
    const n = d === depth ? 3 : rand() < 0.4 ? 3 : 2
    const p1 = new Vector3().crossVectors(dir, Math.abs(dir.y) < 0.9 ? UP : new Vector3(1, 0, 0))
    p1.normalize()
    const p2 = new Vector3().crossVectors(dir, p1).normalize()
    const az0 = rand() * Math.PI * 2
    for (let k = 0; k < n; k++) {
      const az = az0 + (k / n) * Math.PI * 2 + (rand() - 0.5) * 0.6
      const tilt = style.spread * (0.75 + rand() * 0.45)
      const next = dir
        .clone()
        .multiplyScalar(Math.cos(tilt))
        .addScaledVector(p1, Math.sin(tilt) * Math.cos(az))
        .addScaledVector(p2, Math.sin(tilt) * Math.sin(az))
      next.y += style.lift
      const childLen = (d === depth ? first : len * style.ratio) * (0.85 + rand() * 0.3)
      grow(to, next.normalize(), childLen, radius * 0.62, d - 1)
    }
  }
  const lean = new Vector3((rand() - 0.5) * 0.12, 1, (rand() - 0.5) * 0.12).normalize()
  // Started a touch above the ground so the leaning trunk's rim never dips below it.
  grow(new Vector3(0, style.trunkRadius * 0.2, 0), lean, style.trunk, style.trunkRadius, depth)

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
  const cards = at(detail, TREE_LEAVES)
  const size = at(detail, CARD_SIZE)
  const bloom = at(detail, style.bloomShare)
  for (let i = 0; i < cards; i++) {
    const tip = tips[i % tips.length]
    // Leaves sit along the outer part of each last branch, so clumps follow the twigs.
    const p = tip.from
      .clone()
      .lerp(tip.to, 0.3 + rand() * 0.7)
      .add(randomUnit(rand).multiplyScalar(0.55 * Math.sqrt(rand())))
    p.y = Math.max(p.y, style.trunk * 1.1) // the crown stays above the bare trunk
    const out = p.clone().sub(centre).normalize()
    const own = p
      .clone()
      .sub(tip.to)
      .add(new Vector3(0, 0.15, 0))
      .normalize()
    const normal = out.clone().multiplyScalar(0.65).addScaledVector(own, 0.35).normalize()
    const up = out
      .clone()
      .addScaledVector(randomUnit(rand), 0.9)
      .add(new Vector3(0, 0.3, 0))
      .normalize()
    const side = new Vector3().crossVectors(up, randomUnit(rand)).normalize()
    // Tops catch more light, and leaves deep in the crown sit in its shade.
    const sun = 0.8 + 0.35 * ((p.y - low) / Math.max(0.01, high - low))
    const depthShade = 0.45 + 0.55 * Math.min(1, p.distanceTo(centre) / reachOut) ** 1.5
    const lit = sun * depthShade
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
    })
  }
  return sink.geometry()
}

// Tre: a clump of jointed canes with narrow leaves along their upper half.
export function bamboo(detail: number, variant: number): BufferGeometry {
  const rand = mulberry32(2000 + variant * 31 + detail)
  const sink = new Sink()
  const canes = at(detail, [7, 8, 10, 11, 12])
  const leaves = at(detail, [0, 30, 60, 100, 140])
  const sides = at(detail, LIMB_SIDES)
  for (let i = 0; i < canes; i++) {
    const a = rand() * Math.PI * 2
    const r = rand() * 0.45
    const base = new Vector3(Math.sin(a) * r, 0, Math.cos(a) * r)
    const h = 3.4 + rand() * 1.2
    const top = base.clone().add(new Vector3(base.x * 0.6, h, base.z * 0.6))
    const green = shade(i % 2 ? '#7fa04e' : '#6b8f3f', 0.9 + rand() * 0.2)
    const joints = Math.round(h / 0.45)
    for (let j = 0; j < joints; j++) {
      const p = base.clone().lerp(top, j / joints)
      const q = base.clone().lerp(top, (j + 1) / joints)
      limb(sink, p, q, 0.05, 0.045, sides, green)
      sink.solid(
        new CylinderGeometry(0.056, 0.056, 0.03, sides).translate(q.x, q.y, q.z),
        shade('#5f7f37', 1),
      )
    }
    for (let k = 0; k < leaves / canes; k++) {
      const p = base.clone().lerp(top, 0.5 + rand() * 0.5)
      const out = p.clone().setY(0).normalize().addScaledVector(randomUnit(rand), 0.6).normalize()
      const up = out
        .clone()
        .add(new Vector3(0, 0.2, 0))
        .normalize()
      const side = new Vector3().crossVectors(up, UP).normalize()
      const s = 0.5 + rand() * 0.2
      const color = shade(
        ['#5f8a3e', '#6f9a45', '#4f7a35'][Math.floor(rand() * 3)],
        0.9 + rand() * 0.2,
      )
      sink.card({ at: p, up, side, width: s * 0.7, height: s, shape: 'narrow', color, normal: out })
    }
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
  },
) {
  const rand = mulberry32(o.seed)
  const sink = new Sink()
  const n = at(detail, o.blades)
  for (let i = 0; i < n; i++) {
    const height = o.height * (0.7 + rand() * 0.3)
    const dir = (i / n) * Math.PI * 2 + rand() * 0.4
    const spine = blade(sink, {
      base: new Vector3(Math.cos(dir) * 0.02, 0, Math.sin(dir) * 0.02),
      height: o.plume && i % 2 === 0 ? height * 0.75 : height,
      width: 0.018,
      lean: o.spread * (0.5 + rand() * 0.5),
      dir,
      segments: at(detail, TUFT_SEGMENTS),
      color: shade(o.colors[i % o.colors.length], 0.9 + rand() * 0.2),
    })
    if (o.plume && i % 2 === 0) {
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
        width: 0.09,
        height: o.height * 0.3,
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
      blades: [14, 24, 30, 36, 44],
      height: 0.7,
      spread: 0.22,
      colors: ['#c9a45e', '#d8b874', '#b8924d'],
      plume: '#ecdcaa',
    }).geometry(),
  fescue: (d) =>
    grasses(d, {
      seed: 2,
      blades: [16, 20, 28, 36, 44],
      height: 0.28,
      spread: 0.12,
      colors: ['#6f8e9e', '#87a3b1', '#5f7f8f'],
    }).geometry(),
  fountain: (d) =>
    grasses(d, {
      seed: 3,
      blades: [14, 24, 30, 36, 44],
      height: 0.6,
      spread: 0.32,
      colors: ['#9fa070', '#a8916a', '#8f9a62'],
      plume: '#e0c9b8',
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
}

// One blade of the lawn, darker at the root so the field reads as depth rather than paint.
export function fieldBlade(detail: number): BufferGeometry {
  const sink = new Sink()
  blade(sink, {
    base: new Vector3(),
    height: 0.24,
    width: 0.014,
    lean: 0.07,
    dir: 0,
    segments: at(detail, BLADE_SEGMENTS),
    color: new Color('#ffffff'),
  })
  for (let i = 0; i < sink.col.length; i += 3) {
    const k = 0.45 + 0.6 * (sink.pos[i + 1] / 0.24)
    sink.col[i] *= k
    sink.col[i + 1] *= k
    sink.col[i + 2] *= k
  }
  return sink.geometry()
}
