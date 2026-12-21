import { CELL, GRID, HALF, type Item } from '../garden'
import { groundPixels } from './ground'

const [GRASS, PATH] = [1, 2]
const grass = () => new Uint8Array(GRID * GRID).fill(GRASS)
const tree = (x: number, z: number): Item => ({
  id: 1,
  brush: 'phuong',
  x,
  z,
  turn: 0,
  scale: 1,
  seed: 1,
})
const SIZE = 512
const SCALE = SIZE / GRID

// Pixel under a world point; rows run from the far edge (z = HALF) down.
const pixelAt = (x: number, z: number) => {
  const px = Math.floor(((x + HALF) / CELL) * SCALE)
  const py = Math.floor(SIZE - ((z + HALF) / CELL) * SCALE)
  return py * SIZE + px
}
const brightness = (data: Uint8Array, i: number) => data[i * 4] + data[i * 4 + 1] + data[i * 4 + 2]

describe('ground texture', () => {
  it('stays one pixel a cell below level 3', () => {
    const g = grass()
    g[5] = PATH
    for (const d of [1, 2]) {
      const { size, data } = groundPixels(g, [tree(0, 0)], d)
      expect(size).toBe(GRID)
      expect(data).toEqual(groundPixels(g, [], 1).data) // no shade either
    }
  })

  it('is drawn at 8 pixels a cell from level 3', () => {
    expect(groundPixels(grass(), [], 3).size).toBe(SIZE)
  })

  it('draws a diagonal path as a smooth band, not a staircase', () => {
    const g = grass()
    for (let i = 0; i < GRID; i++)
      for (let w = -1; w <= 1; w++) if (i + w >= 0 && i + w < GRID) g[i * GRID + i + w] = PATH
    const { data } = groundPixels(g, [], 3)
    // The path is the light ground: find where it starts on each row through the middle.
    const starts: number[] = []
    for (let py = 200; py < 312; py++) {
      let px = 0
      while (px < SIZE && brightness(data, py * SIZE + px) < 230) px++
      starts.push(px)
    }
    for (const s of starts) expect(s).toBeLessThan(SIZE)
    const jumps = starts.slice(1).map((s, i) => Math.abs(s - starts[i]))
    expect(Math.max(...jumps)).toBeLessThanOrEqual(3) // square cells would jump 8 at every step
  })

  it('darkens the ground under an item, and the shade moves with it', () => {
    const plain = groundPixels(grass(), [], 3).data
    const here = groundPixels(grass(), [tree(-5, -5)], 3).data
    const moved = groundPixels(grass(), [tree(5, 5)], 3).data
    const spot = pixelAt(-5, -5)
    expect(brightness(here, spot)).toBeLessThan(brightness(plain, spot) * 0.8)
    expect(brightness(moved, spot)).toBe(brightness(plain, spot))
    expect(brightness(moved, pixelAt(5, 5))).toBeLessThan(brightness(plain, pixelAt(5, 5)) * 0.8)
  })
})
