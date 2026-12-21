import { blankGarden, GRID, paint } from './garden'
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
    expect(loadGarden().saved.garden.ground.every((c) => c === 0)).toBe(true)
  })

  it('loads a garden with the new grounds, and older ones unchanged', () => {
    const old = { ...blankGarden(), ground: new Uint8Array(GRID * GRID).map((_, i) => i % 4) }
    saveGarden({ garden: old, best: 0, fresh: [] })
    expect(loadGarden().saved.garden.ground).toEqual(old.ground)
    const stones = { ...blankGarden(), ground: new Uint8Array(GRID * GRID).fill(5) }
    saveGarden({ garden: stones, best: 0, fresh: [] })
    expect(loadGarden().saved.garden.ground.every((c) => c === 5)).toBe(true)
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
