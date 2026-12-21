import { CELL, cellAt, GRID, HALF } from '../garden'
import { STONE_RADIUS, steppingStones } from './stones'

const [GRASS, STONES] = [1, 5]

function path() {
  const ground = new Uint8Array(GRID * GRID).fill(GRASS)
  for (const c of [100, 101, 102, 900]) ground[c] = STONES
  return ground
}
const stones = (ground: Uint8Array, d: number) => {
  const a = steppingStones(ground, d)
  return Array.from({ length: a.length / 4 }, (_, i) => Array.from(a.slice(i * 4, i * 4 + 4)))
}

describe('stepping stones', () => {
  it('lays none at level 1', () => {
    expect(steppingStones(path(), 1)).toHaveLength(0)
  })

  it('lays one stone in each Stepping stones cell from level 2, and none elsewhere', () => {
    for (const d of [2, 3, 4, 5]) {
      const all = stones(path(), d)
      expect(all.map(([x, z]) => cellAt(x, z)).sort((a, b) => a - b)).toEqual([100, 101, 102, 900])
    }
  })

  it('keeps every stone inside its cell with ground showing round it', () => {
    for (const [x, z, , scale] of stones(path(), 3)) {
      const cell = cellAt(x, z)
      const cx = -HALF + (cell % GRID) * CELL + CELL / 2
      const cz = -HALF + Math.floor(cell / GRID) * CELL + CELL / 2
      const reach = STONE_RADIUS * scale
      expect(Math.abs(x - cx) + reach).toBeLessThan(CELL / 2 - 0.01)
      expect(Math.abs(z - cz) + reach).toBeLessThan(CELL / 2 - 0.01)
    }
  })

  it('leaves laid stones alone when the next cells are painted', () => {
    const before = stones(path(), 4)
    const more = path()
    more[103] = STONES
    more[104] = STONES
    const after = stones(more, 4)
    for (const s of before) expect(after).toContainEqual(s)
  })
})
