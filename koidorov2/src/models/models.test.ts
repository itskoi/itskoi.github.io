import { Box3, Vector3 } from 'three'
import { BRUSHES } from '../brushes'
import { FOOTPRINT, MODEL_IDS, model, tint, treeModel } from './models'

const PAINTED = BRUSHES.filter((b) => b.kind !== 'ground' && b.kind !== 'tool').map((b) => b.id)

describe('models', () => {
  it('has a model for every brush that places items', () => {
    expect([...MODEL_IDS].sort()).toEqual([...PAINTED].sort())
  })

  it.each(PAINTED)('%s is coloured, upright and inside its footprint', (id) => {
    const g = model(id)
    expect(g.getAttribute('position').count).toBeGreaterThan(0)
    expect(g.getAttribute('color').count).toBe(g.getAttribute('position').count)
    const box = new Box3().setFromBufferAttribute(g.getAttribute('position') as never)
    const { radius, height } = FOOTPRINT[id]
    const size = box.getSize(new Vector3())
    expect(box.min.y).toBeGreaterThanOrEqual(-0.01)
    expect(box.max.y).toBeLessThanOrEqual(height)
    expect(size.y).toBeGreaterThan(height * 0.4)
    for (const v of [box.min.x, box.max.x, box.min.z, box.max.z])
      expect(Math.abs(v)).toBeLessThanOrEqual(radius)
  })

  it('tints each seed differently, close to white', () => {
    const tints = Array.from({ length: 50 }, (_, s) =>
      tint(s * 7919)
        .toArray()
        .join(),
    )
    expect(new Set(tints).size).toBe(50)
    for (let s = 0; s < 20; s++) {
      const c = tint(s)
      for (const ch of [c.r, c.g, c.b]) expect(ch).toBeGreaterThan(0.75)
    }
  })

  it('grows a tree through four stages', () => {
    const heights = [0, 1, 2, 3].map((stage) => {
      const box = new Box3().setFromBufferAttribute(
        treeModel('phuong', stage).getAttribute('position') as never,
      )
      return box.max.y
    })
    expect(heights).toEqual([...heights].sort((a, b) => a - b))
    expect(heights[0]).toBeLessThan(heights[3] / 4)
  })
})
