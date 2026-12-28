import {
  type BufferGeometry,
  Color,
  Euler,
  Float32BufferAttribute,
  LatheGeometry,
  Matrix4,
  Quaternion,
  SphereGeometry,
  Vector2,
  Vector3,
} from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { paint } from '../palette'
import { at, type Levels } from './detailed'
import { uv } from './leaves'

// Smooth-shaded parts coloured vertex by vertex: the animals and the pond's plants.

// A colour, or one worked out from where each vertex sits (a robin's breast, a feather's tip).
export type Paint = string | ((p: Vector3) => Color)
export type Part = { geometry: BufferGeometry; paint: Paint }
export type Place = {
  x?: number
  y?: number
  z?: number
  rx?: number
  ry?: number
  rz?: number
  sx?: number
  sy?: number
  sz?: number
}

export function put(geometry: BufferGeometry, paint: Paint, p: Place = {}): Part {
  const m = new Matrix4().compose(
    new Vector3(p.x ?? 0, p.y ?? 0, p.z ?? 0),
    new Quaternion().setFromEuler(new Euler(p.rx ?? 0, p.ry ?? 0, p.rz ?? 0, 'YXZ')),
    new Vector3(p.sx ?? 1, p.sy ?? 1, p.sz ?? 1),
  )
  return { geometry: geometry.applyMatrix4(m), paint }
}

// Level 1 is flat-shaded, as every draft is; above it, parts keep their smooth normals and point
// at the leaf texture's white patch, still in the breeze.
export function solid(parts: Part[], detail: number): BufferGeometry {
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

export const ROUND: Levels<number> = [6, 10, 14, 16, 20]
export const sphere = (r: number, d: number) =>
  new SphereGeometry(r, at(d, ROUND), at(d, ROUND) * 0.7)

// A body of revolution along +x: the profile gives [x, radius] pairs from back to front.
export function lathe(profile: [number, number][], d: number): BufferGeometry {
  const g = new LatheGeometry(
    profile.map(([x, r]) => new Vector2(Math.max(r, 0.0001), x)),
    at(d, ROUND),
  )
  g.rotateZ(-Math.PI / 2)
  g.computeVertexNormals()
  return g
}

export const mix = (a: string, b: string, t: number) =>
  new Color(a).lerp(new Color(b), Math.min(1, Math.max(0, t)))
export const step = (e0: number, e1: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)))
  return t * t * (3 - 2 * t)
}
