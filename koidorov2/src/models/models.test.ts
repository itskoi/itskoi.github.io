import { Box3, Vector3 } from 'three'
import { BRUSHES } from '../brushes'
import { uv } from './leaves'
import { FOOTPRINT, MODEL_IDS, model, tint, treeModel, variants } from './models'

const TREES = BRUSHES.flatMap((b) => (b.kind === 'tree' ? [b.species] : []))
const PAINTED = BRUSHES.filter((b) => b.kind !== 'ground' && b.kind !== 'tool').map((b) => b.id)

describe('models', () => {
  it('has a model for every brush that places items', () => {
    expect([...MODEL_IDS].sort()).toEqual([...PAINTED].sort())
  })

  const LEVELS = [1, 2, 3, 4, 5]
  const everyModel = PAINTED.flatMap((id) =>
    LEVELS.flatMap((d) => Array.from({ length: variants(id, d) }, (_, v) => [id, d, v] as const)),
  )

  it.each(everyModel)(
    '%s at level %i (shape %i) is coloured, upright and inside its footprint',
    (id, d, v) => {
      const g = model(id, d, v)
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
    },
  )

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

  // Triangles that sample the white patch are solids and blades, not cut-out cards.
  function whiteTriangles(id: string, d: number) {
    const g = model(id, d)
    const uvs = g.getAttribute('uv')
    if (!uvs) return 0
    const w = uv('white')
    let n = 0
    for (let i = 0; i < uvs.count; i += 3) if (uvs.getX(i) === w.u0 && uvs.getY(i) === w.v0) n++
    return n
  }

  it('gives Feather grass more blades at level 5, each bending in more than one piece', () => {
    const triangles = (d: number) => model('feather', d).getAttribute('position').count / 3
    expect(triangles(5)).toBeGreaterThan(triangles(1))
    // 36 one-piece blades would be 72 triangles; more means the blades bend in segments.
    expect(whiteTriangles('feather', 5)).toBeGreaterThan(36 * 2 * 1.5)
  })

  it('keeps the low-poly draft at level 1', () => {
    const counts = Object.fromEntries([
      ...MODEL_IDS.map((id) => [id, model(id).getAttribute('position').count]),
      ...TREES.flatMap((s) =>
        [0, 1, 2, 3].map((stage) => [
          `${s}@${stage}`,
          treeModel(s, stage).getAttribute('position').count,
        ]),
      ),
    ])
    expect(counts).toMatchInlineSnapshot(`
      {
        "allium": 300,
        "bench": 216,
        "cone": 168,
        "corgi": 396,
        "dao": 372,
        "dao@0": 168,
        "dao@1": 168,
        "dao@2": 372,
        "dao@3": 372,
        "feather": 504,
        "fescue": 96,
        "fountain": 504,
        "lantern": 204,
        "mai": 372,
        "mai@0": 168,
        "mai@1": 168,
        "mai@2": 372,
        "mai@3": 372,
        "phuong": 372,
        "phuong@0": 168,
        "phuong@1": 168,
        "phuong@2": 372,
        "phuong@3": 372,
        "rocks": 324,
        "tre": 630,
        "tre@0": 168,
        "tre@1": 168,
        "tre@2": 630,
        "tre@3": 630,
      }
    `)
  })
})
