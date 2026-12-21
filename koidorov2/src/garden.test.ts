import {
  blankGarden,
  cellAt,
  type Garden,
  GRID,
  MAX_ITEMS,
  move,
  paint,
  pick,
  remove,
  turn,
} from './garden'
import { mulberry32 } from './random'

const line = (x0: number, x1: number, z = 0) => {
  const pts = []
  for (let x = x0; x <= x1; x += 0.25) pts.push({ x, z })
  return pts
}
const opts = { size: 0.5, spacing: 0.4 }
const rand = () => mulberry32(7)
const groundAt = (g: Garden, x: number, z: number) => g.ground[cellAt(x, z)]
const count = (g: Garden, brush: string) => g.items.filter((i) => i.brush === brush).length

describe('blank start', () => {
  it('is all grass with nothing on it', () => {
    const g = blankGarden()
    expect(g.ground).toHaveLength(GRID * GRID)
    expect(g.ground.every((c) => c === 1)).toBe(true)
    expect(g.items).toEqual([])
  })
})

describe('ground brushes', () => {
  it('sets the cells under the stroke and no others', () => {
    const soil = paint(blankGarden(), 'soil', line(-5, 5), opts, rand()).garden
    const path = paint(soil, 'path', line(-2, 2), opts, rand()).garden
    expect(groundAt(path, 0, 0)).toBe(2)
    expect(groundAt(path, 4, 0)).toBe(0)
    expect(groundAt(path, 0, 3)).toBe(1)
    const changed = path.ground.filter((c, i) => c !== soil.ground[i]).length
    expect(changed).toBeGreaterThan(0)
    expect(path.ground.every((c, i) => c === soil.ground[i] || c === 2)).toBe(true)
  })

  it('covers a wider band with a larger size', () => {
    const covered = (size: number) =>
      paint(blankGarden(), 'path', line(-3, 3), { size, spacing: 1 }, rand()).garden.ground.filter(
        (c) => c === 2,
      ).length
    expect(covered(1.5)).toBeGreaterThan(covered(0.5) * 2)
  })

  it('ignores points outside the garden', () => {
    const g = paint(blankGarden(), 'path', [{ x: 100, z: 100 }], opts, rand()).garden
    expect(g.ground.every((c) => c === 1)).toBe(true)
  })
})

describe('new grounds', () => {
  it('paints gravel and stepping stones only under the stroke', () => {
    for (const [id, code] of [
      ['gravel', 4],
      ['stones', 5],
    ] as const) {
      const g = paint(blankGarden(), id, line(-3, 3), { size: 0.5, spacing: 1 }, rand()).garden
      expect(groundAt(g, 0, 0)).toBe(code)
      expect(groundAt(g, 0, 3)).toBe(1)
      expect(g.ground.every((c) => c === 1 || c === code)).toBe(true)
    }
  })
})

describe('plant brushes', () => {
  it('scatters a varied drift along the stroke', () => {
    const g = paint(blankGarden(), 'feather', line(-4, 4), opts, rand()).garden
    expect(count(g, 'feather')).toBeGreaterThan(20)
    for (const i of g.items) {
      expect(Math.abs(i.z)).toBeLessThanOrEqual(opts.size + 1e-9)
      expect(i.x).toBeGreaterThan(-4 - opts.size - 1e-9)
      expect(i.x).toBeLessThan(4 + opts.size + 1e-9)
    }
    const looks = new Set(g.items.map((i) => `${i.scale}|${i.turn}|${i.seed}`))
    expect(looks.size).toBe(g.items.length)
  })

  it('leaves more plants with tighter spacing', () => {
    const n = (spacing: number) =>
      paint(blankGarden(), 'allium', line(-4, 4), { size: 0.5, spacing }, rand()).garden.items
        .length
    expect(n(0.25)).toBeGreaterThan(n(0.5) * 2)
  })
})

