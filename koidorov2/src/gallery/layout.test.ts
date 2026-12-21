import { BRUSHES, brush, GROUNDS } from '../brushes'
import { CELL, GRID, HALF } from '../garden'
import { FOOTPRINT } from '../models/models'
import { galleryLayout } from './layout'

const ORDER = ['ground', 'plant', 'tree', 'decoration', 'animal']
const SHOWN = BRUSHES.filter((b) => b.kind !== 'tool')
const radius = (id: string) => (brush(id).kind === 'ground' ? 1 : FOOTPRINT[id].radius)

describe('gallery layout', () => {
  const { garden, labels } = galleryLayout()

  it('holds one item per model brush and one label per shown brush', () => {
    const models = SHOWN.filter((b) => b.kind !== 'ground').map((b) => b.id)
    expect(garden.items.map((i) => i.brush).sort()).toEqual([...models].sort())
    expect(labels.map((l) => l.id).sort()).toEqual(SHOWN.map((b) => b.id).sort())
  })

  it('paints a 2 m patch of every ground on a soil floor', () => {
    const soil = GROUNDS.indexOf('soil')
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
    expect(garden.ground[0]).toBe(soil)
  })

  it('shows a newly added model brush without being edited', () => {
    const fake = { ...brush('mai'), id: 'fake', name: 'Fake tree' }
    const more = galleryLayout([...BRUSHES, fake])
    expect(more.garden.items.map((i) => i.brush)).toContain('fake')
    expect(more.labels.map((l) => l.name)).toContain('Fake tree')
  })

  it('groups rows by kind from front to back, in brush order within a row', () => {
    const rows = ORDER.map((kind) => labels.filter((l) => brush(l.id).kind === kind))
    for (const row of rows) {
      expect(new Set(row.map((l) => l.z)).size).toBe(1)
      const xs = row.map((l) => l.x)
      expect(xs).toEqual([...xs].sort((a, b) => a - b))
      expect(row.map((l) => l.id)).toEqual(
        SHOWN.filter((b) => b.kind === brush(row[0].id).kind).map((b) => b.id),
      )
    }
    // The camera looks from +z, so the front row has the largest z.
    const zs = rows.map((r) => r[0].z)
    expect(zs).toEqual([...zs].sort((a, b) => b - a))
  })

  it('never overlaps two footprints, and keeps everything inside the garden', () => {
    for (const [i, a] of labels.entries()) {
      expect(Math.abs(a.x) + radius(a.id)).toBeLessThan(HALF)
      expect(Math.abs(a.z) + radius(a.id)).toBeLessThan(HALF)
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
