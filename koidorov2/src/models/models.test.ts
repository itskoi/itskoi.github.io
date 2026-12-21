import { Box3, type BufferGeometry, Color, SRGBColorSpace, Vector3 } from 'three'
import { BRUSHES } from '../brushes'
import { RECTS, type Shape, uv } from './leaves'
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
      for (const ch of [c.r, c.g, c.b]) expect(ch).toBeGreaterThan(0.9)
    }
  })

  // The darkest multiply any item can get, channel by channel.
  const darkest = Array.from({ length: 500 }, (_, s) => tint(s)).reduce(
    (m, t) => new Color(Math.min(m.r, t.r), Math.min(m.g, t.g), Math.min(m.b, t.b)),
    new Color(1, 1, 1),
  )

  function lightnesses(g: BufferGeometry) {
    const col = g.getAttribute('color')
    const seen = new Set<string>()
    const out: number[] = []
    for (let i = 0; i < col.count; i++) {
      const key = `${col.getX(i)},${col.getY(i)},${col.getZ(i)}`
      if (seen.has(key)) continue
      seen.add(key)
      const c = new Color(col.getX(i), col.getY(i), col.getZ(i))
      for (const k of [c, c.clone().multiply(darkest)])
        out.push(k.getHSL({ h: 0, s: 0, l: 0 }, SRGBColorSpace).l)
    }
    return out
  }

  const everyTreeStage = TREES.flatMap((s) =>
    LEVELS.flatMap((d) => [0, 1, 2, 3].map((stage) => [s, stage, d] as const)),
  )

  it.each(everyModel)('%s at level %i (shape %i) is coloured in the pastel band', (id, d, v) => {
    for (const l of lightnesses(model(id, d, v))) {
      expect(l).toBeGreaterThanOrEqual(0.45)
      expect(l).toBeLessThanOrEqual(0.9)
    }
  })

  it.each(everyTreeStage)('timer %s at stage %i, level %i is in the pastel band', (s, stage, d) => {
    for (const l of lightnesses(treeModel(s, stage, d))) {
      expect(l).toBeGreaterThanOrEqual(0.45)
      expect(l).toBeLessThanOrEqual(0.9)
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

  const cards = (id: string, d: number) =>
    (model(id, d).getAttribute('position').count / 3 - whiteTriangles(id, d)) / 2

  // Fescue is only blades; the others carry plumes, florets, petals or broad leaves.
  it.each(['feather', 'fountain', 'allium', 'cone'])(
    '%s is built from cut-out shapes from level 2',
    (id) => {
      expect(model(id, 1).getAttribute('uv')).toBeUndefined()
      for (const d of [2, 3, 4, 5]) expect(cards(id, d)).toBeGreaterThan(0)
    },
  )

  it('gives Allium a ball of more separate florets as detail rises', () => {
    expect(cards('allium', 4)).toBeGreaterThan(cards('allium', 2))
  })

  const SPECIES = ['phuong', 'mai', 'dao', 'tre']

  function shapesUsed(id: string, d: number) {
    const uvs = model(id, d).getAttribute('uv')
    const used = new Set<Shape>()
    // A triangle's middle lies strictly inside the shape it shows; its corners sit on edges.
    for (let i = 0; i < uvs.count; i += 3) {
      const u = (uvs.getX(i) + uvs.getX(i + 1) + uvs.getX(i + 2)) / 3
      const v = (uvs.getY(i) + uvs.getY(i + 1) + uvs.getY(i + 2)) / 3
      const [x, y] = [u * 1024, (1 - v) * 512]
      for (const [shape, r] of Object.entries(RECTS))
        if (x > r.x && x < r.x + r.w && y > r.y && y < r.y + r.h) used.add(shape as Shape)
    }
    return used
  }

  it.each(SPECIES)('%s grows more leaves and never fewer branches as detail rises', (id) => {
    for (const d of [2, 3, 4]) {
      expect(cards(id, d + 1)).toBeGreaterThan(cards(id, d))
      expect(whiteTriangles(id, d + 1)).toBeGreaterThanOrEqual(whiteTriangles(id, d))
    }
  })

  it.each(SPECIES)('%s comes in four different shapes', (id) => {
    const first = model(id, 3, 0).getAttribute('position').array
    for (const v of [1, 2, 3])
      expect(model(id, 3, v).getAttribute('position').array).not.toEqual(first)
  })

  it.each([
    ['phuong', ['frond', 'blossom']],
    ['mai', ['leaf', 'blossom']],
    ['dao', ['leaf', 'blossom']],
    ['tre', ['narrow']],
  ])('%s at level 5 shows %j', (id, shapes) => {
    const used = shapesUsed(id, 5)
    for (const s of shapes) expect(used.has(s as Shape)).toBe(true)
  })

  it('lights each crown as one volume: card normals face out from it', () => {
    const g = model('phuong', 5)
    const [pos, nor, uvs] = ['position', 'normal', 'uv'].map((a) => g.getAttribute(a))
    const w = uv('white')
    const cardVerts: number[] = []
    for (let i = 0; i < uvs.count; i++)
      if (uvs.getX(i) !== w.u0 || uvs.getY(i) !== w.v0) cardVerts.push(i)
    const c = new Vector3()
    for (const i of cardVerts) c.add(new Vector3().fromBufferAttribute(pos, i))
    c.divideScalar(cardVerts.length).y -= 0.35
    const outward = cardVerts.filter((i) => {
      const p = new Vector3().fromBufferAttribute(pos, i).sub(c)
      return new Vector3().fromBufferAttribute(nor, i).dot(p) > 0
    })
    expect(outward.length / cardVerts.length).toBeGreaterThan(0.95)
  })

  it('grows the timer tree through four stages at every level', () => {
    for (const d of [2, 5]) {
      const heights = [0, 1, 2, 3].map(
        (stage) =>
          new Box3().setFromBufferAttribute(
            treeModel('phuong', stage, d).getAttribute('position') as never,
          ).max.y,
      )
      expect(heights).toEqual([...heights].sort((a, b) => a - b))
    }
  })

  it.each(PAINTED)(
    '%s never loses triangles as detail rises, and has more at 5 than at 1',
    (id) => {
      const triangles = (d: number) => model(id, d).getAttribute('position').count / 3
      for (const d of [1, 2, 3, 4]) expect(triangles(d + 1)).toBeGreaterThanOrEqual(triangles(d))
      expect(triangles(5)).toBeGreaterThan(triangles(1))
    },
  )

  // Solid (white-patch) vertices of a model: bark, for a tree.
  function solidVertices(g: BufferGeometry) {
    const [pos, nor, col, uvs] = ['position', 'normal', 'color', 'uv'].map((a) => g.getAttribute(a))
    const w = uv('white')
    const out: { y: number; l: number; n: Vector3 }[] = []
    for (let i = 0; i < pos.count; i++)
      if (uvs.getX(i) === w.u0 && uvs.getY(i) === w.v0)
        out.push({
          y: pos.getY(i),
          l: new Color(col.getX(i), col.getY(i), col.getZ(i)).getHSL(
            { h: 0, s: 0, l: 0 },
            SRGBColorSpace,
          ).l,
          n: new Vector3(nor.getX(i), nor.getY(i), nor.getZ(i)),
        })
    return out
  }

  it('shades bark as round wood: darker low down, lighter higher up', () => {
    const bark = solidVertices(model('phuong', 4))
    const ls = bark.map((v) => v.l)
    const [lo, hi] = [Math.min(...ls), Math.max(...ls)]
    expect(hi - lo).toBeGreaterThan(0.04)
    const mean = (vs: typeof bark) => vs.reduce((s, v) => s + v.y, 0) / vs.length
    expect(mean(bark.filter((v) => v.l < lo + 0.01))).toBeLessThan(
      mean(bark.filter((v) => v.l > hi - 0.01)),
    )
  })

  it.each(SPECIES.filter((s) => s !== 'tre'))(
    '%s bark turns smoothly round its girth at level 2',
    (id) => {
      const bark = solidVertices(model(id, 2))
      let smooth = 0
      for (let i = 0; i < bark.length; i += 3)
        if (bark[i].n.angleTo(bark[i + 1].n) > 0.01 || bark[i].n.angleTo(bark[i + 2].n) > 0.01)
          smooth++
      expect(smooth / (bark.length / 3)).toBeGreaterThan(0.9)
    },
  )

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
