import { type Brush, brush, GROUNDS } from './brushes'
import { FOOTPRINT } from './models/models'
import type { Rand } from './random'

export const GRID = 64 // cells per side
export const CELL = 0.5 // metres
export const HALF = (GRID * CELL) / 2 // the garden is a circle of this radius round the origin
export const BARE = GROUNDS.indexOf('bare') // a new garden, and erased ground, is bare
export const MAX_ITEMS = 12_000 // a third of where an M4 drops below 60 fps; see design.md

export type Item = {
  id: number
  brush: string
  x: number
  z: number
  turn: number
  scale: number
  seed: number
}
export type Garden = { ground: Uint8Array; items: Item[]; nextId: number }
export type Point = { x: number; z: number }
export type StrokeOptions = { size: number; spacing: number } // metres: brush radius, gap

export const blankGarden = (): Garden => ({
  ground: new Uint8Array(GRID * GRID).fill(BARE),
  items: [],
  nextId: 1,
})

export const inGarden = ({ x, z }: Point) => Math.hypot(x, z) < HALF
const cellIndex = (v: number) => Math.floor((v + HALF) / CELL)
export const cellAt = (x: number, z: number) => cellIndex(z) * GRID + cellIndex(x)
const SELECTABLE = new Set(['tree', 'decoration', 'animal'])

// Pointer moves can be far apart, so fill the gaps before painting.
function densify(points: readonly Point[], step: number): Point[] {
  const out: Point[] = []
  points.forEach((p, i) => {
    const q = points[i - 1]
    if (q) {
      const n = Math.ceil(Math.hypot(p.x - q.x, p.z - q.z) / step)
      for (let k = 1; k < n; k++)
        out.push({ x: q.x + ((p.x - q.x) * k) / n, z: q.z + ((p.z - q.z) * k) / n })
    }
    out.push(p)
  })
  return out
}

function setCells(ground: Uint8Array, points: readonly Point[], size: number, code: number) {
  const next = ground.slice()
  for (const p of densify(points, CELL / 2)) {
    for (let iz = cellIndex(p.z - size); iz <= cellIndex(p.z + size); iz++) {
      for (let ix = cellIndex(p.x - size); ix <= cellIndex(p.x + size); ix++) {
        if (ix < 0 || iz < 0 || ix >= GRID || iz >= GRID) continue
        const cx = -HALF + (ix + 0.5) * CELL
        const cz = -HALF + (iz + 0.5) * CELL
        if (inGarden({ x: cx, z: cz }) && Math.hypot(cx - p.x, cz - p.z) <= size)
          next[iz * GRID + ix] = code
      }
    }
  }
  return next
}

const pathLength = (points: readonly Point[]) =>
  points.reduce((sum, p, i) => {
    const q = points[i - 1]
    return q ? sum + Math.hypot(p.x - q.x, p.z - q.z) : sum
  }, 0)

// How many plants a stroke wants: one per spacing² of the band the brush sweeps.
const plantCount = (points: readonly Point[], { size, spacing }: StrokeOptions) =>
  Math.max(1, Math.round((pathLength(points) * 2 * size + Math.PI * size * size) / spacing ** 2))

// A random point within the brush size of the stroke.
function dropper(points: readonly Point[], size: number, rand: Rand): () => Point {
  const dense = densify(points, size / 2)
  return () => {
    const c = dense[Math.floor(rand() * dense.length)]
    const a = rand() * 2 * Math.PI
    const r = size * Math.sqrt(rand())
    return { x: c.x + Math.cos(a) * r, z: c.z + Math.sin(a) * r }
  }
}

function drift(points: readonly Point[], opts: StrokeOptions, rand: Rand): Point[] {
  const drop = dropper(points, opts.size, rand)
  return Array.from({ length: plantCount(points, opts) }, drop)
}

function row(points: readonly Point[], spacing: number): Point[] {
  const out: Point[] = []
  for (const p of densify(points, spacing / 4)) {
    if (out.every((q) => Math.hypot(p.x - q.x, p.z - q.z) >= spacing)) out.push(p)
  }
  return out
}

type Spot = Point & { brush: string }
type Mix = Extract<Brush, { kind: 'mix' }>
const pickOf = (ids: readonly string[], rand: Rand) => ids[Math.floor(rand() * ids.length)]
const apart = (p: Point, q: Point) => Math.hypot(p.x - q.x, p.z - q.z)

