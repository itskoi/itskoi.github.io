import { BRUSHES, brush, GROUNDS } from '../brushes'
import { BARE, CELL, GRID, HALF } from '../garden'
import { FOOTPRINT } from '../models/models'
import { galleryLayout } from './layout'

const ORDER = ['ground', 'plant', 'tree', 'decoration', 'animal']
const SHOWN = BRUSHES.filter((b) => b.kind !== 'tool' && b.kind !== 'mix')
const radius = (id: string) => (brush(id).kind === 'ground' ? 1 : FOOTPRINT[id].radius)

describe('gallery layout', () => {
  const { garden, labels } = galleryLayout()

  it('holds one item per model brush and one label per shown brush', () => {
    const models = SHOWN.filter((b) => b.kind !== 'ground').map((b) => b.id)
    expect(garden.items.map((i) => i.brush).sort()).toEqual([...models].sort())
    expect(labels.map((l) => l.id).sort()).toEqual(SHOWN.map((b) => b.id).sort())
  })

  it('paints a 2 m patch of every ground on a bare floor', () => {
    for (const b of SHOWN.filter((b) => b.kind === 'ground')) {
      const at = labels.find((l) => l.id === b.id)
      if (!at || b.kind !== 'ground') throw new Error(b.id)
      const code = GROUNDS.indexOf(b.ground)
      for (const [dx, dz] of [
        [-0.75, -0.75],
        [0.75, 0.75],
      ]) {
        const ix = Math.floor((at.x + dx + HALF) / CELL)
        const iz = Math.floor((at.z + dz + HALF) / CELL)
        expect(garden.ground[iz * GRID + ix]).toBe(code)
      }
    }
    expect(garden.ground.filter((c) => c !== BARE)).toHaveLength(
      SHOWN.filter((b) => b.kind === 'ground').length * 16,
    )
  })

  it('shows a newly added model brush without being edited', () => {
    const fake = { ...brush('mai'), id: 'fake', name: 'Fake tree' }
    const more = galleryLayout([...BRUSHES, fake])
    expect(more.garden.items.map((i) => i.brush)).toContain('fake')
    expect(more.labels.map((l) => l.name)).toContain('Fake tree')
  })

  it('groups rows by kind from front to back, in brush order reading row by row', () => {
    const groups = ORDER.map((kind) => labels.filter((l) => brush(l.id).kind === kind))
    for (const group of groups) {
      // The camera looks from +z: read the front row first, then each row left to right.
      const read = [...group].sort((a, b) => b.z - a.z || a.x - b.x)
      expect(read.map((l) => l.id)).toEqual(
        SHOWN.filter((b) => b.kind === brush(group[0].id).kind).map((b) => b.id),
      )
    }
    for (let k = 1; k < groups.length; k++)
      expect(Math.min(...groups[k - 1].map((l) => l.z))).toBeGreaterThan(
        Math.max(...groups[k].map((l) => l.z)),
      )
  })

  it.each([
    ['eight timer', BRUSHES.filter((b) => b.kind !== 'tree' || b.species), 8],
    ['nineteen', BRUSHES, 19],
  ] as const)('wraps the %s trees into more than one row', (_, list, n) => {
    const trees = galleryLayout(list).labels.filter((l) => brush(l.id).kind === 'tree')
    expect(trees).toHaveLength(n)
    expect(new Set(trees.map((l) => l.z)).size).toBeGreaterThan(1)
    for (const t of trees) expect(Math.abs(t.x) + radius(t.id)).toBeLessThan(HALF)
  })

  it('keeps every ground patch whole on the round floor', () => {
    for (const l of labels.filter((l) => brush(l.id).kind === 'ground'))
      expect(Math.hypot(Math.abs(l.x) + 1, Math.abs(l.z) + 1)).toBeLessThanOrEqual(HALF)
  })

  it('never overlaps two footprints', () => {
    for (const [i, a] of labels.entries()) {
      for (const b of labels.slice(i + 1))
        expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(radius(a.id) + radius(b.id))
    }
  })

  it('labels each model above its top, and each ground just above it', () => {
    for (const l of labels)
      expect(l.y).toBeCloseTo(brush(l.id).kind === 'ground' ? 0.2 : FOOTPRINT[l.id].height + 0.3)
  })

  it('lays out the same garden every time', () => {
    const again = galleryLayout()
    expect(again.garden.items).toEqual(garden.items)
    expect(again.garden.ground).toEqual(garden.ground)
    expect(again.labels).toEqual(labels)
  })
})
