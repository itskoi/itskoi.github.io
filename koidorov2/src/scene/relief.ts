import { mulberry32, type Rand } from '../random'

// Fine surfaces as repeating tiles. Free of three, so the worker that makes them stays small.
export const TILE = 2.56 // metres one tile covers before it repeats
export const SURFACES = ['soil', 'path', 'gravel', 'stone', 'wood'] as const

export type Surface = (typeof SURFACES)[number]

type Relief = { h: Float32Array; tone: Float32Array; warm: Float32Array }
const wrap = (v: number, n: number) => ((v % n) + n) % n
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

// Noise that repeats every `cells` lattice steps, so tiles meet without a seam.
function noise(n: number, cells: number, rand: Rand, rows = cells) {
  const lattice = Float32Array.from({ length: cells * rows }, () => rand())
  const out = new Float32Array(n * n)
  const at = (x: number, y: number) => lattice[(y % rows) * cells + (x % cells)]
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const [u, v] = [(x / n) * cells, (y / n) * rows]
      const [ix, iy] = [Math.floor(u), Math.floor(v)]
      const [sx, sy] = [smooth(0, 1, u - ix), smooth(0, 1, v - iy)]
      const top = at(ix, iy) * (1 - sx) + at(ix + 1, iy) * sx
      const low = at(ix, iy + 1) * (1 - sx) + at(ix + 1, iy + 1) * sx
      out[y * n + x] = top * (1 - sy) + low * sy
    }
  return out
}

type Lumps = {
  count: number
  radius: [number, number] // metres
  sink: number // how far, in radii, a lump may sit below the surface
  tone: [number, number]
  warm: number
  soft?: boolean // slopes gently into the ground, like a crumb, not a pebble
  rough: number // how far its outline strays from an ellipse
}

// Drops rounded lumps on the relief; where they overlap the higher one shows.
function scatter(r: Relief, n: number, l: Lumps, rand: Rand) {
  const px = n / TILE
  for (let k = 0; k < l.count; k++) {
    const size = (l.radius[0] + (l.radius[1] - l.radius[0]) * rand() ** 2) * px
    const [cx, cy, turn, squash] = [rand() * n, rand() * n, rand() * Math.PI, 0.6 + rand() * 0.4]
    const [c, s] = [Math.cos(turn), Math.sin(turn)]
    const base = -rand() * l.sink * size
    const tone = l.tone[0] + (l.tone[1] - l.tone[0]) * rand()
    const warm = (rand() * 2 - 1) * l.warm
    const [p1, p2] = [rand() * 6.28, rand() * 6.28]
    const reach = Math.ceil(size * (1 + l.rough))
    for (let y = Math.floor(cy) - reach; y <= cy + reach; y++)
      for (let x = Math.floor(cx) - reach; x <= cx + reach; x++) {
        const u = ((x - cx) * c + (y - cy) * s) / size
        const v = (-(x - cx) * s + (y - cy) * c) / (size * squash)
        const a = Math.atan2(v, u)
        const d =
          Math.hypot(u, v) / (1 + l.rough * 0.5 * (Math.sin(3 * a + p1) + Math.sin(5 * a + p2)))
        if (d >= 1) continue
        const h =
          (base + size * squash * (l.soft ? 0.6 * (1 - d * d) : 0.7 * Math.sqrt(1 - d ** 2.6))) / px
        const i = wrap(y, n) * n + wrap(x, n)
        if (h <= r.h[i]) continue
        r.h[i] = h
        r.tone[i] = l.soft
          ? 1 + (tone - 1) * (1 - smooth(0.5, 1, d))
          : tone * (1 - 0.35 * smooth(0.7, 1, d))
        r.warm[i] = warm
      }
  }
}

function relief(n: number, floor: (i: number) => [number, number]): Relief {
  const r = {
    h: new Float32Array(n * n),
    tone: new Float32Array(n * n),
    warm: new Float32Array(n * n),
  }
  for (let i = 0; i < n * n; i++) [r.h[i], r.tone[i]] = floor(i)
  return r
}

