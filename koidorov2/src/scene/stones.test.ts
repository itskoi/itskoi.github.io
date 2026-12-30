import { CELL, cellAt, GRID, HALF } from '../garden'
import { FLAG_SHAPES, flagstone, loosePebbles, STONE_RADIUS, steppingStones } from './stones'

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

describe('flagstones', () => {
  it('gives each shape its own outline, never past the stone radius', () => {
    const outlines = Array.from({ length: FLAG_SHAPES }, (_, v) => {
      const pos = flagstone(v, STONE_RADIUS).getAttribute('position')
      const reach = Array.from({ length: pos.count }, (_, i) =>
        Math.hypot(pos.getX(i), pos.getZ(i)),
      )
      expect(Math.max(...reach)).toBeLessThanOrEqual(STONE_RADIUS + 1e-6)
      expect(Math.max(...reach)).toBeGreaterThan(STONE_RADIUS * 0.75)
      return reach.map((r) => r.toFixed(3)).join()
    })
    expect(new Set(outlines).size).toBe(FLAG_SHAPES)
  })
})

describe('loose pebbles', () => {
  const GRAVEL = 4
  const patch = (from: number, to: number) => {
    const ground = new Uint8Array(GRID * GRID).fill(GRASS)
    for (let z = from; z < to; z++) for (let x = from; x < to; x++) ground[z * GRID + x] = GRAVEL
    return ground
  }

  it('lie only on Gravel cells with Gravel on all four sides, from level 3', () => {
    const ground = patch(20, 30)
    const inner = patch(21, 29)
    const all = loosePebbles(ground, 3)
    expect(all.length).toBeGreaterThan(20)
    for (const p of all) expect(inner[cellAt(p.x, p.z)]).toBe(GRAVEL)
    expect(loosePebbles(ground, 2)).toHaveLength(0)
    expect(() => loosePebbles(new Uint8Array(GRID * GRID).fill(GRAVEL), 3)).not.toThrow()
  })

  it('stay put when Gravel is painted elsewhere', () => {
    const after = patch(20, 30)
    patch(40, 45).forEach((g, i) => {
      if (g === GRAVEL) after[i] = GRAVEL
    })
    const laid = loosePebbles(after, 3)
    for (const p of loosePebbles(patch(20, 30), 3)) expect(laid).toContainEqual(p)
  })
})
