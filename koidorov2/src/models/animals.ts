import {
  type BufferGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  Euler,
  Float32BufferAttribute,
  LatheGeometry,
  Matrix4,
  Quaternion,
  Shape,
  ShapeGeometry,
  SphereGeometry,
  Vector2,
  Vector3,
} from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { paint } from '../palette'
import { at, type Levels } from './detailed'
import { uv } from './leaves'
import { type ButterflyKind, WING_BASE, WING_BOX, wingOutlines } from './wings'

// Where an animal is and what its parts are doing, worked out from its seed and the time.
export type Pose = {
  dx: number
  dy: number
  dz: number
  heading: number
  flap: number // wing angle, radians
  peck: number // 0..1 head dip
  flying: number // 0 or 1
  rest: number // 0 moving, 1 settled
}

export const REST: Record<RigId, Pose> = {
  songbird: { dx: 0, dy: 0, dz: 0, heading: 0, flap: 0, peck: 0, flying: 0, rest: 1 },
  butterfly: { dx: 0, dy: 0.3, dz: 0, heading: 0, flap: 0.6, peck: 0, flying: 1, rest: 1 },
}

export type RigId = 'songbird' | 'butterfly'
export const RIG_IDS: readonly RigId[] = ['songbird', 'butterfly']
export const isRig = (id: string): id is RigId => (RIG_IDS as readonly string[]).includes(id)

// One moving part: its geometry is built around its pivot, which sits in its parent's space.
export type Joint = {
  name: string
  parent: string | null
  pivot: Vector3
  geometry: BufferGeometry
}

// A colour, or one worked out from where each vertex sits (a robin's breast, a feather's tip).
type Paint = string | ((p: Vector3) => Color)
type Part = { geometry: BufferGeometry; paint: Paint }
type Place = {
  x?: number
  y?: number
  z?: number
  rx?: number
  ry?: number
  rz?: number
  sz?: number
}

function put(geometry: BufferGeometry, paint: Paint, p: Place = {}): Part {
  const m = new Matrix4().compose(
    new Vector3(p.x ?? 0, p.y ?? 0, p.z ?? 0),
    new Quaternion().setFromEuler(new Euler(p.rx ?? 0, p.ry ?? 0, p.rz ?? 0, 'YXZ')),
    new Vector3(1, 1, p.sz ?? 1),
  )
  return { geometry: geometry.applyMatrix4(m), paint }
}

// Level 1 is flat-shaded, as every draft is; above it, parts keep their smooth normals and point
// at the leaf texture's white patch, still in the breeze.
function solid(parts: Part[], detail: number): BufferGeometry {
  const v = new Vector3()
  const w = uv('white')
  const merged = mergeGeometries(
    parts.map(({ geometry, paint: pt }) => {
      const g = geometry.index ? geometry.toNonIndexed() : geometry
      const pos = g.getAttribute('position')
      const flat = typeof pt === 'string' ? paint(pt) : null
      const col: number[] = []
      for (let i = 0; i < pos.count; i++) {
        const c = flat ?? paint(pt instanceof Function ? pt(v.fromBufferAttribute(pos, i)) : pt)
        col.push(c.r, c.g, c.b)
      }
      g.setAttribute('color', new Float32BufferAttribute(col, 3))
      if (!g.getAttribute('uv')) g.setAttribute('uv', new Float32BufferAttribute(pos.count * 2, 2))
      if (detail === 1) g.deleteAttribute('normal')
      return g
    }),
  )
  if (detail === 1) {
    merged.computeVertexNormals()
    merged.deleteAttribute('uv')
    return merged
  }
  const keepUv = parts.every((p) => p.geometry.userData.wing)
  if (!keepUv) {
    const t = merged.getAttribute('uv')
    for (let i = 0; i < t.count; i++) t.setXY(i, w.u0, w.v0)
  }
  merged.setAttribute(
    'flutter',
    new Float32BufferAttribute(merged.getAttribute('position').count, 1),
  )
  return merged
}

const ROUND: Levels<number> = [6, 10, 14, 16, 20]
const sphere = (r: number, d: number) => new SphereGeometry(r, at(d, ROUND), at(d, ROUND) * 0.7)

// A body of revolution along +x: the profile gives [x, radius] pairs from back to front.
function lathe(profile: [number, number][], d: number): BufferGeometry {
  const g = new LatheGeometry(
    profile.map(([x, r]) => new Vector2(Math.max(r, 0.0001), x)),
    at(d, ROUND),
  )
  g.rotateZ(-Math.PI / 2)
  g.computeVertexNormals()
  return g
}

const mix = (a: string, b: string, t: number) =>
  new Color(a).lerp(new Color(b), Math.min(1, Math.max(0, t)))
const step = (e0: number, e1: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)))
  return t * t * (3 - 2 * t)
}

