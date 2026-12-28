import { BARE, GRID } from '../garden'
import { pondLife } from './pond'

const [GRASS, WATER] = [1, 3]

// A side × side pond of Water near the middle, in grass.
function pond(side: number, at = 24) {
  const g = new Uint8Array(GRID * GRID).fill(GRASS)
  for (let iz = at; iz < at + side; iz++)
    for (let ix = at; ix < at + side; ix++) g[iz * GRID + ix] = WATER
  return g
}
const isOpen = (g: Uint8Array, cell: number) => {
  const [ix, iz] = [cell % GRID, Math.floor(cell / GRID)]
  return [-1, 0, 1].every((dz) => [-1, 0, 1].every((dx) => g[(iz + dz) * GRID + ix + dx] === WATER))
}
const isEdge = (g: Uint8Array, cell: number) => {
  const [ix, iz] = [cell % GRID, Math.floor(cell / GRID)]
  return [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ].some(([dx, dz]) => ![WATER, BARE].includes(g[(iz + dz) * GRID + ix + dx]))
}

describe('pond life', () => {
  it('floats pads only on open water, some holding a water lily', () => {
    const g = pond(5)
    const life = pondLife(g, 4)
    expect(life.pads.length).toBeGreaterThan(0)
    for (const p of life.pads) expect(isOpen(g, p.cell)).toBe(true)
    // a larger pond, so some pads carry a flower
    const big = pondLife(pond(12), 4)
    expect(big.lilies.length).toBeGreaterThan(0)
    expect(big.lilies.length).toBeLessThan(big.pads.length)
    for (const l of big.lilies) expect(big.pads.some((p) => p.cell === l.cell)).toBe(true)
  })

  it('lines only the edge with pebbles and clumps, leaving some of it open', () => {
    const g = pond(12)
    const life = pondLife(g, 3)
    expect(life.pebbles.length).toBeGreaterThan(0)
    expect(life.clumps.length).toBeGreaterThan(0)
    for (const p of [...life.pebbles, ...life.clumps]) expect(isEdge(g, p.cell)).toBe(true)
    const edge = Array.from({ length: GRID * GRID }, (_, c) => c).filter(
      (c) => g[c] === WATER && isEdge(g, c),
    )
    const planted = new Set(life.clumps.map((c) => c.cell))
    expect(planted.size).toBeLessThan(edge.length)
    expect(new Set(life.clumps.map((c) => c.kind)).size).toBeGreaterThan(1)
  })

  it('puts nothing on water against bare cells alone', () => {
    const g = new Uint8Array(GRID * GRID).fill(BARE)
    for (let iz = 24; iz < 30; iz++) for (let ix = 24; ix < 30; ix++) g[iz * GRID + ix] = WATER
    const life = pondLife(g, 3)
    expect(life.pebbles).toEqual([])
    expect(life.clumps).toEqual([])
  })

  it('keeps every pad where it was when Water is painted elsewhere', () => {
    const g = pond(8)
    const before = pondLife(g, 3)
    for (let iz = 50; iz < 56; iz++) for (let ix = 50; ix < 56; ix++) g[iz * GRID + ix] = WATER
    const after = pondLife(g, 3)
    for (const key of ['pads', 'lilies', 'pebbles', 'clumps'] as const)
      expect(after[key].filter((p) => p.cell < 40 * GRID)).toEqual(before[key])
  })

  it.each([1, 2])('grows nothing at level %i', (d) => {
    expect(pondLife(pond(12), d)).toEqual({ pads: [], lilies: [], pebbles: [], clumps: [] })
  })
})
