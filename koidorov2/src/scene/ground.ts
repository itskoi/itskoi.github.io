import { Color, SRGBColorSpace } from 'three'
import { brush } from '../brushes'
import { BARE, CELL, GRID, HALF, type Item } from '../garden'
import { isRig } from '../models/animals'
import { FOOTPRINT } from '../models/models'
import { paint } from '../palette'

// The texture is sRGB, so texels hold sRGB bytes.
const bytes = (hex: string, lift = true) => {
  const { r, g, b } = (lift ? paint(hex) : new Color(hex)).getRGB(
    { r: 0, g: 0, b: 0 },
    SRGBColorSpace,
  )
  return [r * 255, g * 255, b * 255]
}
// The last entry is bare's, never seen: bare pixels are see-through.
const COLORS = ['#c4a57c', '#9cbf7a', '#e6dcc2', '#6fa3b3', '#c9c4b6', '#a9a48f', '#c4a57c'].map(
  (h) => bytes(h),
)
// Smooth ground sits under tone mapping and real shade, so it uses slightly deeper tones.
const RICH = ['#c4a682', '#6f8f4a', '#cdbb94', '#3f7a8a', '#b3ad9e', '#8f8a76', '#c4a682'].map(
  (h) => bytes(h),
)
const GRASS = 1
const WATER = 3
const MASK: Record<number, number> = { 0: 0, 2: 1, 4: 2, 5: 1 } // ground to mask channel
// A pond from level 3: dark wet earth at the bank, muddy olive shallows, deep teal in the middle.
const WET = bytes('#4e3f2e')
const SHALLOW = bytes('#6a6a46')
const MID = bytes('#3e6a6c')
const DEEP = bytes('#21434a')
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
const mix = (p: number[], q: number[], t: number) => p.map((v, i) => v + (q[i] - v) * t)
const waterTone = (d: number) =>
  mix(
    mix(mix(WET, SHALLOW, smooth(0.2, 0.42, d)), MID, smooth(0.45, 1.1, d)),
    DEEP,
    smooth(1, 2.4, d),
  )
// From level 2 the lawn grows on Grass, and the soil between its sprays reads as deep olive shade.
const LAWN_FROM = 2
const UNDER_LAWN = bytes('#566a1c', false)
const underLawn = (colors: number[][]) => colors.map((c, i) => (i === GRASS ? UNDER_LAWN : c))
const FLAT_LAWN = underLawn(COLORS)
const RICH_LAWN = underLawn(RICH)
export const SMOOTH_FROM = 3
const SCALE = 8 // texture pixels a cell once borders are smooth
const REACH = 1.5 // cells over which neighbouring grounds blend into a curve

const SHADE: Record<string, number> = { tree: 0.45, plant: 0.3, decoration: 0.25, animal: 0.2 }
const DARKEST = 0.7

// `mask` marks, from SMOOTH_FROM, which fine surface each pixel shows: red soil, green path (and the
// grit between stepping stones), blue gravel.
export type GroundPixels = { size: number; data: Uint8Array; mask?: Uint8Array }

// For each cell of ground g: its distance in cells to the nearest painted cell of another ground,
// measured from the cell's edge (0.5 less than centre to centre), capped at 4. Bare cells and the
// garden's rim are not sources. Other cells get 0.
export function distanceField(ground: Uint8Array, g: number): Float32Array {
  const far = 1e6
  const d = new Float32Array(GRID * GRID)
  for (let i = 0; i < d.length; i++) d[i] = ground[i] === g || ground[i] === BARE ? far : 0
  const at = (x: number, z: number) =>
    x < 0 || z < 0 || x >= GRID || z >= GRID ? far : d[z * GRID + x]
  const r2 = Math.SQRT2
  for (let z = 0; z < GRID; z++)
    for (let x = 0; x < GRID; x++) {
      const i = z * GRID + x
      d[i] = Math.min(
        d[i],
        at(x - 1, z) + 1,
        at(x, z - 1) + 1,
        at(x - 1, z - 1) + r2,
        at(x + 1, z - 1) + r2,
      )
    }
  for (let z = GRID - 1; z >= 0; z--)
    for (let x = GRID - 1; x >= 0; x--) {
      const i = z * GRID + x
      d[i] = Math.min(
        d[i],
        at(x + 1, z) + 1,
        at(x, z + 1) + 1,
        at(x + 1, z + 1) + r2,
        at(x - 1, z + 1) + r2,
      )
    }
  for (let i = 0; i < d.length; i++) d[i] = ground[i] === g ? Math.min(4, d[i] - 0.5) : 0
  return d
}