function flatShape(points: (s: Shape) => void, segments: number) {
  const s = new Shape()
  points(s)
  return new ShapeGeometry(s, segments)
}

// The darkest an animal part may be: the botanical band's floor, even under the darkest tint.
const INK = '#453b33'

// A robin: olive-brown back, orange face and breast, cream belly.
const OLIVE = '#7a6446'
const ROBIN = '#d8733a'
const BELLY = '#eee4d2'
// The robin is drawn at the mockup's proportions, then brought down to a real robin's 14 cm.
const ROBIN_SIZE = 0.82

function songbird(d: number): Joint[] {
  const curve = at(d, [1, 3, 5, 6, 8])
  const plumage = (p: Vector3) => {
    const breast = step(-0.03, 0, p.x) * step(0.022, 0.005, p.y)
    const belly = step(-0.012, -0.03, p.y) * step(0.03, 0, p.x)
    return mix(OLIVE, '#9aa1a0', step(0.03, 0.02, p.y) * step(-0.02, 0.01, p.x) * 0.5)
      .lerp(new Color(ROBIN), breast)
      .lerp(new Color(BELLY), belly)
  }
  const tail = flatShape((s) => {
    s.moveTo(0, 0.006)
    s.lineTo(-0.05, 0.016)
    s.quadraticCurveTo(-0.056, 0, -0.05, -0.016)
    s.lineTo(0, -0.006)
  }, curve).rotateX(Math.PI / 2)
  const body = solid(
    [
      put(
        lathe(
          [
            [-0.058, 0],
            [-0.052, 0.017],
            [-0.032, 0.031],
            [-0.004, 0.038],
            [0.024, 0.035],
            [0.042, 0.026],
            [0.052, 0.012],
            [0.055, 0],
          ],
          d,
        ),
        plumage,
        { sz: 0.9, rz: 0.18 },
      ),
      put(tail, '#5c4934', { x: -0.045, y: 0.012, rz: 0.35 }),
    ],
    d,
  )
  const head = solid(
    [
      put(sphere(0.025, d), (p) =>
        mix(OLIVE, ROBIN, step(0.012, -0.004, p.y) * step(-0.012, 0.006, p.x)),
      ),
      put(new ConeGeometry(0.0058, 0.02, at(d, [4, 6, 8, 8, 8])), INK, {
        x: 0.03,
        y: -0.003,
        rz: -Math.PI / 2,
      }),
      ...[1, -1].map((s) => put(sphere(0.0052, d), INK, { x: 0.016, y: 0.007, z: 0.019 * s })),
    ],
    d,
  )
  // Wings are built lying flat out to the side; folded, they hang against the body.
  const wing = (s: number) =>
    solid(
      [
        put(
          flatShape((w) => {
            w.moveTo(0.012, 0)
            w.quadraticCurveTo(0.004, 0.026, -0.025, 0.028)
            w.lineTo(-0.05, 0.022)
            w.lineTo(-0.058, 0.016)
            w.lineTo(-0.07, 0.01)
            w.lineTo(-0.064, 0.004)
            w.quadraticCurveTo(-0.03, -0.004, 0.012, 0)
          }, curve).rotateX((s * Math.PI) / 2),
          (p) => mix('#6a5135', '#a48a62', step(-0.035, -0.065, p.x)),
        ),
      ],
      d,
    )
  const leg = solid(
    [
      put(new CylinderGeometry(0.0025, 0.0025, 0.032, at(d, [3, 5, 5, 6, 6])), '#7c6a58', {
        y: -0.015,
      }),
      put(new CylinderGeometry(0.0018, 0.0018, 0.018, at(d, [3, 4, 4, 5, 5])), '#7c6a58', {
        x: 0.007,
        y: -0.029,
        rz: Math.PI / 2,
      }),
    ],
    d,
  )
  const joints: Joint[] = [
    { name: 'body', parent: null, pivot: new Vector3(0, 0.058, 0), geometry: body },
    { name: 'head', parent: 'body', pivot: new Vector3(0.038, 0.034, 0), geometry: head },
    { name: 'wingL', parent: 'body', pivot: new Vector3(0.012, 0.02, 0.03), geometry: wing(1) },
    { name: 'wingR', parent: 'body', pivot: new Vector3(0.012, 0.02, -0.03), geometry: wing(-1) },
    { name: 'legL', parent: null, pivot: new Vector3(0.004, 0.03, 0.011), geometry: leg },
    { name: 'legR', parent: null, pivot: new Vector3(0.004, 0.03, -0.011), geometry: leg.clone() },
  ]
  for (const j of joints) {
    j.geometry.scale(ROBIN_SIZE, ROBIN_SIZE, ROBIN_SIZE)
    j.pivot.multiplyScalar(ROBIN_SIZE)
  }
  return joints
}

