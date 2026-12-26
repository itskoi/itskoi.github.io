import { BRUSHES, brush } from './brushes'
import {
  BARE,
  blankGarden,
  CELL,
  cellAt,
  type Garden,
  GRID,
  HALF,
  type Item,
  inGarden,
  MAX_ITEMS,
  move,
  paint,
  pick,
  remove,
  turn,
} from './garden'
import { push, start, undo } from './history'
import { FOOTPRINT } from './models/models'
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
  it('is all bare with nothing on it', () => {
    const g = blankGarden()
    expect(g.ground).toHaveLength(GRID * GRID)
    expect(g.ground.every((c) => c === BARE)).toBe(true)
    expect(g.items).toEqual([])
  })

  it('has no brush that paints bare', () => {
    expect(BRUSHES.some((b) => b.kind === 'ground' && b.ground === 'bare')).toBe(false)
  })
})

describe('round garden', () => {
  const centre = (cell: number) => ({
    x: -HALF + ((cell % GRID) + 0.5) * CELL,
    z: -HALF + (Math.floor(cell / GRID) + 0.5) * CELL,
  })

  it('stroke past the rim: only cells whose centre is inside become path', () => {
    const g = paint(blankGarden(), 'path', line(0, 20), { size: 1, spacing: 1 }, rand()).garden
    const painted = [...g.ground.keys()].filter((i) => g.ground[i] === 2)
    expect(painted.length).toBeGreaterThan(0)
    expect(painted.every((i) => inGarden(centre(i)))).toBe(true)
    expect(groundAt(g, 15.75, 0)).toBe(2)
  })

  it('old corner: Lantern outside the circle places nothing', () => {
    expect(paint(blankGarden(), 'lantern', [{ x: 15, z: 15 }], opts, rand()).garden.items).toEqual(
      [],
    )
  })

  it('moving to the rim: a tree dragged out stops inside the circle', () => {
    const g = paint(blankGarden(), 'phuong', [{ x: 0, z: 0 }], opts, rand()).garden
    const moved = move(g, g.items[0].id, 20, 20).items[0]
    expect(Math.hypot(moved.x, moved.z)).toBeLessThan(HALF)
    expect(moved.x).toBeCloseTo(moved.z, 6)
  })

  it('planting on a new garden: plants appear and the cells stay bare', () => {
    const g = paint(blankGarden(), 'feather', line(-4, 4), opts, rand()).garden
    expect(count(g, 'feather')).toBeGreaterThan(0)
    expect(g.ground.every((c) => c === BARE)).toBe(true)
  })
})

