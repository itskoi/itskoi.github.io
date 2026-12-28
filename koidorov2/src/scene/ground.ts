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
const GRAVEL = 4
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

export type GroundPixels = { size: number; data: Uint8Array }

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
      const [a, b] = [RICH_LAWN[second === BARE ? first : second], RICH_LAWN[first]]
      const patch = 0.92 + mottle(px / 24, py / 24) * 0.1 + mottle(px / 6, py / 6) * 0.04
      // Gravel and grass get a fine per-pixel grain; grass adds soft 10-pixel patches too.
      const grain =
        first === GRAVEL
          ? 0.8 + hash(px * 3 + 11, py * 7 + 5) * 0.35
          : first === GRASS
            ? 0.8 + hash(px * 5 + 3, py * 11 + 7) * 0.4 + (mottle(px / 10, py / 10) - 0.5) * 0.25
            : 1
      const k =
        Math.max(DARKEST, light[py * size + px]) * patch * grain * (0.95 + hash(px, py) * 0.08)
      const o = (py * size + px) * 4
      data[o] = Math.min(255, (a[0] + (b[0] - a[0]) * t) * k)
      data[o + 1] = Math.min(255, (a[1] + (b[1] - a[1]) * t) * k)
      data[o + 2] = Math.min(255, (a[2] + (b[2] - a[2]) * t) * k)
      data[o + 3] = first === BARE ? 0 : 255
    }
  }
  return { size, data }
}