describe('tree, decoration and animal brushes', () => {
  it('places one item on a click', () => {
    const g = paint(blankGarden(), 'lantern', [{ x: 1, z: 2 }], opts, rand()).garden
    expect(g.items).toHaveLength(1)
    expect(g.items[0]).toMatchObject({ brush: 'lantern', x: 1, z: 2 })
  })

  it('places a spaced row on a drag', () => {
    const spacing = 3
    const g = paint(blankGarden(), 'phuong', line(-8, 8), { size: 1, spacing }, rand()).garden
    expect(g.items.length).toBeGreaterThanOrEqual(5)
    for (const a of g.items)
      for (const b of g.items)
        if (a !== b) expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThanOrEqual(spacing)
  })

  it('keeps the spacing on a stroke that doubles back', () => {
    const back = [...line(-4, 4), ...line(-4, 4).reverse()]
    const g = paint(blankGarden(), 'rocks', back, { size: 1, spacing: 2 }, rand()).garden
    for (const a of g.items)
      for (const b of g.items)
        if (a !== b) expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThanOrEqual(2)
  })

  it('places one animal per click, even on a drag', () => {
    const g = paint(blankGarden(), 'corgi', line(-4, 4), opts, rand()).garden
    expect(g.items).toHaveLength(1)
    expect(g.items[0]).toMatchObject({ brush: 'corgi', x: -4, z: 0 })
  })
})

describe('eraser', () => {
  it('returns cells to grass and removes items under the stroke', () => {
    let g = paint(blankGarden(), 'path', line(-5, 5), opts, rand()).garden
    g = paint(g, 'feather', line(-5, 5), opts, rand()).garden
    g = paint(g, 'lantern', [{ x: 4, z: 0 }], opts, rand()).garden
    g = paint(g, 'eraser', line(-5, 0), { size: 0.6, spacing: 1 }, rand()).garden
    expect(groundAt(g, -2, 0)).toBe(1)
    expect(groundAt(g, 3, 0)).toBe(2)
    expect(g.items.some((i) => i.x < -0.7)).toBe(false)
    expect(count(g, 'lantern')).toBe(1)
  })
})

describe('select', () => {
  const placed = () => {
    let g = paint(blankGarden(), 'feather', line(-1, 1), opts, rand()).garden
    g = paint(g, 'phuong', [{ x: 0, z: 0 }], opts, rand()).garden
    return g
  }

  it('picks the nearest tree, decoration or animal, never a plant', () => {
    const g = placed()
    const tree = g.items.find((i) => i.brush === 'phuong')
    expect(pick(g, { x: 0.3, z: 0.2 }, 1)).toBe(tree?.id)
    expect(pick(g, { x: 5, z: 5 }, 1)).toBeNull()
  })

  it('moves, turns and removes only the picked item', () => {
    const g = placed()
    const id = pick(g, { x: 0, z: 0 }, 1) as number
    const moved = move(g, id, 3, -2)
    expect(moved.items.find((i) => i.id === id)).toMatchObject({ x: 3, z: -2 })
    expect(moved.items.filter((i) => i.id !== id)).toEqual(g.items.filter((i) => i.id !== id))
    expect(turn(g, id, 1).items.find((i) => i.id === id)?.turn).toBeCloseTo(
      ((g.items.find((i) => i.id === id)?.turn ?? 0) + 1) % (2 * Math.PI),
    )
    expect(remove(g, id).items).toHaveLength(g.items.length - 1)
  })

  it('does not paint', () => {
    const g = paint(placed(), 'select', line(-1, 1), opts, rand()).garden
    expect(g).toEqual(placed())
  })
})

describe('item cap', () => {
  it('is 12,000, set by the full-garden check', () => {
    expect(MAX_ITEMS).toBe(12_000)
  })

  it('places what fits and says the garden is full', () => {
    let g = blankGarden()
    g = { ...g, items: Array.from({ length: MAX_ITEMS - 3 }, (_, id) => ({ ...stub, id })) }
    const r = paint(g, 'feather', line(-4, 4), opts, rand())
    expect(r.garden.items).toHaveLength(MAX_ITEMS)
    expect(r.full).toBe(true)
    const again = paint(r.garden, 'lantern', [{ x: 0, z: 0 }], opts, rand())
    expect(again.garden.items).toHaveLength(MAX_ITEMS)
    expect(again.full).toBe(true)
  })

  it('is not full otherwise', () => {
    expect(paint(blankGarden(), 'lantern', [{ x: 0, z: 0 }], opts, rand()).full).toBe(false)
  })
})

const stub = { brush: 'feather', x: 10, z: 10, turn: 0, scale: 1, seed: 1 }
