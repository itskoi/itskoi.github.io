import { BRUSHES, type Brush, GROUNDS } from '../brushes'
import { CELL, type Garden, GRID, HALF, type Item } from '../garden'
import { FOOTPRINT } from '../models/models'

export type Label = { id: string; name: string; x: number; y: number; z: number }

// Front to back: the camera looks from +z, so the first row has the largest z.
const ROWS = ['ground', 'plant', 'tree', 'decoration', 'animal'] as const
const GAP = 0.6 // metres between neighbouring footprints
const PATCH = 2 // metres a side of a ground sample
const snap = (v: number) => Math.round(v / CELL) * CELL

// A brush added without a footprint still gets a spot, so the gallery never needs editing.
const footprint = (b: Brush) =>
  b.kind === 'ground'
    ? { radius: PATCH / 2, height: 0 }
    : (FOOTPRINT[b.id] ?? { radius: 0.5, height: 1 })

// One of every model brush and a patch of every ground, in rows by kind on a soil floor. The
// floor is round and the collection is wider, so the biggest trees at the back stand on the paper.
export function galleryLayout(brushes: readonly Brush[] = BRUSHES): {
  garden: Garden
  labels: Label[]
} {
  // A kind too wide for the garden carries on in another row of its own.
  const rows: Brush[][] = []
  for (const kind of ROWS) {
    let row: Brush[] = []
    let width = 0
    for (const b of brushes.filter((b) => b.kind === kind)) {
      const w = footprint(b).radius * 2 + (row.length ? GAP : 0)
      if (row.length && width + w > 2 * HALF - 2 * GAP) {
        rows.push(row)
        ;[row, width] = [[], 0]
      }
      width += row.length ? w : footprint(b).radius * 2
      row.push(b)
    }
    if (row.length) rows.push(row)
  }
  const placed: { b: Brush; x: number; z: number }[] = []
  let z = 0
  for (const row of rows) {
    const xs = [0]
    for (let i = 1; i < row.length; i++)
      xs.push(xs[i - 1] + footprint(row[i - 1]).radius + footprint(row[i]).radius + GAP)
    const left = xs[0] - footprint(row[0]).radius
    const right = xs[xs.length - 1] + footprint(row[row.length - 1]).radius
    const centred = xs.map((x) => x - (left + right) / 2)
    // Each row sits just clear of everything in front, pair by pair, so small items nestle
    // beside big ones instead of every row making room for its widest item.
    const behind = (shift: number) => {
      let at = z - GAP
      for (const p of placed)
        for (const [i, b] of row.entries()) {
          const need = footprint(p.b).radius + footprint(b).radius + GAP
          const dx = Math.abs(centred[i] + shift - p.x)
          if (dx < need) at = Math.min(at, p.z - Math.sqrt(need * need - dx * dx))
        }
      return at
    }
    // A row slides sideways, inside the floor, to where it can sit furthest forward.
    const fits = (shift: number) =>
      row.every((b, i) => Math.abs(centred[i] + shift) + footprint(b).radius < HALF - GAP)
    let shift = 0
    if (placed.length) {
      for (let s = -HALF; s <= HALF; s += 0.1)
        if (fits(s) && behind(s) > behind(shift) + 1e-9) shift = s
      z = behind(shift)
    }
    for (const [i, b] of row.entries()) placed.push({ b, x: centred[i] + shift, z })
  }
  const front = Math.max(...placed.map((p) => p.z + footprint(p.b).radius))
  const back = Math.min(...placed.map((p) => p.z - footprint(p.b).radius))
  for (const p of placed) p.z -= (front + back) / 2
  // Then back until every ground patch lies whole on the round floor, with room for snapping
  // to cells; big trees at the back may stand on the paper past the rim.
  const edge = PATCH / 2 + CELL / 2
  const room = (p: { x: number; z: number }) =>
    Math.sqrt(HALF ** 2 - (Math.abs(p.x) + edge) ** 2) - edge - p.z
  const nudge = Math.min(0, ...placed.filter((p) => p.b.kind === 'ground').map(room))
  for (const p of placed) {
    p.z += nudge
    // Ground patches sit on whole cells.
    if (p.b.kind === 'ground') [p.x, p.z] = [snap(p.x), snap(p.z)]
  }

  const ground = new Uint8Array(GRID * GRID).fill(GROUNDS.indexOf('soil'))
  const items: Item[] = []
  for (const { b, x, z } of placed) {
    if (b.kind === 'ground') {
      const [ix, iz] = [(x - PATCH / 2 + HALF) / CELL, (z - PATCH / 2 + HALF) / CELL]
      for (let dz = 0; dz < PATCH / CELL; dz++)
        for (let dx = 0; dx < PATCH / CELL; dx++)
          ground[(iz + dz) * GRID + ix + dx] = GROUNDS.indexOf(b.ground)
    } else {
      const id = items.length + 1
      items.push({ id, brush: b.id, x, z, turn: 0, scale: 1, seed: id })
    }
  }
  const labels = placed.map(({ b, x, z }) => ({
    id: b.id,
    name: b.name,
    x,
    y: b.kind === 'ground' ? 0.2 : footprint(b).height + 0.3,
    z,
  }))
  return { garden: { ground, items, nextId: items.length + 1 }, labels }
}
