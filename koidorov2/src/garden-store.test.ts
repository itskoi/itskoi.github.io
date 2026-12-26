import { BARE, blankGarden, CELL, GRID, HALF, inGarden, paint } from './garden'
import {
  CORRUPT_KEY,
  GARDEN_KEY,
  loadGarden,
  parseGarden,
  saveGarden,
  serialize,
} from './garden-store'
import { mulberry32 } from './random'

const painted = () => {
  let g = paint(
    blankGarden(),
    'grass',
    [
      { x: 0, z: 0 },
      { x: 3, z: 1 },
    ],
    { size: 1, spacing: 1 },
    mulberry32(2),
  ).garden
  g = paint(
    g,
    'feather',
    [
      { x: 0, z: 0 },
      { x: 3, z: 1 },
    ],
    { size: 0.6, spacing: 0.4 },
    mulberry32(3),
  ).garden
  return paint(g, 'lantern', [{ x: -2, z: -2 }], { size: 1, spacing: 1 }, mulberry32(4)).garden
}

const inside = (cell: number) =>
  inGarden({
    x: -HALF + ((cell % GRID) + 0.5) * CELL,
    z: -HALF + (Math.floor(cell / GRID) + 0.5) * CELL,
  })
// What a square save should load as: its own ground inside the circle, bare outside.
const trimmed = (ground: Uint8Array) => ground.map((c, i) => (inside(i) ? c : BARE))

beforeEach(() => localStorage.clear())

describe('garden store', () => {
  it('starts blank with nothing saved', () => {
    const { saved, problem } = loadGarden()
    expect(saved).toEqual({ garden: blankGarden(), best: 0, fresh: [] })
    expect(problem).toBeNull()
  })

  it('keeps the ground of a garden saved before grass became the default', () => {
    const soil = { ...blankGarden(), ground: new Uint8Array(GRID * GRID) }
    saveGarden({ garden: soil, best: 0, fresh: [] })
    expect(loadGarden().saved.garden.ground).toEqual(trimmed(soil.ground))
  })

  it('loads a garden with the new grounds, and older ones unchanged', () => {
    const old = { ...blankGarden(), ground: new Uint8Array(GRID * GRID).map((_, i) => i % 4) }
    saveGarden({ garden: old, best: 0, fresh: [] })
    expect(loadGarden().saved.garden.ground).toEqual(trimmed(old.ground))
    const stones = { ...blankGarden(), ground: new Uint8Array(GRID * GRID).fill(5) }
    saveGarden({ garden: stones, best: 0, fresh: [] })
    expect(loadGarden().saved.garden.ground).toEqual(trimmed(stones.ground))
  })

  it('square save: loses its corners and the items standing in them', () => {
    const grass = new Uint8Array(GRID * GRID).fill(1)
    const items = [
      { id: 1, brush: 'lantern', x: 15, z: 15, turn: 0, scale: 1, seed: 1 },
      { id: 2, brush: 'phuong', x: 0, z: 0, turn: 0, scale: 1, seed: 2 },
    ]
    saveGarden({ garden: { ground: grass, items, nextId: 3 }, best: 0, fresh: [] })
    const { garden } = loadGarden().saved
    expect(garden.ground.every((c, i) => c === (inside(i) ? 1 : BARE))).toBe(true)
    expect(garden.ground.some((c) => c === BARE)).toBe(true)
    expect(garden.items.map((i) => i.brush)).toEqual(['phuong'])
  })

  it('round-trips a bare garden', () => {
    saveGarden({ garden: blankGarden(), best: 0, fresh: [] })
    expect(loadGarden().saved.garden).toEqual(blankGarden())
  })

  it('round-trips the garden, best count and New marks', () => {
    const garden = painted()
    expect(saveGarden({ garden, best: 23, fresh: ['cone'] })).toBeNull()
    const { saved } = loadGarden()
    expect(saved.best).toBe(23)
    expect(saved.fresh).toEqual(['cone'])
    expect(saved.garden.ground).toEqual(garden.ground)
    expect(saved.garden.items).toHaveLength(garden.items.length)
    saved.garden.items.forEach((item, n) => {
      const was = garden.items[n]
      expect(item.brush).toBe(was.brush)
      expect(item.x).toBeCloseTo(was.x, 2)
      expect(item.seed).toBe(was.seed)
    })
    expect(saved.garden.nextId).toBeGreaterThan(Math.max(...saved.garden.items.map((i) => i.id)))
  })

  it('rejects bad data', () => {
    const good = JSON.parse(serialize({ garden: painted(), best: 3, fresh: [] }))
    expect(parseGarden(JSON.stringify(good))).not.toBeNull()
    expect(parseGarden('nope')).toBeNull()
    expect(parseGarden(JSON.stringify({ ...good, best: -1 }))).toBeNull()
    expect(parseGarden(JSON.stringify({ ...good, ground: 'AAAA' }))).toBeNull()
    expect(parseGarden(JSON.stringify({ ...good, items: [['dragon', 0, 0, 0, 1, 1]] }))).toBeNull()
    expect(parseGarden(JSON.stringify({ ...good, fresh: ['dragon'] }))).toBeNull()
  })

  it('backs up an unreadable save and starts blank', () => {
    localStorage.setItem(GARDEN_KEY, '{broken')
    const { saved, problem } = loadGarden()
    expect(saved.garden).toEqual(blankGarden())
    expect(problem).toMatch(/could not be read/)
    expect(localStorage.getItem(CORRUPT_KEY)).toBe('{broken')
  })

  it('never saves over the only copy', () => {
    localStorage.setItem(GARDEN_KEY, '{broken')
    const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('full')
    })
    expect(loadGarden().problem).toMatch(/nothing will be saved/)
    setItem.mockRestore()
    expect(saveGarden({ garden: blankGarden(), best: 0, fresh: [] })).not.toBeNull()
    expect(localStorage.getItem(GARDEN_KEY)).toBe('{broken')
  })
})
