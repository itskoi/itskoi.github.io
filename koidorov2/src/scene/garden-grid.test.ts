import { CELL, GRID, HALF } from '../garden'
import { gardenGrid } from './garden-grid'

// Points of a flat xyz array as [x, z] pairs.
const points = (a: Float32Array) =>
  Array.from({ length: a.length / 3 }, (_, i) => [a[i * 3], a[i * 3 + 2]] as const)

describe('garden grid', () => {
  const { lines, rim } = gardenGrid()

  it('is clipped to the circle', () => {
    for (const [x, z] of points(lines)) expect(Math.hypot(x, z)).toBeLessThanOrEqual(HALF + 1e-4)
  })

  it('draws a line on every inner cell border, 0.5 m apart, each way', () => {
    const ends = points(lines)
    const segments = Array.from({ length: ends.length / 2 }, (_, i) => [
      ends[i * 2],
      ends[i * 2 + 1],
    ])
    const alongZ = segments.filter(([a, b]) => a[0] === b[0]).map(([a]) => a[0])
    const alongX = segments.filter(([a, b]) => a[1] === b[1]).map(([a]) => a[1])
    const borders = Array.from({ length: GRID - 1 }, (_, k) => -HALF + (k + 1) * CELL)
    expect(alongZ.map((v) => +v.toFixed(3))).toEqual(borders)
    expect(alongX.map((v) => +v.toFixed(3))).toEqual(borders)
    expect(segments).toHaveLength(2 * (GRID - 1))
  })

  it('reaches the rim at each line end', () => {
    for (const [x, z] of points(lines)) expect(Math.hypot(x, z)).toBeCloseTo(HALF, 3)
  })

  it('has a rim: a loop of points at radius HALF', () => {
    const ring = points(rim)
    expect(ring.length).toBeGreaterThanOrEqual(96)
    for (const [x, z] of ring) expect(Math.hypot(x, z)).toBeCloseTo(HALF, 4)
  })
})