const MAKERS: Record<Surface, (n: number, rand: Rand) => Relief> = {
  // Crumbs and small clods over soft hollows, with a rare little stone.
  soil(n, rand) {
    const [broad, mid, fine] = [noise(n, 7, rand), noise(n, 40, rand), noise(n, 230, rand)]
    const r = relief(n, (i) => {
      const h = (broad[i] - 0.5) * 0.03 + (mid[i] - 0.5) * 0.016 + (fine[i] - 0.5) * 0.007
      return [h, 0.74 + broad[i] * 0.2 + mid[i] * 0.2 + fine[i] * 0.16]
    })
    const lump = (l: Lumps) => {
      const top = relief(n, () => [0, 0])
      scatter(top, n, l, rand)
      for (let i = 0; i < n * n; i++)
        if (top.tone[i] > 0) {
          r.h[i] += top.h[i]
          r.tone[i] = r.tone[i] * 0.35 + top.tone[i] * 0.65 + (fine[i] - 0.5) * 0.12
          r.warm[i] = top.warm[i]
        }
    }
    lump({
      count: 650,
      radius: [0.018, 0.06],
      sink: 0,
      tone: [0.95, 1.35],
      warm: 0.3,
      rough: 0.3,
      soft: true,
    })
    lump({
      count: 8000,
      radius: [0.006, 0.02],
      sink: 0,
      tone: [0.7, 1.5],
      warm: 0.3,
      rough: 0.25,
      soft: true,
    })
    lump({ count: 45, radius: [0.008, 0.02], sink: 0.2, tone: [1.3, 1.6], warm: -0.8, rough: 0.08 })
    return r
  },
  // Packed sand: a fine grit, slow swells, and a few tiny stones pressed in.
  path(n, rand) {
    const [broad, mid, fine] = [noise(n, 6, rand), noise(n, 60, rand), noise(n, 420, rand)]
    const r = relief(n, (i) => {
      const grit = rand()
      return [
        (broad[i] - 0.5) * 0.02 + (mid[i] - 0.5) * 0.004 + (fine[i] - 0.5) * 0.004 + grit * 0.0006,
        0.86 + broad[i] * 0.1 + mid[i] * 0.06 + fine[i] * 0.14 + (grit - 0.5) * 0.12,
      ]
    })
    const stones = relief(n, () => [0, 0])
    const add = (l: Lumps) => scatter(stones, n, l, rand)
    add({
      count: 9000,
      radius: [0.004, 0.009],
      sink: 0.4,
      tone: [0.55, 1.4],
      warm: 0.6,
      rough: 0.12,
    })
    add({ count: 520, radius: [0.009, 0.023], sink: 0.4, tone: [0.6, 1.35], warm: 0.8, rough: 0.1 })
    for (let i = 0; i < n * n; i++)
      if (stones.tone[i] > 0) {
        r.h[i] += stones.h[i] * 0.7
        r.tone[i] = stones.tone[i]
        r.warm[i] = stones.warm[i]
      }
    return r
  },
  // Rounded pebbles, warm and cool, packed until only dark gaps are left between them.
  gravel(n, rand) {
    const r = relief(n, () => [-0.02, 0.5])
    scatter(
      r,
      n,
      { count: 15000, radius: [0.01, 0.022], sink: 0.9, tone: [0.65, 1.15], warm: 0.8, rough: 0.1 },
      rand,
    )
    scatter(
      r,
      n,
      { count: 3000, radius: [0.02, 0.05], sink: 0.55, tone: [0.7, 1.45], warm: 1, rough: 0.09 },
      rand,
    )
    for (let i = 0; i < n * n; i++) r.tone[i] *= 0.66 + 0.34 * smooth(-0.012, 0.012, r.h[i])
    return r
  },
  // Weathered stone: cloudy patches, fine grain, shallow pits and pale lichen.
  stone(n, rand) {
    const [broad, mid, small, fine] = [9, 30, 95, 340].map((c) => noise(n, c, rand))
    const r = relief(n, (i) => {
      const pit = smooth(0.7, 0.86, small[i])
      const ledge = smooth(0.46, 0.54, mid[i] * 0.6 + broad[i] * 0.4)
      return [
        ledge * 0.004 + mid[i] * 0.006 + fine[i] * 0.0022 - pit * 0.003,
        0.76 + broad[i] * 0.3 + mid[i] * 0.16 + fine[i] * 0.16 - pit * 0.2,
      ]
    })
    for (let i = 0; i < n * n; i++) {
      const lichen = smooth(0.66, 0.8, mid[i] * 0.55 + small[i] * 0.45) * 0.8
      r.tone[i] += lichen * 0.22
      r.warm[i] = (broad[i] - 0.5) * 1.6 + lichen * 0.4
    }
    return r
  },
  // Weathered boards: long fibres along x that wander a little, with darker seams.
  wood(n, rand) {
    const [wave, bands, fibre, hair] = [
      noise(n, 5, rand, 12),
      noise(n, 4, rand, 90),
      noise(n, 9, rand, 260),
      noise(n, 30, rand, 500),
    ]
    const bent = (f: Float32Array, i: number) => {
      const y = Math.floor(i / n) + Math.round((wave[i] - 0.5) * n * 0.03)
      return f[wrap(y, n) * n + (i % n)]
    }
    const r = relief(n, (i) => {
      const [b, f, h] = [bent(bands, i), bent(fibre, i), bent(hair, i)]
      const seam = smooth(0.68, 0.85, f)
      return [
        f * -0.002 + h * 0.0012 - seam * 0.002,
        0.72 + b * 0.32 + f * 0.1 + h * 0.2 - seam * 0.3,
      ]
    })
    for (let i = 0; i < n * n; i++) r.warm[i] = (bent(bands, i) - 0.5) * 0.9
    return r
  },
}

// One tile's texels: slope along x and y, brightness around 1, and warm-to-cool, each round 128.
export function detailTile(name: Surface, n: number): Uint8Array {
  const { h, tone, warm } = MAKERS[name](n, mulberry32(name.length * 101))
  const mean = tone.reduce((a, b) => a + b, 0) / tone.length
  const out = new Uint8Array(n * n * 4)
  const slope = (a: number, b: number) => ((b - a) * n) / TILE / 2
  const byte = (v: number) => Math.min(255, Math.max(0, Math.round(128 + v * 127)))
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = y * n + x
      out[i * 4] = byte(slope(h[y * n + wrap(x - 1, n)], h[y * n + wrap(x + 1, n)]) / 2)
      out[i * 4 + 1] = byte(slope(h[wrap(y - 1, n) * n + x], h[wrap(y + 1, n) * n + x]) / 2)
      out[i * 4 + 2] = byte(tone[i] / mean - 1)
      out[i * 4 + 3] = byte(warm[i])
    }
  return out
}

// Every surface's tile, one after another, in the order of SURFACES.
export function allTiles(n: number): Uint8Array {
  const out = new Uint8Array(n * n * 4 * SURFACES.length)
  for (const [i, s] of SURFACES.entries()) out.set(detailTile(s, n), i * n * n * 4)
  return out
}
