import { brush, GROUNDS } from './brushes'
import type { Rand } from './random'

export const GRID = 64 // cells per side
export const CELL = 0.5 // metres
export const HALF = (GRID * CELL) / 2 // the garden spans -HALF..HALF on x and z
const GRASS = GROUNDS.indexOf('grass') // a new garden, and erased ground, is grass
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
  ground: new Uint8Array(GRID * GRID).fill(GRASS),
  items: [],
  nextId: 1,
})

const inside = ({ x, z }: Point) => x >= -HALF && x < HALF && z >= -HALF && z < HALF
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
        if (Math.hypot(cx - p.x, cz - p.z) <= size) next[iz * GRID + ix] = code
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

function drift(points: readonly Point[], { size, spacing }: StrokeOptions, rand: Rand): Point[] {
  const dense = densify(points, size / 2)
  const area = pathLength(points) * 2 * size + Math.PI * size * size
  const n = Math.max(1, Math.round(area / (spacing * spacing)))
  return Array.from({ length: n }, () => {
    const c = dense[Math.floor(rand() * dense.length)]
    const a = rand() * 2 * Math.PI
    const r = size * Math.sqrt(rand())
    return { x: c.x + Math.cos(a) * r, z: c.z + Math.sin(a) * r }
  })
}

function row(points: readonly Point[], spacing: number): Point[] {
  const out: Point[] = []
  for (const p of densify(points, spacing / 4)) {
    if (out.every((q) => Math.hypot(p.x - q.x, p.z - q.z) >= spacing)) out.push(p)
  }
  return out
}

function spots(id: string, points: readonly Point[], opts: StrokeOptions, rand: Rand): Point[] {
  const { kind } = brush(id)
  if (kind === 'plant') return drift(points, opts, rand)
  if (kind === 'animal') return points.slice(0, 1)
  return row(points, opts.spacing)
}

export function paint(
  garden: Garden,
  id: string,
  points: readonly Point[],
  opts: StrokeOptions,
  rand: Rand,
): { garden: Garden; full: boolean } {
  const b = brush(id)
  const on = points.filter(inside)
  if (b.kind === 'ground') {
    const ground = setCells(garden.ground, on, opts.size, GROUNDS.indexOf(b.ground))
    return { garden: { ...garden, ground }, full: false }
  }
  if (b.id === 'eraser') {
    const dense = densify(on, opts.size / 2)
    const hit = (i: Item) => dense.some((p) => Math.hypot(i.x - p.x, i.z - p.z) <= opts.size)
    const ground = setCells(garden.ground, on, opts.size, GRASS)
    return {
      garden: { ...garden, ground, items: garden.items.filter((i) => !hit(i)) },
      full: false,
    }
  }
  if (b.kind === 'tool' || on.length === 0) return { garden, full: false }

  const wanted = spots(id, on, opts, rand).filter(inside)
  const room = MAX_ITEMS - garden.items.length
  const fits = wanted.slice(0, Math.max(0, room))
  let nextId = garden.nextId
  const added = fits.map((p) => ({
    id: nextId++,
    brush: id,
    x: p.x,
    z: p.z,
    turn: b.kind === 'plant' ? rand() * 2 * Math.PI : 0,
    scale: b.kind === 'plant' ? 0.75 + rand() * 0.5 : 1,
    seed: Math.floor(rand() * 2 ** 31),
  }))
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

export const move = (garden: Garden, id: number, x: number, z: number) =>
  update(garden, id, (i) => ({
    ...i,
    x: Math.min(HALF - 0.01, Math.max(-HALF, x)),
    z: Math.min(HALF - 0.01, Math.max(-HALF, z)),
  }))

export const turn = (garden: Garden, id: number, by: number) =>
  update(garden, id, (i) => ({ ...i, turn: (i.turn + by) % (2 * Math.PI) }))

export const remove = (garden: Garden, id: number): Garden => ({
  ...garden,
  items: garden.items.filter((i) => i.id !== id),
})
