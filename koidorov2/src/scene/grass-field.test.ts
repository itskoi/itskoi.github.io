import { Vector3 } from 'three'
import { CELL, cellAt, GRID, HALF } from '../garden'
import { CLUMPS, clumpCentres, grassBlades, SPRAYS_PER_CELL } from './grass-field'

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

type Blade = { x: number; z: number; turn: number; scale: number; pick: number; gain: number }
function blades(ground: Uint8Array, detail: number): Blade[] {
  const a = grassBlades(ground, detail)
  return Array.from({ length: a.length / 6 }, (_, i) => ({
    x: a[i * 6],
    z: a[i * 6 + 1],
    turn: a[i * 6 + 2],
    scale: a[i * 6 + 3],
    pick: a[i * 6 + 4],
    gain: a[i * 6 + 5],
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
      expect(all.length).toBe(3 * SPRAYS_PER_CELL[d - 1])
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

  // A spray turned by `turn` about the vertical leans toward (cos turn, -sin turn) on x and z.
  const facing = (b: Blade) => new Vector3(Math.cos(b.turn), 0, -Math.sin(b.turn))

  it("gathers each cell's sprays around clumps, every spray facing away from its centre", () => {
    const cell = 10 * GRID + 10
    for (const d of [2, 3, 4, 5]) {
      const sprays = blades(patchy(), d).filter(inCell(cell))
      const centres = clumpCentres(cell)
        .slice(0, CLUMPS[d - 1])
        .map(([x, z]) => new Vector3(x, 0, z))
      for (const b of sprays) {
        const p = new Vector3(b.x, 0, b.z)
        const centre = centres.reduce((n, c) => (c.distanceTo(p) < n.distanceTo(p) ? c : n))
        const out = p.clone().sub(centre)
        expect(out.length()).toBeLessThan(0.15)
        if (out.length() > 0.03) expect(facing(b).angleTo(out)).toBeLessThan(0.6)
      }
    }
  })

  it('varies brightness from one spray to the next', () => {
    const sprays = blades(patchy(), 3)
    for (let i = 1; i < sprays.length; i++) expect(sprays[i].gain).not.toBe(sprays[i - 1].gain)
    for (const b of sprays) {
      expect(b.gain).toBeGreaterThanOrEqual(0.81)
      expect(b.gain).toBeLessThanOrEqual(1.83)
      expect(Number.isInteger(b.pick)).toBe(true)
    }
  })
})