// A butterfly: slender body, antennae, and two pairs of wings in wing-space uvs, so the
// garden can lay its kind's painted texture over them.
function butterfly(d: number, kind: ButterflyKind): Joint[] {
  const dark = INK
  const body = solid(
    [
      put(
        lathe(
          [
            [-0.03, 0],
            [-0.027, 0.0028],
            [-0.012, 0.0036],
            [-0.003, 0.003],
            [0, 0],
          ],
          d,
        ),
        dark,
      ),
      put(sphere(0.0045, d), INK, { x: 0.002 }),
      put(sphere(0.0035, d), dark, { x: 0.009 }),
      ...[1, -1].flatMap((s) => [
        put(new CylinderGeometry(0.0005, 0.0005, 0.02, 3), dark, {
          x: 0.017,
          y: 0.006,
          z: 0.004 * s,
          rz: -1.0,
          rx: 0.3 * s,
        }),
        put(sphere(0.0012, 1), dark, { x: 0.026, y: 0.012, z: 0.007 * s }),
      ]),
    ].map((p) => {
      p.geometry.rotateZ(0.15)
      return p
    }),
    d,
  )
  const B = WING_BOX
  const wing = (s: number) =>
    solid(
      wingOutlines(kind).map((o) => {
        const g = flatShape((w) => {
          w.moveTo(o[0][0], o[0][1])
          for (const [x, y] of o.slice(1)) w.lineTo(x, y)
        }, 1)
        const pos = g.getAttribute('position')
        const t = g.getAttribute('uv')
        for (let i = 0; i < pos.count; i++)
          t.setXY(i, (pos.getX(i) - B.x0) / (B.x1 - B.x0), pos.getY(i) / B.y1)
        g.rotateX((s * Math.PI) / 2)
        g.userData.wing = true
        return { geometry: g, paint: WING_BASE[kind] }
      }),
      d,
    )
  return [
    { name: 'body', parent: null, pivot: new Vector3(0, 0.005, 0), geometry: body },
    { name: 'wingL', parent: 'body', pivot: new Vector3(0.002, 0.002, 0), geometry: wing(1) },
    { name: 'wingR', parent: 'body', pivot: new Vector3(0.002, 0.002, 0), geometry: wing(-1) },
  ]
}

export function rig(id: RigId, detail: number, kind: ButterflyKind = 'monarch'): Joint[] {
  return id === 'songbird' ? songbird(detail) : butterfly(detail, kind)
}

const scratch = { q: new Quaternion(), e: new Euler(), p: new Vector3(), s: new Vector3() }

// A joint's matrix in its parent's space, for a pose.
export function jointMatrix(id: RigId, joint: Joint, pose: Pose, out = new Matrix4()) {
  const { e, p, s } = scratch
  p.copy(joint.pivot)
  e.set(0, 0, 0)
  s.setScalar(1)
  if (id === 'songbird') {
    const open = pose.flying
    if (joint.name === 'body') e.z = -0.35 * pose.peck
    else if (joint.name === 'head') {
      e.z = -pose.peck
      p.y -= 0.025 * ROBIN_SIZE * pose.peck
    } else if (joint.name === 'wingL') e.set(1.45 * (1 - open) - pose.flap * open, 1.3 * open, 0)
    else if (joint.name === 'wingR') e.set(-1.45 * (1 - open) + pose.flap * open, -1.3 * open, 0)
    else if (pose.flying >= 0.5) s.setScalar(0.0001) // legs tuck away in flight
  } else if (joint.name === 'wingL') e.x = -pose.flap
  else if (joint.name === 'wingR') e.x = pose.flap
  return out.compose(p, scratch.q.setFromEuler(e), s)
}

// Every joint's matrix in the animal's own space, parents first.
export function poseMatrices(id: RigId, joints: Joint[], pose: Pose): Matrix4[] {
  const out: Matrix4[] = []
  for (const j of joints) {
    const m = jointMatrix(id, j, pose)
    const parent = joints.findIndex((k) => k.name === j.parent)
    out.push(parent < 0 ? m : out[parent].clone().multiply(m))
  }
  return out
}

// The animal in its resting pose as one geometry, standing on the ground: for avatars, tests
// and anywhere a still model is enough.
export function restModel(id: RigId, detail: number): BufferGeometry {
  const joints = rig(id, detail)
  const ms = poseMatrices(id, joints, REST[id])
  const merged = mergeGeometries(joints.map((j, i) => j.geometry.clone().applyMatrix4(ms[i])))
  if (detail > 1) {
    const w = uv('white')
    const t = merged.getAttribute('uv')
    for (let i = 0; i < t.count; i++) t.setXY(i, w.u0, w.v0)
  }
  return merged
}