describe('ground brushes', () => {
  it('sets the cells under the stroke and no others', () => {
    const soil = paint(blankGarden(), 'soil', line(-5, 5), opts, rand()).garden
    const path = paint(soil, 'path', line(-2, 2), opts, rand()).garden
    expect(groundAt(path, 0, 0)).toBe(2)
    expect(groundAt(path, 4, 0)).toBe(0)
    expect(groundAt(path, 0, 3)).toBe(BARE)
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
    expect(g.ground.every((c) => c === BARE)).toBe(true)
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
      expect(groundAt(g, 0, 3)).toBe(BARE)
      expect(g.ground.every((c) => c === BARE || c === code)).toBe(true)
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
  it('returns cells to bare and removes items under the stroke', () => {
    let g = paint(blankGarden(), 'path', line(-5, 5), opts, rand()).garden
    g = paint(g, 'feather', line(-5, 5), opts, rand()).garden
    g = paint(g, 'lantern', [{ x: 4, z: 0 }], opts, rand()).garden
    g = paint(g, 'eraser', line(-5, 0), { size: 0.6, spacing: 1 }, rand()).garden
    expect(groundAt(g, -2, 0)).toBe(BARE)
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

describe('mix brushes', () => {
  const bed = { size: 0.95, spacing: 0.45 } // the brush bar's default size and spacing
  const stroke = line(-6, 6)
  const mixOf = (id: string) => {
    const b = brush(id)
    if (b.kind !== 'mix') throw new Error(id)
    return b
  }
  const painted = (id: string, o = bed) => paint(blankGarden(), id, stroke, o, rand()).garden.items
  const near = (a: Item, b: Item) => Math.hypot(a.x - b.x, a.z - b.z)

  it('leaves only its own plants', () => {
    const items = painted('meadow')
    const own = ['fescue', 'feather', 'yarrow', 'daisy', 'cone', 'verbena']
    expect(items.length).toBeGreaterThan(0)
    for (const i of items) expect(own).toContain(i.brush)
  })

  it('paints more low plants than mid, and more mid than tall', () => {
    const items = painted('meadow')
    const m = mixOf('meadow')
    const [low, mid, tall] = [m.low, m.mid, m.tall].map(
      (ids) => items.filter((i) => ids.includes(i.brush)).length,
    )
    expect(low).toBeGreaterThan(mid)
    expect(mid).toBeGreaterThan(tall)
    expect(tall).toBeGreaterThan(0)
  })

  it('puts mid plants in drifts of one kind', () => {
    const m = mixOf('bank')
    const mids = painted('bank').filter((i) => m.mid.includes(i.brush))
    const same = mids.filter((i) => {
      const others = mids.filter((o) => o !== i)
      const nearest = others.reduce((n, o) => (near(i, o) < near(i, n) ? o : n))
      return nearest.brush === i.brush
    })
    expect(same.length).toBeGreaterThan(mids.length / 2)
  })

  it('paints a tropical bed of only its own plants, every layer present', () => {
    const items = painted('tropical')
    const m = mixOf('tropical')
    for (const i of items) expect([...m.low, ...m.mid, ...m.tall]).toContain(i.brush)
    for (const ids of [m.low, m.mid, m.tall])
      expect(items.some((i) => ids.includes(i.brush))).toBe(true)
  })

  it('stands bananas apart by their crowns, even at the tightest spacing', () => {
    const items = painted('tropical', { size: 1.7, spacing: 0.21 })
    const bananas = items.filter((i) => i.brush === 'banana')
    expect(bananas.length).toBeGreaterThan(1)
    for (const a of bananas)
      for (const b of bananas)
        if (a !== b) expect(near(a, b)).toBeGreaterThanOrEqual(2 * FOOTPRINT.banana.radius)
  })

  it('stands tall plants alone', () => {
    const alliums = painted('cottage').filter((i) => i.brush === 'allium')
    expect(alliums.length).toBeGreaterThan(1)
    for (const a of alliums)
      for (const b of alliums)
        if (a !== b) expect(near(a, b)).toBeGreaterThanOrEqual(2 * bed.spacing)
  })

  it("keeps every plant out of its neighbours' room, even at the tightest spacing", () => {
    const items = painted('cottage', { size: bed.size, spacing: 0.21 })
    const m = mixOf('cottage')
    for (const ids of [m.low, m.mid, m.tall])
      expect(items.some((i) => ids.includes(i.brush))).toBe(true)
    for (const a of items)
      for (const b of items)
        if (a !== b) {
          const room = 0.6 * Math.max(FOOTPRINT[a.brush].radius, FOOTPRINT[b.brush].radius)
          expect(near(a, b)).toBeGreaterThanOrEqual(room - 1e-9)
        }
  })

  it('is no denser than a plant brush', () => {
    const plants = painted('feather').length
    const mix = painted('bank').length
    expect(mix).toBeLessThanOrEqual(plants)
    expect(mix).toBeGreaterThanOrEqual(plants / 2)
  })

  it('saves ordinary plants with their own turn and size, and one undo removes them', () => {
    const before = blankGarden()
    const after = paint(before, 'meadow', stroke, bed, rand()).garden
    const h = push(start(before), after)
    expect(new Set(after.items.map((i) => i.brush))).toEqual(
      new Set(['fescue', 'feather', 'yarrow', 'daisy', 'cone', 'verbena']),
    )
    expect(new Set(after.items.map((i) => i.turn)).size).toBe(after.items.length)
    for (const i of after.items) {
      expect(i.scale).toBeGreaterThanOrEqual(0.75)
      expect(i.scale).toBeLessThanOrEqual(1.25)
    }
    expect(undo(h).present.items).toEqual([])
  })

  it('erases only the plants under the eraser', () => {
    const bedGarden = paint(blankGarden(), 'cottage', stroke, bed, rand()).garden
    const erased = paint(bedGarden, 'eraser', [{ x: 0, z: 0 }], opts, rand()).garden
    const under = (i: Item) => Math.hypot(i.x, i.z) <= opts.size
    expect(erased.items).toEqual(bedGarden.items.filter((i) => !under(i)))
    expect(erased.items.length).toBeLessThan(bedGarden.items.length)
  })

  it('stops at the item cap like a plant brush', () => {
    let g = blankGarden()
    g = { ...g, items: Array.from({ length: MAX_ITEMS - 3 }, (_, id) => ({ ...stub, id })) }
    const r = paint(g, 'cottage', stroke, bed, rand())
    expect(r.garden.items).toHaveLength(MAX_ITEMS)
    expect(r.full).toBe(true)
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
