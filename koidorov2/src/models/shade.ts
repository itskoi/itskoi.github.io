import { type BufferGeometry, Color, Vector3 } from 'three'
import { deepen } from '../palette'
import { uv } from './leaves'

// The share of light left at the darkest spot of each term: the mockup's strong setting.
export const SHADE = { ground: 0.35, depth: 0.4, bark: 0.45, clump: 0.15 }

const smooth = (t: number) => {
  const x = Math.min(1, Math.max(0, t))
  return x * x * (3 - 2 * x)
}

// Darkens a built tree or plant where light can't reach it: near the ground, with depth the
// leaves deep inside it, and on a tree the bark inside its crown. Band-exempt models (raw) are multiplied; the rest move toward the
// botanical band's floor and never past it.
export function bake(
  g: BufferGeometry,
  { raw, depth, tree }: { raw: boolean; depth: boolean; tree: boolean },
): BufferGeometry {
  const pos = g.getAttribute('position')
  const col = g.getAttribute('color')
  const tex = g.getAttribute('uv')
  // Bark and solids sample the atlas's white patch; everything else is a leaf.
  const white = uv('white')
  const bark = (i: number) => tex.getX(i) === white.u0 && tex.getY(i) === white.v0
  const v = new Vector3()
  const mid = new Vector3()
  let top = 0
  let leaves = 0
  let low = Number.POSITIVE_INFINITY
  for (let i = 0; i < pos.count; i++) {
    top = Math.max(top, pos.getY(i))
    if (bark(i)) continue
    mid.add(v.fromBufferAttribute(pos, i))
    low = Math.min(low, v.y)
    leaves++
  }
  if (leaves) mid.divideScalar(leaves)
  let reach = 1e-3
  for (let i = 0; i < pos.count; i++)
    if (!bark(i)) reach = Math.max(reach, mid.distanceTo(v.fromBufferAttribute(pos, i)))
  const band = Math.min(0.5, 0.6 * top)
  const c = new Color()
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i)
    let k = SHADE.ground + (1 - SHADE.ground) * smooth(v.y / band)
    if (depth && !bark(i))
      k *= SHADE.depth + (1 - SHADE.depth) * Math.min(1, v.distanceTo(mid) / reach) ** 1.2
    if (tree && bark(i) && v.y > low) {
      const out = Math.hypot(v.x - mid.x, v.z - mid.z) / reach
      k *= SHADE.bark + (1 - SHADE.bark) * smooth((out - 0.3) / 0.6)
    }
    if (k >= 1) continue
    c.fromBufferAttribute(col, i)
    const out = raw ? c.multiplyScalar(k) : deepen(c, k)
    col.setXYZ(i, out.r, out.g, out.b)
  }
  return g
}
