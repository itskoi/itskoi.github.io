import { CELL, cellAt, GRID, HALF } from '../garden'
import { BLADES_PER_CELL, grassBlades } from './grass-field'

const [SOIL, GRASS, PATH, WATER] = [0, 1, 2, 3]

function patchy() {
  const ground = new Uint8Array(GRID * GRID).fill(SOIL)
  ground[0] = GRASS
  ground[1] = PATH
  ground[2] = WATER
  ground[GRID + 5] = GRASS
  ground[10 * GRID + 10] = GRASS
  return ground
}

type Blade = { x: number; z: number; turn: number; scale: number }
function blades(ground: Uint8Array, detail: number): Blade[] {
  const a = grassBlades(ground, detail)
  return Array.from({ length: a.length / 4 }, (_, i) => ({
    x: a[i * 4],
    z: a[i * 4 + 1],
    turn: a[i * 4 + 2],
    scale: a[i * 4 + 3],
  }))
}
const inCell = (cell: number) => (b: Blade) => cellAt(b.x, b.z) === cell

describe('grass field', () => {
  it('grows nothing at level 1', () => {
    expect(grassBlades(new Uint8Array(GRID * GRID).fill(GRASS), 1)).toHaveLength(0)
  })

  it('grows blades only inside Grass cells', () => {
    const ground = patchy()
    for (const d of [2, 3, 4, 5]) {
      const all = blades(ground, d)
      expect(all.length).toBe(3 * BLADES_PER_CELL[d - 1])
      for (const b of all) {
        expect(Math.abs(b.x)).toBeLessThan(HALF)
        expect(Math.abs(b.z)).toBeLessThan(HALF)
        expect(ground[cellAt(b.x, b.z)]).toBe(GRASS)
      }
    }
  })

  it('grows more blades at each level', () => {
    const counts = [2, 3, 4, 5].map((d) => blades(patchy(), d).length)
    expect(counts).toEqual([...counts].sort((a, b) => a - b))
    expect(new Set(counts).size).toBe(4)
  })

  it('leaves a cell alone when another cell turns to grass', () => {
    const before = patchy()
    const after = patchy()
    after[GRID * 20 + 20] = GRASS
    const cell = GRID + 5
    expect(blades(after, 4).filter(inCell(cell))).toEqual(blades(before, 4).filter(inCell(cell)))
  })

  it('keeps the blades of lower levels when detail rises', () => {
    const cell = 10 * GRID + 10
    for (const d of [2, 3, 4]) {
      const low = blades(patchy(), d).filter(inCell(cell))
      const high = blades(patchy(), d + 1).filter(inCell(cell))
      expect(high.slice(0, low.length)).toEqual(low)
    }
  })

  it('keeps blades inside their cell', () => {
    const cell = 10 * GRID + 10
    const [cx, cz] = [-HALF + (10 + 0.5) * CELL, -HALF + (10 + 0.5) * CELL]
    for (const b of blades(patchy(), 5).filter(inCell(cell))) {
      expect(Math.abs(b.x - cx)).toBeLessThan(CELL / 2)
      expect(Math.abs(b.z - cz)).toBeLessThan(CELL / 2)
    }
  })
})
