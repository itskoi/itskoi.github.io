import { Color, SRGBColorSpace } from 'three'
import { BRUSHES } from '../brushes'
import { BARE, CELL, GRID, HALF, type Item } from '../garden'
import { distanceField, groundPixels } from './ground'

const [GRASS, PATH, WATER] = [1, 2, 3]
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
      expect(data).toEqual(groundPixels(g, [], d).data) // no shade either
    }
  })

  const GROUNDS = BRUSHES.flatMap((b) => (b.kind === 'ground' ? [b] : []))
  // From level 2 Grass lies under the lawn in deep olive, outside the band.
  const LEVELS = (g: number) => (g === GRASS ? [1] : [1, 3])
  it.each(GROUNDS.flatMap((b, g) => LEVELS(g).map((d) => [b.name, d, g, b.color] as const)))(
    'draws plain %s at level %i in the botanical band, hue kept',
    (_, d, g, hex) => {
      const { size, data } = groundPixels(new Uint8Array(GRID * GRID).fill(g), [], d)
      const sum = [0, 0, 0]
      let n = 0
      for (let y = size / 4; y < (size * 3) / 4; y++)
        for (let x = size / 4; x < (size * 3) / 4; x++, n++)
          for (let ch = 0; ch < 3; ch++) sum[ch] += data[(y * size + x) * 4 + ch]
      const mean = new Color().setRGB(
        sum[0] / n / 255,
        sum[1] / n / 255,
        sum[2] / n / 255,
        SRGBColorSpace,
      )
      const got = mean.getHSL({ h: 0, s: 0, l: 0 }, SRGBColorSpace)
      const want = new Color(hex).getHSL({ h: 0, s: 0, l: 0 }, SRGBColorSpace)
      expect(got.l).toBeGreaterThanOrEqual(0.2)
      expect(got.l).toBeLessThanOrEqual(0.92)
      expect(Math.min(Math.abs(got.h - want.h), 1 - Math.abs(got.h - want.h)) * 360).toBeLessThan(
        10,
      )
    },
  )

  it.each([2, 3])('lays deep olive under the lawn at level %i', (d) => {
    const { size, data } = groundPixels(grass(), [], d)
    const i = (size / 2) * size + size / 2
    const got = new Color()
      .setRGB(data[i * 4] / 255, data[i * 4 + 1] / 255, data[i * 4 + 2] / 255, SRGBColorSpace)
      .getHSL({ h: 0, s: 0, l: 0 }, SRGBColorSpace)
    const olive = new Color('#4f5e18').getHSL({ h: 0, s: 0, l: 0 }, SRGBColorSpace)
    expect(Math.abs(got.h - olive.h) * 360).toBeLessThan(5)
    expect(Math.abs(got.l - olive.l)).toBeLessThan(0.04)
  })

  // Spread of brightness over the middle of a patch of one ground.
  function spread(code: number, d: number) {
    const { size, data } = groundPixels(new Uint8Array(GRID * GRID).fill(code), [], d)
    const values: number[] = []
    for (let y = size / 4; y < (size * 3) / 4; y++)
      for (let x = size / 4; x < (size * 3) / 4; x++) values.push(brightness(data, y * size + x))
    const mean = values.reduce((a, b) => a + b, 0) / values.length
    return Math.sqrt(values.reduce((a, b) => a + (b - mean) ** 2, 0) / values.length)
  }

  it.each([3, 5])('draws open soil light and brown at level %i', (d) => {
    const { size, data } = groundPixels(new Uint8Array(GRID * GRID), [], d)
    const i = ((size / 2) * size + size / 2) * 4
    const c = new Color()
      .setRGB(data[i] / 255, data[i + 1] / 255, data[i + 2] / 255, SRGBColorSpace)
      .getHSL({ h: 0, s: 0, l: 0 }, SRGBColorSpace)
    expect(c.l).toBeGreaterThanOrEqual(0.55)
    expect(c.h * 360).toBeGreaterThanOrEqual(20)
    expect(c.h * 360).toBeLessThanOrEqual(45)
  })

  it('speckles gravel from level 3, more than a path', () => {
    const GRAVEL = 4
    expect(spread(GRAVEL, 3)).toBeGreaterThan(spread(PATH, 3) * 1.5)
    expect(groundPixels(new Uint8Array(GRID * GRID).fill(GRAVEL), [], 2).size).toBe(GRID)
  })

  it('gives grass ground a fine grain and soft light and dark patches from level 3', () => {
    const { size, data } = groundPixels(grass(), [], 3)
    const at = (x: number, y: number) => brightness(data, y * size + x)
    let step = 0
    let n = 0
    for (let y = size / 4; y < (size * 3) / 4; y++)
      for (let x = size / 4; x < (size * 3) / 4; x++, n++) step += Math.abs(at(x + 1, y) - at(x, y))
    expect(step / n).toBeGreaterThan(8)
    // Mean brightness of 16-pixel blocks: some well above the patch's average, some well below.
    const blocks: number[] = []
    for (let by = size / 4; by < (size * 3) / 4; by += 16)
      for (let bx = size / 4; bx < (size * 3) / 4; bx += 16) {
        let sum = 0
        for (let y = by; y < by + 16; y++) for (let x = bx; x < bx + 16; x++) sum += at(x, y)
        blocks.push(sum / 256)
      }
    const mean = blocks.reduce((a, b) => a + b, 0) / blocks.length
    expect(Math.max(...blocks)).toBeGreaterThan(mean * 1.04)
    expect(Math.min(...blocks)).toBeLessThan(mean * 0.96)
  })

  it('is drawn at 8 pixels a cell from level 3', () => {
    expect(groundPixels(grass(), [], 3).size).toBe(SIZE)
  })

  it('draws a diagonal path as a smooth band, not a staircase', () => {
    const g = grass()
    for (let i = 0; i < GRID; i++)
      for (let w = -1; w <= 1; w++) if (i + w >= 0 && i + w < GRID) g[i * GRID + i + w] = PATH
    const { data } = groundPixels(g, [], 3)
    // Both grounds are soft tones, so tell the path by colour: it is far less green than grass.
    const green = (i: number) => data[i * 4 + 1] - data[i * 4 + 2]
    const starts: number[] = []
    for (let py = 200; py < 312; py++) {
      let px = 0
      while (px < SIZE && green(py * SIZE + px) >= 50) px++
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

  it("leaves no shade under a songbird or a butterfly, but keeps the pets'", () => {
    const plain = groundPixels(grass(), [], 3).data
    for (const id of ['songbird', 'butterfly'])
      expect(groundPixels(grass(), [{ ...tree(0, 0), brush: id }], 3).data).toEqual(plain)
    for (const id of ['corgi', 'retriever', 'shorthair']) {
      const pet = groundPixels(grass(), [{ ...tree(0, 0), brush: id }], 3).data
      expect(brightness(pet, pixelAt(0, 0))).toBeLessThan(brightness(plain, pixelAt(0, 0)))
    }
  })

  const bare = () => new Uint8Array(GRID * GRID).fill(BARE)
  const alpha = (data: Uint8Array, i: number) => data[i * 4 + 3]

  it.each([1, 3])('bare is see-through at level %i', (d) => {
    const { size, data } = groundPixels(bare(), [], d)
    for (let i = 0; i < size * size; i++) expect(alpha(data, i)).toBe(0)
  })

  it.each([1, 3])('a painted patch is opaque at level %i, its bare neighbours are not', (d) => {
    const g = bare()
    for (let iz = 28; iz < 36; iz++) for (let ix = 28; ix < 36; ix++) g[iz * GRID + ix] = GRASS
    const { data } = groundPixels(g, [], d)
    const at = (x: number, z: number) =>
      d === 1
        ? Math.floor((x + HALF) / CELL) + (GRID - 1 - Math.floor((z + HALF) / CELL)) * GRID
        : pixelAt(x, z)
    expect(alpha(data, at(0, 0))).toBe(255)
    expect(alpha(data, at(4, 0))).toBe(0)
    expect(alpha(data, at(0, -4))).toBe(0)
  })

  it('steps along the square cells at level 1 against bare', () => {
    const g = bare()
    for (let i = 0; i < GRID; i++) g[i * GRID + i] = PATH
    const { data } = groundPixels(g, [], 1)
    for (let iz = 0; iz < GRID; iz++)
      for (let ix = 0; ix < GRID; ix++)
        expect(alpha(data, (GRID - 1 - iz) * GRID + ix)).toBe(ix === iz ? 255 : 0)
  })

  it('curves the edge of a diagonal path on bare cells from level 3', () => {
    const g = bare()
    for (let i = 0; i < GRID; i++)
      for (let w = -1; w <= 1; w++) if (i + w >= 0 && i + w < GRID) g[i * GRID + i + w] = PATH
    const { data } = groundPixels(g, [], 3)
    const starts: number[] = []
    for (let py = 200; py < 312; py++) {
      let px = 0
      while (px < SIZE && alpha(data, py * SIZE + px) === 0) px++
      starts.push(px)
    }
    for (const s of starts) expect(s).toBeLessThan(SIZE)
    const jumps = starts.slice(1).map((s, i) => Math.abs(s - starts[i]))
    expect(Math.max(...jumps)).toBeLessThanOrEqual(3)
  })

  it('gives painted ground no fringe where it meets bare', () => {
    const g = bare()
    for (let iz = 28; iz < 36; iz++) for (let ix = 28; ix < 36; ix++) g[iz * GRID + ix] = GRASS
    const { size, data } = groundPixels(g, [], 3)
    for (let i = 0; i < size * size; i++)
      if (alpha(data, i) === 255) expect(data[i * 4 + 1] - data[i * 4 + 2]).toBeGreaterThan(20)
  })
})

describe('pond', () => {
  // A side × side pond of Water centred on the garden, in grass or bare.
  const pond = (side: number, around = GRASS) => {
    const g = new Uint8Array(GRID * GRID).fill(around)
    const lo = GRID / 2 - side / 2
    for (let iz = lo; iz < lo + side; iz++)
      for (let ix = lo; ix < lo + side; ix++) g[iz * GRID + ix] = WATER
    return g
  }
  const hsl = (data: Uint8Array, i: number) =>
    new Color()
      .setRGB(data[i * 4] / 255, data[i * 4 + 1] / 255, data[i * 4 + 2] / 255, SRGBColorSpace)
      .getHSL({ h: 0, s: 0, l: 0 }, SRGBColorSpace)

  it('measures each water cell from the bank: 0.5 at the edge, 1.5 in the middle of a 4 × 4', () => {
    const d = distanceField(pond(4), WATER)
    const cell = (ix: number, iz: number) => d[iz * GRID + ix]
    expect(cell(30, 30)).toBeCloseTo(0.5)
    expect(cell(33, 31)).toBeCloseTo(0.5)
    expect(cell(31, 31)).toBeCloseTo(1.5)
    expect(cell(32, 32)).toBeCloseTo(1.5)
    expect(cell(10, 10)).toBe(0) // not water
  })

  it('takes no bank from bare cells', () => {
    const d = distanceField(pond(4, BARE), WATER)
    expect(d[30 * GRID + 30]).toBe(4)
  })

  it('passes from dark earth to an olive shallow to a darker teal middle at Detail 3', () => {
    const { data } = groundPixels(pond(8), [], 3)
    // a row from the west bank (x = -2 m) into the middle (x = 0)
    const bank = hsl(data, pixelAt(-1.95, 0.1))
    const shallow = hsl(data, pixelAt(-1.75, 0.1))
    const middle = hsl(data, pixelAt(-0.1, 0.1))
    expect(bank.h * 360).toBeGreaterThan(20)
    expect(bank.h * 360).toBeLessThan(55) // earth
    expect(bank.l).toBeLessThan(shallow.l) // dark and wet
    expect(shallow.h * 360).toBeGreaterThan(55)
    expect(shallow.h * 360).toBeLessThan(90) // olive
    expect(middle.h * 360).toBeGreaterThan(170)
    expect(middle.h * 360).toBeLessThan(200) // teal
    expect(middle.l).toBeLessThan(shallow.l)
  })

  it('ends water at the cut-out against bare, with no bank', () => {
    const { data } = groundPixels(pond(8, BARE), [], 3)
    const edge = hsl(data, pixelAt(-1.9, 0.1))
    expect(edge.h * 360).toBeGreaterThan(170)
  })

  it('keeps Water flat blue at Detail 2', () => {
    const { data } = groundPixels(pond(8), [], 2)
    const at = (ix: number, iz: number) => (GRID - 1 - iz) * GRID + ix
    const edge = hsl(data, at(28, 30))
    const middle = hsl(data, at(31, 31))
    // the same blue right up to the bank, give or take each cell's small grain
    for (const c of [edge, middle]) expect(c.h * 360).toBeGreaterThan(180)
    expect(Math.abs(edge.h - middle.h) * 360).toBeLessThan(3)
  })
})
