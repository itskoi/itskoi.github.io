import { type BufferGeometry, Color } from 'three'
import { deepen } from '../palette'

// The share of light left at the darkest spot of each term: the mockup's strong setting.
export const SHADE = { ground: 0.35, depth: 0.4, bark: 0.45, clump: 0.15 }

const smooth = (t: number) => {
  const x = Math.min(1, Math.max(0, t))
  return x * x * (3 - 2 * x)
}

// Darkens a built tree or plant where light can't reach it. Band-exempt models (raw) are
// multiplied; the rest move toward the botanical band's floor and never past it.
export function bake(g: BufferGeometry, { raw }: { raw: boolean }): BufferGeometry {
  const pos = g.getAttribute('position')
  const col = g.getAttribute('color')
  let top = 0
  for (let i = 0; i < pos.count; i++) top = Math.max(top, pos.getY(i))
  const band = Math.min(0.5, 0.6 * top)
  const c = new Color()
  for (let i = 0; i < pos.count; i++) {
    const k = SHADE.ground + (1 - SHADE.ground) * smooth(pos.getY(i) / band)
    if (k >= 1) continue
    c.fromBufferAttribute(col, i)
    const out = raw ? c.multiplyScalar(k) : deepen(c, k)
    col.setXYZ(i, out.r, out.g, out.b)
  }
  return g
}