// A field's bilinear value at a point in cells, 0 at the near-left corner.
export function sample(field: Float32Array, x: number, z: number) {
  const fx = Math.min(GRID - 1, Math.max(0, x - 0.5))
  const fz = Math.min(GRID - 1, Math.max(0, z - 0.5))
  const [ix, iz] = [Math.min(GRID - 2, Math.floor(fx)), Math.min(GRID - 2, Math.floor(fz))]
  const [tx, tz] = [fx - ix, fz - iz]
  const v = (a: number, b: number) => field[(iz + b) * GRID + ix + a]
  return (v(0, 0) * (1 - tx) + v(1, 0) * tx) * (1 - tz) + (v(0, 1) * (1 - tx) + v(1, 1) * tx) * tz
}

// Rows run from the far edge (z = HALF) down, the way the ground plane shows the texture.
function cellColours(ground: Uint8Array, colors: number[][]): GroundPixels {
  const data = new Uint8Array(GRID * GRID * 4)
  for (let iz = 0; iz < GRID; iz++) {
    for (let ix = 0; ix < GRID; ix++) {
      const code = ground[iz * GRID + ix]
      const c = colors[code]
      const grain = 0.96 + (((ix * 73856093) ^ (iz * 19349663)) % 9) / 100 // a little variety per cell
      const o = ((GRID - 1 - iz) * GRID + ix) * 4
      data[o] = Math.min(255, c[0] * grain)
      data[o + 1] = Math.min(255, c[1] * grain)
      data[o + 2] = Math.min(255, c[2] * grain)
      data[o + 3] = code === BARE ? 0 : 255
    }
  }
  return { size: GRID, data }
}

const hash = (x: number, y: number) => ((((x * 374761393) ^ (y * 668265263)) >>> 0) % 1000) / 1000

// Smooth value noise, for broad patches of lighter and darker ground.
function mottle(x: number, y: number) {
  const [ix, iy] = [Math.floor(x), Math.floor(y)]
  const [fx, fy] = [x - ix, y - iy]
  const [sx, sy] = [fx * fx * (3 - 2 * fx), fy * fy * (3 - 2 * fy)]
  const top = hash(ix, iy) * (1 - sx) + hash(ix + 1, iy) * sx
  const bottom = hash(ix, iy + 1) * (1 - sx) + hash(ix + 1, iy + 1) * sx
  return top * (1 - sy) + bottom * sy
}