// A mix's bed: 60% low plants spread evenly, 30% mid plants in drifts of 3 to 5 of one kind,
// 10% tall plants at least two spacings and two of their footprint radii apart. Then tall, mid and low plants in turn keep their
// room: none stands closer to a kept plant than 0.6 times the wider one's footprint radius.
function mixSpots(m: Mix, points: readonly Point[], opts: StrokeOptions, rand: Rand): Spot[] {
  const n = plantCount(points, opts)
  const drop = dropper(points, opts.size, rand)
  const low = Array.from({ length: Math.round(n * 0.6) }, () => ({
    ...drop(),
    brush: pickOf(m.low, rand),
  }))
  const mid: Spot[] = []
  for (let left = Math.round(n * 0.3); left > 0; ) {
    const c = drop()
    const kind = pickOf(m.mid, rand)
    const k = Math.min(left, 3 + Math.floor(rand() * 3))
    for (let j = 0; j < k; j++) {
      const a = rand() * 2 * Math.PI
      const r = opts.spacing * Math.sqrt(rand())
      mid.push({ x: c.x + Math.cos(a) * r, z: c.z + Math.sin(a) * r, brush: kind })
    }
    left -= k
  }
  const tall: Spot[] = []
  const want = Math.round(n * 0.1)
  for (let t = 0; t < want * 10 && tall.length < want; t++) {
    const p = { ...drop(), brush: pickOf(m.tall, rand) }
    // Wide crowns (a banana's) keep apart too, so tall plants stay lone accents.
    const gap = Math.max(2 * opts.spacing, 2 * FOOTPRINT[p.brush].radius)
    if (tall.every((q) => apart(p, q) >= gap)) tall.push(p)
  }
  const kept: Spot[] = []
  for (const p of [...tall, ...mid, ...low]) {
    const r = FOOTPRINT[p.brush].radius
    if (kept.every((k) => apart(p, k) >= 0.6 * Math.max(r, FOOTPRINT[k.brush].radius))) kept.push(p)
  }
  return kept
}

function spots(id: string, points: readonly Point[], opts: StrokeOptions, rand: Rand): Spot[] {
  const b = brush(id)
  if (b.kind === 'mix') return mixSpots(b, points, opts, rand)
  const at =
    b.kind === 'plant'
      ? drift(points, opts, rand)
      : b.kind === 'animal'
        ? points.slice(0, 1)
        : row(points, opts.spacing)
  return at.map((p) => ({ ...p, brush: id }))
}

export function paint(
  garden: Garden,
  id: string,
  points: readonly Point[],
  opts: StrokeOptions,
  rand: Rand,
): { garden: Garden; full: boolean } {
  const b = brush(id)
  const on = points.filter(inGarden)
  if (b.kind === 'ground') {
    const ground = setCells(garden.ground, on, opts.size, GROUNDS.indexOf(b.ground))
    return { garden: { ...garden, ground }, full: false }
  }
  if (b.id === 'eraser') {
    const dense = densify(on, opts.size / 2)
    const hit = (i: Item) => dense.some((p) => Math.hypot(i.x - p.x, i.z - p.z) <= opts.size)
    const ground = setCells(garden.ground, on, opts.size, BARE)
    return {
      garden: { ...garden, ground, items: garden.items.filter((i) => !hit(i)) },
      full: false,
    }
  }
  if (b.kind === 'tool' || on.length === 0) return { garden, full: false }

  const wanted = spots(id, on, opts, rand).filter(inGarden)
  const room = MAX_ITEMS - garden.items.length
  const fits = wanted.slice(0, Math.max(0, room))
  let nextId = garden.nextId
  const added = fits.map((p) => {
    const plant = brush(p.brush).kind === 'plant'
    return {
      id: nextId++,
      brush: p.brush,
      x: p.x,
      z: p.z,
      turn: plant ? rand() * 2 * Math.PI : 0,
      scale: plant ? 0.75 + rand() * 0.5 : 1,
      seed: Math.floor(rand() * 2 ** 31),
    }
  })
  return {
    garden: { ...garden, items: [...garden.items, ...added], nextId },
    full: fits.length < wanted.length,
  }
}

export function pick(garden: Garden, p: Point, radius: number): number | null {
  let best: Item | null = null
  let bestD = radius
  for (const i of garden.items) {
    if (!SELECTABLE.has(brush(i.brush).kind)) continue
    const d = Math.hypot(i.x - p.x, i.z - p.z)
    if (d <= bestD) [best, bestD] = [i, d]
  }
  return best?.id ?? null
}

const update = (garden: Garden, id: number, change: (i: Item) => Item): Garden => ({
  ...garden,
  items: garden.items.map((i) => (i.id === id ? change(i) : i)),
})

export const move = (garden: Garden, id: number, x: number, z: number) => {
  const k = Math.min(1, (HALF - 0.01) / (Math.hypot(x, z) || 1))
  return update(garden, id, (i) => ({ ...i, x: x * k, z: z * k }))
}

export const turn = (garden: Garden, id: number, by: number) =>
  update(garden, id, (i) => ({ ...i, turn: (i.turn + by) % (2 * Math.PI) }))

export const remove = (garden: Garden, id: number): Garden => ({
  ...garden,
  items: garden.items.filter((i) => i.id !== id),
})