// The ground texture. Below SMOOTH_FROM it is one pixel a cell, as before. From there each
// pixel takes the ground that weighs most among its nearest cells, which rounds every
// border into a curve, and darkens softly under items.
export function groundPixels(
  ground: Uint8Array,
  items: readonly Item[],
  detail: number,
): GroundPixels {
  if (detail < SMOOTH_FROM) return cellColours(ground, detail >= LAWN_FROM ? FLAT_LAWN : COLORS)
  const size = GRID * SCALE
  const data = new Uint8Array(size * size * 4)
  const mask = new Uint8Array(size * size * 4)
  const light = new Float32Array(size * size).fill(1)
  for (const i of items) {
    const kind = brush(i.brush).kind
    // Songbirds and butterflies move off their spot, so a shade there would mark nothing.
    const strength = isRig(i.brush) ? 0 : (SHADE[kind] ?? 0)
    const r = (FOOTPRINT[i.brush]?.radius ?? 0.5) * i.scale * (kind === 'tree' ? 0.75 : 0.9)
    const rp = (r / CELL) * SCALE
    const cx = ((i.x + HALF) / CELL) * SCALE
    const cy = size - ((i.z + HALF) / CELL) * SCALE
    for (let py = Math.max(0, Math.floor(cy - rp)); py < Math.min(size, Math.ceil(cy + rp)); py++) {
      for (
        let px = Math.max(0, Math.floor(cx - rp));
        px < Math.min(size, Math.ceil(cx + rp));
        px++
      ) {
        const d = Math.hypot(px + 0.5 - cx, py + 0.5 - cy) / rp
        if (d < 1) light[py * size + px] *= 1 - strength * (1 - d) ** 2
      }
    }
  }
  const weights = new Float32Array(RICH.length)
  const wet = distanceField(ground, WATER)
  for (let py = 0; py < size; py++) {
    const z = (size - py - 0.5) / SCALE // in cells, 0 at the near edge
    for (let px = 0; px < size; px++) {
      const x = (px + 0.5) / SCALE
      weights.fill(0)
      for (let iz = Math.floor(z - REACH); iz <= Math.floor(z + REACH); iz++) {
        const wz = REACH - Math.abs(z - (iz + 0.5))
        if (wz <= 0) continue
        const cz = Math.min(GRID - 1, Math.max(0, iz))
        for (let ix = Math.floor(x - REACH); ix <= Math.floor(x + REACH); ix++) {
          const wx = REACH - Math.abs(x - (ix + 0.5))
          if (wx <= 0) continue
          weights[ground[cz * GRID + Math.min(GRID - 1, Math.max(0, ix))]] += wx * wz
        }
      }
      let first = 0
      let second = 1
      if (weights[second] > weights[first]) [first, second] = [second, first]
      for (let g = 2; g < weights.length; g++) {
        if (weights[g] > weights[first]) [first, second] = [g, first]
        else if (weights[g] > weights[second]) second = g
      }
      const total = weights.reduce((a, b) => a + b, 0)
      // A narrow blend across the border keeps the curve from stair-stepping at 8 px a cell.
      const t = Math.min(1, (weights[first] - weights[second]) / total / 0.12) * 0.5 + 0.5
      // Against bare there is nothing to blend into: the edge is the cut-out.
      const look = (g: number) => (g === WATER ? waterTone(sample(wet, x, z)) : RICH_LAWN[g])
      const [a, b] = [look(second === BARE ? first : second), look(first)]
      const patch = 0.92 + mottle(px / 24, py / 24) * 0.1 + mottle(px / 6, py / 6) * 0.04
      // Grass gets a fine per-pixel grain and soft 10-pixel patches.
      const grain =
        first === GRASS
          ? 0.8 + hash(px * 5 + 3, py * 11 + 7) * 0.4 + (mottle(px / 10, py / 10) - 0.5) * 0.25
          : 1
      const k =
        Math.max(DARKEST, light[py * size + px]) * patch * grain * (0.95 + hash(px, py) * 0.08)
      const o = (py * size + px) * 4
      const own = second === BARE ? 1 : t
      if (first in MASK) mask[o + MASK[first]] += 255 * own
      if (second in MASK) mask[o + MASK[second]] += 255 * (1 - own)
      data[o] = Math.min(255, (a[0] + (b[0] - a[0]) * t) * k)
      data[o + 1] = Math.min(255, (a[1] + (b[1] - a[1]) * t) * k)
      data[o + 2] = Math.min(255, (a[2] + (b[2] - a[2]) * t) * k)
      data[o + 3] = first === BARE ? 0 : 255
    }
  }
  return { size, data, mask }
}
