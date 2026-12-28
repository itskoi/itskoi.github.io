import { Box3, type BufferGeometry, Color, SRGBColorSpace, Triangle, Vector3 } from 'three'
import { BRUSHES } from '../brushes'
import { mulberry32 } from '../random'
import { poseMatrices, REST, RIG_IDS, rig } from './animals'
import {
  at,
  bambooCanes,
  branches,
  CABBAGE_TREE,
  type Clump,
  coniferTrunk,
  crownClumps,
  DATE_PALM,
  fieldSpray,
  PLANTS,
  palmTrunk,
  rosettePlan,
  SCOTS_PINE,
  SCREW_PINE,
  Sink,
  stems,
  THONG,
  TREE_STYLES,
  TWIGS,
  tree,
  trunkSpine,
} from './detailed'
import { ATLAS, BLADE_GREY, CENTRED, paddleBlade, RECTS, type Shape, uv } from './leaves'
import { FOOTPRINT, MODEL_IDS, model, tint, treeModel, variants } from './models'
import { BUTTERFLY_KINDS } from './wings'

const TREES = BRUSHES.flatMap((b) => (b.kind === 'tree' && b.species ? [b.species] : []))
const GARDEN = BRUSHES.flatMap((b) => (b.kind === 'tree' && !b.species ? [b.id] : []))
// A mix paints other plants' models and has none of its own.
const PAINTED = BRUSHES.filter((b) => !['ground', 'tool', 'mix'].includes(b.kind)).map((b) => b.id)

// Every atlas shape a geometry's triangles sample.
function shapesUsedBy(g: BufferGeometry) {
  const uvs = g.getAttribute('uv')
  const used = new Set<Shape>()
  // A triangle's middle lies strictly inside the shape it shows; its corners sit on edges.
  for (let i = 0; i < uvs.count; i += 3) {
    const u = (uvs.getX(i) + uvs.getX(i + 1) + uvs.getX(i + 2)) / 3
    const v = (uvs.getY(i) + uvs.getY(i + 1) + uvs.getY(i + 2)) / 3
    const [x, y] = [u * ATLAS.width, (1 - v) * ATLAS.height]
    for (const [shape, r] of Object.entries(RECTS))
      if (x > r.x && x < r.x + r.w && y > r.y && y < r.y + r.h) used.add(shape as Shape)
  }
  return used
}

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

  it.each(everyModel.filter(([, d]) => d > 1))(
    '%s at level %i (shape %i) has a flutter value on every vertex',
    (id, d, v) => {
      const g = model(id, d, v)
      expect(g.getAttribute('flutter').count).toBe(g.getAttribute('position').count)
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

  // From level 2 broadleaf trees take raw jx3d colours, leaves and bark alike; pines' bark too.
  const broadleaf = (id: string) => id in TREE_STYLES || id === 'thong' || id === 'scotspine'
  const bandModels = everyModel.filter(([id, d]) => d === 1 || !broadleaf(id))
  const bandStages = everyTreeStage.filter(([s, stage, d]) => d === 1 || stage < 2 || !broadleaf(s))

  it.each(bandModels)('%s at level %i (shape %i) is coloured in the botanical band', (id, d, v) => {
    for (const l of lightnesses(model(id, d, v))) {
      expect(l).toBeGreaterThanOrEqual(0.2 - 1e-6)
      expect(l).toBeLessThanOrEqual(0.92 + 1e-6)
    }
  })

  it.each(bandStages)('timer %s at stage %i, level %i is in the botanical band', (s, stage, d) => {
    for (const l of lightnesses(treeModel(s, stage, d))) {
      expect(l).toBeGreaterThanOrEqual(0.2 - 1e-6)
      expect(l).toBeLessThanOrEqual(0.92 + 1e-6)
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
  it.each(['feather', 'fountain', 'allium', 'cone', 'fern', 'lavender', 'hydrangea'])(
    '%s is built from cut-out shapes from level 2',
    (id) => {
      expect(model(id, 1).getAttribute('uv')).toBeUndefined()
      for (const d of [2, 3, 4, 5]) expect(cards(id, d)).toBeGreaterThan(0)
    },
  )

  it('gives Allium a ball of more separate florets as detail rises', () => {
    expect(cards('allium', 4)).toBeGreaterThan(cards('allium', 2))
  })

  const SPECIES = ['phuong', 'mai', 'dao', 'tre', 'banglang', 'da', 'thong', 'dua', ...GARDEN]

  it('has the eleven garden trees, 2.5 to 5 m tall at level 3, Scots pine tallest and Snowy mespilus shortest', () => {
    expect(GARDEN).toEqual([
      'mespilus',
      'birch',
      'paperbark',
      'crabapple',
      'katsura',
      'ironwood',
      'rowan',
      'scotspine',
      'cabbage',
      'datepalm',
      'screwpine',
    ])
    const tops = Object.fromEntries(
      GARDEN.map((id) => [
        id,
        [0, 1, 2, 3].map(
          (v) =>
            new Box3().setFromBufferAttribute(model(id, 3, v).getAttribute('position') as never).max
              .y,
        ),
      ]),
    )
    for (const ts of Object.values(tops))
      for (const t of ts) {
        expect(t).toBeGreaterThanOrEqual(2.5)
        expect(t).toBeLessThanOrEqual(5)
      }
    for (const id of GARDEN.filter((x) => x !== 'scotspine'))
      expect(Math.max(...tops[id])).toBeLessThan(Math.min(...tops.scotspine))
    for (const id of GARDEN.filter((x) => x !== 'mespilus'))
      expect(Math.min(...tops[id])).toBeGreaterThan(Math.max(...tops.mespilus))
  })

  function shapesUsed(id: string, d: number) {
    return shapesUsedBy(model(id, d))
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
    ['phuong', ['feather', 'blossom']],
    ['mai', ['oval', 'blossom']],
    ['dao', ['lance', 'blossom']],
    ['tre', ['bamboo']],
    ['banglang', ['oblong', 'blossom']],
    ['da', ['ficus']],
    ['thong', ['needles']],
    ['dua', ['palmlet']],
  ])('%s at level 5 shows %j', (id, shapes) => {
    const used = shapesUsed(id, 5)
    for (const s of shapes) expect(used.has(s as Shape)).toBe(true)
  })

  const BROADLEAF = {
    phuong: 'feather',
    mai: 'oval',
    dao: 'lance',
    banglang: 'oblong',
    da: 'ficus',
  }

  it.each([2, 5])('gives each broadleaf species a leaf of its own at level %i', (d) => {
    for (const [id, leaf] of Object.entries(BROADLEAF)) {
      const leaves = [...shapesUsed(id, d)].filter((s) => s !== 'white' && s !== 'blossom')
      expect(leaves).toEqual([leaf])
    }
    expect(new Set(Object.values(BROADLEAF)).size).toBe(5)
  })

  it('keeps the frond for the fern', () => {
    expect([...shapesUsed('fern', 3)]).toEqual(['frond'])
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
    const out: { y: number; l: number; n: Vector3; p: Vector3 }[] = []
    for (let i = 0; i < pos.count; i++)
      if (uvs.getX(i) === w.u0 && uvs.getY(i) === w.v0)
        out.push({
          y: pos.getY(i),
          l: new Color(col.getX(i), col.getY(i), col.getZ(i)).getHSL(
            { h: 0, s: 0, l: 0 },
            SRGBColorSpace,
          ).l,
          n: new Vector3(nor.getX(i), nor.getY(i), nor.getZ(i)),
          p: new Vector3(pos.getX(i), pos.getY(i), pos.getZ(i)),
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

  // Tre's leaves and the rosettes' strap leaves are flat cards on the solid patch, not bark.
  it.each(SPECIES.filter((s) => !['tre', 'cabbage', 'screwpine'].includes(s)))(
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

  const hslOf = (g: BufferGeometry, i: number) => {
    const col = g.getAttribute('color')
    return new Color(col.getX(i), col.getY(i), col.getZ(i)).getHSL(
      { h: 0, s: 0, l: 0 },
      SRGBColorSpace,
    )
  }

  // Cards showing one shape: each card is two triangles whose middles lie inside the shape.
  function cardsOf(id: string, d: number, shape: Shape) {
    const uvs = model(id, d).getAttribute('uv')
    const r = RECTS[shape]
    let n = 0
    for (let i = 0; i < uvs.count; i += 3) {
      const u = (uvs.getX(i) + uvs.getX(i + 1) + uvs.getX(i + 2)) / 3
      const v = (uvs.getY(i) + uvs.getY(i + 1) + uvs.getY(i + 2)) / 3
      const [x, y] = [u * ATLAS.width, (1 - v) * ATLAS.height]
      if (x > r.x && x < r.x + r.w && y > r.y && y < r.y + r.h) n++
    }
    return n / 2
  }

  it('builds Fern, Lavender and Hydrangea from their parts at level 4', () => {
    expect(cardsOf('fern', 4, 'frond')).toBeGreaterThanOrEqual(5)
    expect(cardsOf('hydrangea', 4, 'floret')).toBeGreaterThanOrEqual(30)
    const g = model('lavender', 4)
    const pos = g.getAttribute('position')
    let purpleTop = 0
    let greenTop = 0
    for (let i = 0; i < pos.count; i++) {
      const h = hslOf(g, i).h * 360
      if (h > 240 && h < 300) purpleTop = Math.max(purpleTop, pos.getY(i))
      if (h > 70 && h < 160) greenTop = Math.max(greenTop, pos.getY(i))
    }
    expect(purpleTop).toBeGreaterThan(greenTop)
  })

  it.each([1, 2, 3, 4, 5])(
    'stacks a Cairn at level %i, each stone narrower than the one below',
    (d) => {
      const pos = model('cairn', d).getAttribute('position')
      const top = new Box3().setFromBufferAttribute(pos as never).max.y
      const widths = [0, 0, 0]
      for (let i = 0; i < pos.count; i++) {
        const third = Math.min(2, Math.floor((pos.getY(i) / top) * 3))
        widths[third] = Math.max(widths[third], Math.hypot(pos.getX(i), pos.getZ(i)))
      }
      expect(widths[1]).toBeLessThan(widths[0])
      expect(widths[2]).toBeLessThan(widths[1])
    },
  )

  it('gives Bằng lăng purple blossoms', () => {
    const g = model('banglang', 5)
    let purple = 0
    for (let i = 0; i < g.getAttribute('color').count; i++) {
      const c = hslOf(g, i)
      if (c.h * 360 > 255 && c.h * 360 < 300 && c.s > 0.2) purple++
    }
    expect(purple).toBeGreaterThan(100)
  })

  it('grows a v1 tree with no v2 model as a Phượng instead of failing', () => {
    expect(() => treeModel('chuoi', 3, 1)).not.toThrow()
    expect(() => treeModel('bang', 3, 4)).not.toThrow()
  })

  it('hangs Đa roots from its outer branches down toward the ground', () => {
    const roots = solidVertices(model('da', 3)).filter(
      (v) => v.y < 1 && Math.hypot(v.p.x, v.p.z) > 1.5,
    )
    expect(roots.length).toBeGreaterThan(0)
  })

  it('curves the Dừa trunk and droops its fronds', () => {
    // At level 2 the only solids are the trunk, so its centre can be followed up.
    const trunk = solidVertices(model('dua', 2))
    const top = Math.max(...trunk.map((v) => v.y))
    const centre = (lo: number, hi: number) => {
      const vs = trunk.filter((v) => v.y >= lo && v.y <= hi)
      return vs.reduce((c, v) => c.add(v.p.clone().setY(0)), new Vector3()).divideScalar(vs.length)
    }
    const foot = centre(0, 0.3)
    const head = centre(top - 0.3, top)
    const middle = centre(top / 2 - 0.15, top / 2 + 0.15)
    expect(head.distanceTo(foot)).toBeGreaterThan(0.3)
    expect(middle.distanceTo(foot)).toBeLessThan(head.distanceTo(foot) / 2)
    const pos = model('dua', 3).getAttribute('position')
    const box = new Box3().setFromBufferAttribute(pos as never)
    let low = 0
    for (let i = 0; i < pos.count; i++)
      if (pos.getY(i) < box.max.y - 0.5 && Math.hypot(pos.getX(i), pos.getZ(i)) > 1) low++
    expect(low).toBeGreaterThan(0)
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
        "alocasia": 156,
        "anthurium": 150,
        "banana": 132,
        "banglang": 372,
        "banglang@0": 168,
        "banglang@1": 168,
        "banglang@2": 372,
        "banglang@3": 372,
        "bench": 216,
        "birch": 372,
        "boulder": 108,
        "butterfly": 714,
        "cabbage": 216,
        "cairn": 432,
        "caladium": 120,
        "calathea": 60,
        "cone": 168,
        "corgi": 396,
        "crabapple": 372,
        "da": 372,
        "da@0": 168,
        "da@1": 168,
        "da@2": 372,
        "da@3": 372,
        "daisy": 240,
        "dao": 372,
        "dao@0": 168,
        "dao@1": 168,
        "dao@2": 372,
        "dao@3": 372,
        "datepalm": 216,
        "dua": 216,
        "dua@0": 168,
        "dua@1": 168,
        "dua@2": 216,
        "dua@3": 216,
        "feather": 504,
        "fern": 60,
        "fescue": 96,
        "fountain": 504,
        "geranium": 360,
        "heuchera": 180,
        "hydrangea": 240,
        "ironwood": 372,
        "katsura": 372,
        "lantern": 204,
        "lavender": 600,
        "mai": 372,
        "mai@0": 168,
        "mai@1": 168,
        "mai@2": 372,
        "mai@3": 372,
        "mespilus": 372,
        "monstera": 60,
        "paperbark": 372,
        "phuong": 372,
        "phuong@0": 168,
        "phuong@1": 168,
        "phuong@2": 372,
        "phuong@3": 372,
        "poker": 156,
        "retriever": 396,
        "rocks": 324,
        "rowan": 372,
        "rudbeckia": 180,
        "salvia": 108,
        "scotspine": 180,
        "screwpine": 216,
        "sedum": 156,
        "shorthair": 396,
        "songbird": 774,
        "strelitzia": 90,
        "thong": 180,
        "thong@0": 168,
        "thong@1": 168,
        "thong@2": 180,
        "thong@3": 180,
        "tre": 630,
        "tre@0": 168,
        "tre@1": 168,
        "tre@2": 630,
        "tre@3": 630,
        "verbena": 120,
        "yarrow": 156,
      }
    `)
  })
})

describe('leaf cards', () => {
  const card = (o: { raw?: boolean; root?: number; flutter?: number }) => {
    const sink = new Sink()
    sink.card({
      at: new Vector3(),
      up: new Vector3(0, 1, 0),
      side: new Vector3(1, 0, 0),
      width: 1,
      height: 1,
      shape: 'lance',
      color: new Color('#334711'),
      normal: new Vector3(0, 1, 0),
      ...o,
    })
    const g = sink.geometry()
    const [pos, col, flt] = ['position', 'color', 'flutter'].map((a) => g.getAttribute(a))
    return Array.from({ length: pos.count }, (_, i) => ({
      top: pos.getY(i) > 0.5,
      color: new Color(col.getX(i), col.getY(i), col.getZ(i)),
      flutter: flt.getX(i),
    }))
  }

  const OLIVE = new Color('#334711')
  const same = (a: Color, b: Color) => {
    expect(a.r).toBeCloseTo(b.r, 6)
    expect(a.g).toBeCloseTo(b.g, 6)
    expect(a.b).toBeCloseTo(b.b, 6)
  }

  it('keeps a raw colour exactly', () => {
    for (const v of card({ raw: true })) same(v.color, OLIVE)
  })

  it('darkens the root of a card', () => {
    const vs = card({ raw: true, root: 0.52 })
    for (const v of vs.filter((v) => !v.top)) same(v.color, OLIVE.clone().multiplyScalar(0.52))
    for (const v of vs.filter((v) => v.top)) same(v.color, OLIVE)
  })

  it('flutters at the top corners only', () => {
    const vs = card({ flutter: 0.3 })
    for (const v of vs) expect(v.flutter).toBeCloseTo(v.top ? 0.3 : 0)
  })

  it('keeps a lawn spray low', () => {
    const box = new Box3().setFromBufferAttribute(fieldSpray().getAttribute('position') as never)
    expect(box.max.y).toBeLessThanOrEqual(0.2)
  })

  it('draws a lawn spray as one tuft card, dark at the root and fluttering at the tip', () => {
    const g = fieldSpray()
    const [pos, nor, col, uvs, flt] = ['position', 'normal', 'color', 'uv', 'flutter'].map((a) =>
      g.getAttribute(a),
    )
    expect(pos.count).toBe(6)
    const r = RECTS.tuft
    for (let i = 0; i < pos.count; i++) {
      const top = pos.getY(i) > 0.1
      expect(nor.getY(i)).toBeGreaterThan(0.8)
      expect(nor.getY(i)).toBeLessThan(0.95)
      expect(col.getX(i)).toBeCloseTo(top ? 1 : 0.52, 6)
      expect(flt.getX(i) > 0).toBe(top)
      const [x, y] = [uvs.getX(i) * ATLAS.width, (1 - uvs.getY(i)) * ATLAS.height]
      expect(x).toBeGreaterThanOrEqual(r.x - 1e-3)
      expect(x).toBeLessThanOrEqual(r.x + r.w + 1e-3)
      expect(y).toBeGreaterThanOrEqual(r.y - 1e-3)
      expect(y).toBeLessThanOrEqual(r.y + r.h + 1e-3)
    }
  })
})

describe('broadleaf trees', () => {
  const BROADLEAF = Object.keys(TREE_STYLES) as (keyof typeof TREE_STYLES)[]
  const TIMER = ['phuong', 'mai', 'dao', 'banglang', 'da'] as const
  const w = uv('white')
  const hsl = (c: Color) => c.getHSL({ h: 0, s: 0, l: 0 }, SRGBColorSpace)

  type Card = {
    shape: Shape | undefined
    base: Vector3
    centre: Vector3
    corners: Vector3[]
    normal: Vector3
    foot: Color
    tip: Color
    flutter: number[]
  }
  // Walks a tree's vertices: solids come in triangles on the white patch, cards in runs of six
  // (bottom-left, bottom-right, top-right, bottom-left, top-right, top-left).
  function parts(g: BufferGeometry) {
    const [pos, col, uvs, flt, nor] = ['position', 'color', 'uv', 'flutter', 'normal'].map((a) =>
      g.getAttribute(a),
    )
    const bark: Vector3[] = []
    const cards: Card[] = []
    const colour = (i: number) => new Color(col.getX(i), col.getY(i), col.getZ(i))
    for (let i = 0; i < pos.count; ) {
      if (uvs.getX(i) === w.u0 && uvs.getY(i) === w.v0) {
        for (let k = i; k < i + 3; k++) bark.push(new Vector3().fromBufferAttribute(pos, k))
        i += 3
        continue
      }
      const [u, v] = [(uvs.getX(i) + uvs.getX(i + 2)) / 2, (uvs.getY(i) + uvs.getY(i + 2)) / 2]
      const [x, y] = [u * ATLAS.width, (1 - v) * ATLAS.height]
      const shape = (Object.keys(RECTS) as Shape[]).find((s) => {
        const r = RECTS[s]
        return x > r.x && x < r.x + r.w && y > r.y && y < r.y + r.h
      })
      cards.push({
        shape,
        base: new Vector3()
          .fromBufferAttribute(pos, i)
          .add(new Vector3().fromBufferAttribute(pos, i + 1))
          .multiplyScalar(0.5),
        centre: new Vector3()
          .fromBufferAttribute(pos, i)
          .add(new Vector3().fromBufferAttribute(pos, i + 2))
          .multiplyScalar(0.5),
        corners: [i, i + 1, i + 2, i + 5].map((k) => new Vector3().fromBufferAttribute(pos, k)),
        normal: new Vector3().fromBufferAttribute(nor, i),
        foot: colour(i),
        tip: colour(i + 2),
        flutter: [0, 1, 2, 3, 4, 5].map((k) => flt.getX(i + k)),
      })
      i += 6
    }
    return { bark, cards }
  }
  const centred = (c: Card) => !!c.shape && CENTRED.includes(c.shape)
  // A geometry's pieces in order: 'bark' for each bark triangle, a card's base for each card.
  function walk(g: BufferGeometry) {
    const [pos, uvs] = ['position', 'uv'].map((a) => g.getAttribute(a))
    const seq: ('bark' | Vector3)[] = []
    for (let i = 0; i < pos.count; ) {
      if (uvs.getX(i) === w.u0 && uvs.getY(i) === w.v0) {
        seq.push('bark')
        i += 3
        continue
      }
      seq.push(
        new Vector3()
          .fromBufferAttribute(pos, i)
          .add(new Vector3().fromBufferAttribute(pos, i + 1))
          .multiplyScalar(0.5),
      )
      i += 6
    }
    return seq
  }
  const leaves = (cards: Card[]) => cards.filter((c) => !centred(c))

  // tree() grows its clumps from their own random stream, after the branches.
  const clumpsOf = (id: keyof typeof TREE_STYLES, d: number, v = 0) =>
    crownClumps(TREE_STYLES[id], grown(id, d, v).branches, mulberry32(5000 + v * 97 + d))
  // How far out a point lies in a clump, in clump radii: 1 is on its shell.
  const depth = (c: Clump, p: Vector3) => {
    const q = p.clone().sub(c.centre)
    q.y /= c.squash
    return q.length() / c.radius
  }
  // Where a card hangs from its node: a leaf's base, a blossom's middle.
  const anchor = (c: Card) => (centred(c) ? c.centre : c.base)
  // tree() lists its leaf nodes clump by clump (6 per clump at level 2; from level 3, three per
  // twig on each branch's two outer pieces) and hangs card i on node i, wrapping round.
  const crown = (id: keyof typeof TREE_STYLES, d: number, v = 0) => {
    const clumps = clumpsOf(id, d, v)
    const perClump = d === 2 ? 6 : 2 * at(d, TWIGS) * 3
    return parts(model(id, d, v)).cards.map((c, i) => {
      const clump = clumps[Math.floor((i % (clumps.length * perClump)) / perClump)]
      return { card: c, clump, depth: depth(clump, anchor(c)) }
    })
  }

  it.each(BROADLEAF)('keeps every %s card in a clump at level 2', (id) => {
    for (const v of [0, 1, 2, 3])
      for (const c of crown(id, 2, v)) expect(c.depth).toBeLessThanOrEqual(1.2)
  })

  it('keeps branch lengths as they were when the peak is at 0.38', () => {
    for (const id of BROADLEAF) {
      const style = { ...TREE_STYLES[id], peak: undefined as number | undefined }
      const lengths = (s: typeof style) => {
        const rand = mulberry32(1003)
        return branches(s, trunkSpine(s, 3, rand), rand).map((b) => b.pieces[2].to.toArray())
      }
      expect(lengths({ ...style, peak: 0.38 })).toEqual(lengths(style))
    }
  })

  it.each(BROADLEAF.flatMap((id) => [3, 4, 5].map((d) => [id, d] as const)))(
    'gathers %s leaves on the outside of their clumps at level %i',
    (id, d) => {
      for (const v of [0, 1, 2, 3]) {
        const cs = crown(id, d, v)
        for (const c of cs) expect(c.depth).toBeLessThanOrEqual(1.2)
        const ls = cs.filter((c) => !centred(c.card))
        if (d !== 3) continue
        expect(ls.filter((c) => c.depth >= 0.5).length).toBeGreaterThanOrEqual(ls.length * 0.7)
        const out = ls.filter(
          (c) => c.card.normal.dot(anchor(c.card).clone().sub(c.clump.centre)) > 0,
        )
        expect(out.length).toBeGreaterThanOrEqual(ls.length * 0.9)
      }
    },
  )

  // A crown's width and height: the extent of its leaf cards.
  const extent = (id: keyof typeof TREE_STYLES, v: number) => {
    const ls = leaves(parts(model(id, 3, v)).cards)
    const ys = ls.map((c) => c.centre.y)
    const [low, high] = [Math.min(...ys), Math.max(...ys)]
    const width = (cs: Card[]) => {
      let most = 0
      for (const a of cs)
        for (const b of cs)
          most = Math.max(most, Math.hypot(a.centre.x - b.centre.x, a.centre.z - b.centre.z))
      return most
    }
    const band = (from: number, to: number) =>
      ls.filter(
        (c) => c.centre.y >= low + (high - low) * from && c.centre.y <= low + (high - low) * to,
      )
    return {
      width: width(ls),
      height: high - low,
      band: (f: number, t: number) => width(band(f, t)),
    }
  }
  const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length
  const ratio = (id: keyof typeof TREE_STYLES) =>
    mean(
      [0, 1, 2, 3].map((v) => {
        const e = extent(id, v)
        return e.width / e.height
      }),
    )

  it('gives each broadleaf species its own crown shape', () => {
    expect(ratio('phuong')).toBeGreaterThanOrEqual(2)
    expect(ratio('da')).toBeGreaterThanOrEqual(1.5)
    expect(ratio('banglang')).toBeLessThanOrEqual(1)
    for (const id of ['mai', 'dao'] as const) {
      expect(ratio(id)).toBeGreaterThanOrEqual(1)
      expect(ratio(id)).toBeLessThanOrEqual(1.6)
    }
  })

  it('flattens the top of a Phượng and widens a Đào toward its top', () => {
    for (const v of [0, 1, 2, 3]) {
      const p = extent('phuong', v)
      expect(p.band(0.8, 1)).toBeGreaterThanOrEqual(p.width * 0.6)
      const d = extent('dao', v)
      expect(d.band(0.5, 1)).toBeGreaterThan(d.band(0, 0.5))
    }
  })

  it.each([2, 3, 4, 5])('arches every Tre cane out from a tight base at level %i', (d) => {
    for (const v of [0, 1, 2, 3])
      for (const cane of bambooCanes(d, v)) {
        const [foot, tip] = [cane(0), cane(1)]
        const out = (p: Vector3) => Math.hypot(p.x, p.z)
        expect(out(foot)).toBeLessThanOrEqual(0.35)
        expect(out(tip) - out(foot)).toBeGreaterThanOrEqual(0.8)
      }
  })

  it.each([2, 3, 4, 5])('hangs only bamboo leaves on a Tre at level %i', (d) => {
    expect([...shapesUsedBy(model('tre', d))].filter((s) => s !== 'white')).toEqual(['bamboo'])
  })

  it('hangs Tre leaves high up, each from a branchlet or cane', () => {
    for (const v of [0, 1, 2, 3]) {
      const g = model('tre', 3, v)
      const { bark, cards } = parts(g)
      const top = new Box3().setFromBufferAttribute(g.getAttribute('position') as never).max.y
      const tris = Array.from(
        { length: bark.length / 3 },
        (_, k) => new Triangle(bark[3 * k], bark[3 * k + 1], bark[3 * k + 2]),
      )
      const q = new Vector3()
      const onBark = (p: Vector3) =>
        tris.some((t) => t.closestPointToPoint(p, q).distanceTo(p) <= 0.05)
      expect(cards.filter((c) => c.base.y > top / 3).length).toBeGreaterThanOrEqual(
        cards.length * 0.9,
      )
      for (const c of cards) expect(onBark(c.base)).toBe(true)
    }
  })

  const palmlets = (v: number) => {
    const cards = parts(model('dua', 3, v)).cards
    expect(cards.every((c) => c.shape === 'palmlet')).toBe(true)
    return cards
  }

  it('lines both sides of every Dừa frond with leaflets', () => {
    for (const v of [0, 1, 2, 3]) {
      const cards = palmlets(v)
      expect(cards.length).toBeGreaterThanOrEqual(190)
      expect(cards.length % 2).toBe(0)
      // Each stretch of frond hangs a pair of cards from one point, one to either side.
      for (let k = 0; k < cards.length; k += 2) {
        const [a, b] = [cards[k], cards[k + 1]]
        expect(a.base.distanceTo(b.base)).toBeLessThan(1e-6)
        const [da, db] = [
          a.centre.clone().sub(a.base).setY(0),
          b.centre.clone().sub(b.base).setY(0),
        ]
        expect(da.dot(db)).toBeLessThan(0)
      }
    }
  })

  it('tiers Dừa fronds above and below the top of its trunk, with dead ones hanging low', () => {
    for (const v of [0, 1, 2, 3]) {
      const top = palmTrunk(3, v)(1).y
      const cards = palmlets(v)
      const hue = (c: Card) => hsl(c.tip).h * 360
      const dead = cards.filter((c) => hue(c) >= 25 && hue(c) <= 45)
      const green = cards.filter((c) => hue(c) > 60)
      expect(green.length + dead.length).toBe(cards.length)
      expect(green.some((c) => c.corners.some((p) => p.y >= top + 0.3))).toBe(true)
      expect(green.some((c) => c.centre.y <= top - 1)).toBe(true)
      expect(dead.length / (2 * at(3, [0, 5, 6, 7, 8]))).toBeGreaterThanOrEqual(2)
      for (const c of dead) for (const p of c.corners) expect(p.y).toBeLessThan(top)
    }
  })

  it('gives Mai the smallest clumps', () => {
    const size = (id: keyof typeof TREE_STYLES) =>
      mean([0, 1, 2, 3].flatMap((v) => clumpsOf(id, 3, v).map((c) => c.radius)))
    for (const id of TIMER.filter((x) => x !== 'mai')) expect(size('mai')).toBeLessThan(size(id))
  })

  it('gives a Phượng at level 4 deep green leaves', () => {
    const ls = leaves(parts(model('phuong', 4)).cards).flatMap((c) => [hsl(c.foot), hsl(c.tip)])
    expect(ls.some((c) => c.l < 0.45)).toBe(true)
    for (const c of ls) {
      expect(c.h * 360).toBeGreaterThan(50)
      expect(c.h * 360).toBeLessThan(150)
    }
  })

  it.each([
    ['phuong', 5, 30], // red-orange
    ['mai', 40, 60], // gold
    ['dao', -30, 10], // pink, either side of red
    ['banglang', 255, 290], // purple
  ] as const)('keeps %s blossoms in their hue at level 5', (id, lo, hi) => {
    const blooms = parts(model(id, 5)).cards.filter((c) => c.shape === 'blossom')
    expect(blooms.length).toBeGreaterThan(0)
    for (const c of blooms) {
      const h = hsl(c.tip).h * 360
      const hue = h > 180 && lo < 0 ? h - 360 : h
      expect(hue).toBeGreaterThanOrEqual(lo)
      expect(hue).toBeLessThanOrEqual(hi)
    }
  })

  const levels = <K extends keyof typeof TREE_STYLES>(
    from: number,
    ids: readonly K[] = BROADLEAF as K[],
  ) => ids.flatMap((id) => [2, 3, 4, 5].filter((d) => d >= from).map((d) => [id, d] as const))

  // Trees on several stems from the ground flare roots at every foot, filling the circle.
  const oneFoot = BROADLEAF.filter((id) => !TREE_STYLES[id].stems || TREE_STYLES[id].forkAt)
  it.each(levels(2, oneFoot))('flares %s roots along the ground at level %i', (id, d) => {
    const R = TREE_STYLES[id].trunkRadius
    const bearings = parts(model(id, d))
      .bark.filter((p) => p.y < 0.06 && Math.hypot(p.x, p.z) > 1.5 * R)
      .map((p) => Math.atan2(p.z, p.x))
      .sort((a, b) => a - b)
    // Count groups of bearings at least 45° apart, wrapping round the circle.
    const gaps = bearings.map((b, i) =>
      i ? b - bearings[i - 1] : b + Math.PI * 2 - bearings[bearings.length - 1],
    )
    expect(gaps.filter((g) => g >= Math.PI / 4).length).toBeGreaterThanOrEqual(4)
  })

  // tree() seeds its random this way and reads each stem's spine, then its branches.
  const grown = (id: keyof typeof TREE_STYLES, d: number, v = 0) => {
    const t = stems(TREE_STYLES[id], d, v, mulberry32(1000 + v * 97 + d))
    return { spine: t.stems[0].spine, branches: t.stems.flatMap((st) => st.limbs) }
  }
  // Each spine point's offset from the straight line between the trunk's ends.
  const offsets = (points: Vector3[]) => {
    const [a, b] = [points[0], points[points.length - 1]]
    const line = b.clone().sub(a).normalize()
    return points.map((p) => {
      const q = p.clone().sub(a)
      return q.sub(line.clone().multiplyScalar(q.dot(line)))
    })
  }

  it.each(levels(2, TIMER))('tapers the %s trunk from a thick base at level %i', (id, d) => {
    for (const v of [0, 1, 2, 3]) {
      const { radii, firstBranch } = grown(id, d, v).spine
      expect(radii[0] / radii[firstBranch]).toBeGreaterThanOrEqual(1.6)
      expect(radii[radii.length - 2] / radii[0]).toBeLessThan(0.2)
    }
  })

  it.each(levels(2, TIMER))('wobbles and bends the %s trunk gently at level %i', (id, d) => {
    const { height, trunkRadius } = TREE_STYLES[id]
    for (const v of [0, 1, 2, 3]) {
      const { points } = grown(id, d, v).spine
      expect(points.length - 1).toBeGreaterThanOrEqual(7)
      expect(points[0].x).toBe(0)
      expect(points[0].z).toBe(0)
      expect(points[0].y).toBeGreaterThanOrEqual(trunkRadius * 0.2)
      expect(points[points.length - 1].distanceTo(points[0])).toBeCloseTo(height, 6)
      const most = Math.max(...offsets(points).map((o) => o.length()))
      expect(most / height).toBeGreaterThanOrEqual(0.02)
      expect(most / height).toBeLessThanOrEqual(0.15)
    }
  })

  it.each(levels(2, TIMER))('bends neighbouring %s trunks different ways at level %i', (id, d) => {
    const bearings = [0, 1, 2, 3].map((v) => {
      const o = offsets(grown(id, d, v).spine.points)
      const far = o.reduce((m, p) => (p.length() > m.length() ? p : m))
      return Math.atan2(far.z, far.x)
    })
    const apart = (a: number, b: number) => {
      const g = Math.abs(a - b) % (2 * Math.PI)
      return Math.min(g, 2 * Math.PI - g)
    }
    expect(bearings.some((a) => bearings.some((b) => apart(a, b) > Math.PI / 6))).toBe(true)
  })

  it.each(levels(2, TIMER))('spirals the %s branches up the trunk at level %i', (id, d) => {
    for (const v of [0, 1, 2, 3]) {
      const { spine, branches: bs } = grown(id, d, v)
      const base = spine.points[0].y
      expect(bs.length).toBeGreaterThanOrEqual(4)
      for (const b of bs) {
        expect(b.pieces).toHaveLength(3)
        expect(b.pieces[0].from.y - base).toBeGreaterThanOrEqual(
          TREE_STYLES[id].height * 0.3 - 1e-9,
        )
      }
      for (let i = 1; i < bs.length; i++) {
        const g = Math.abs(bs[i].angle - bs[i - 1].angle) % (2 * Math.PI)
        expect(Math.min(g, 2 * Math.PI - g)).toBeGreaterThanOrEqual(Math.PI / 2)
      }
    }
  })

  it('spreads Phượng and Đa wider for their height than Mai, Đào and Bằng lăng', () => {
    const shape = (id: string) => {
      let sum = 0
      for (const v of [0, 1, 2, 3]) {
        const g = model(id, 3, v)
        const [pos, uvs] = ['position', 'uv'].map((a) => g.getAttribute(a))
        const box = new Box3()
        for (let i = 0; i < pos.count; i++)
          if (uvs.getX(i) !== w.u0 || uvs.getY(i) !== w.v0)
            box.expandByPoint(new Vector3().fromBufferAttribute(pos, i))
        const size = box.getSize(new Vector3())
        sum += (size.x + size.z) / 2 / size.y
      }
      return sum / 4
    }
    const narrow = Math.max(shape('mai'), shape('dao'), shape('banglang'))
    expect(shape('phuong')).toBeGreaterThan(narrow)
    expect(shape('da')).toBeGreaterThan(narrow)
  })

  it.each(levels(2, TIMER))('keeps the timer %s inside its footprint at level %i', (id, d) => {
    for (const stage of [2, 3]) {
      const box = new Box3().setFromBufferAttribute(
        treeModel(id, stage, d).getAttribute('position') as never,
      )
      const { radius, height } = FOOTPRINT[id]
      expect(box.min.y).toBeGreaterThanOrEqual(-0.01)
      expect(box.max.y).toBeLessThanOrEqual(height)
      for (const c of [box.min.x, box.max.x, box.min.z, box.max.z])
        expect(Math.abs(c)).toBeLessThanOrEqual(radius)
    }
  })

  it.each(levels(2, TIMER))(
    'draws %s bark dark brown, raw, not clamped into the band, at level %i',
    (id, d) => {
      const g = model(id, d)
      const [col, uvs] = ['color', 'uv'].map((a) => g.getAttribute(a))
      const bark: { h: number; l: number }[] = []
      for (let i = 0; i < col.count; i++)
        if (uvs.getX(i) === w.u0 && uvs.getY(i) === w.v0)
          bark.push(hsl(new Color(col.getX(i), col.getY(i), col.getZ(i))))
      expect(bark.filter((c) => c.l < 0.45).length).toBeGreaterThan(bark.length / 2)
      for (const c of bark) {
        expect(c.h * 360).toBeGreaterThanOrEqual(15)
        expect(c.h * 360).toBeLessThanOrEqual(45)
      }
    },
  )

  it.each(levels(3))('hangs every %s leaf spray from a twig or branch at level %i', (id, d) => {
    // Without baked shade: the foot-to-tip gradient is the leaf's own.
    const { bark, cards } = parts(model(id, d, 0, false))
    const STEP = 0.08
    const key = (p: Vector3) => [p.x, p.y, p.z].map((c) => Math.floor(c / STEP))
    const grid = new Map<string, Vector3[]>()
    for (const p of bark) {
      const k = key(p).join()
      grid.set(k, [...(grid.get(k) ?? []), p])
    }
    const near = (p: Vector3) => {
      const [x, y, z] = key(p)
      for (let i = -1; i <= 1; i++)
        for (let j = -1; j <= 1; j++)
          for (let k = -1; k <= 1; k++)
            if (grid.get([x + i, y + j, z + k].join())?.some((b) => b.distanceTo(p) <= STEP))
              return true
      return false
    }
    const sprays = leaves(cards)
    expect(sprays.length).toBeGreaterThan(0)
    for (const c of sprays) {
      expect(near(c.base)).toBe(true)
      expect(hsl(c.foot).l).toBeLessThan(hsl(c.tip).l)
    }
  })

  describe('pines', () => {
    const PINES = { thong: THONG, scotspine: SCOTS_PINE }
    const both = (Object.keys(PINES) as (keyof typeof PINES)[]).flatMap((id) =>
      [2, 3, 4, 5].flatMap((d) => [0, 1, 2, 3].map((v) => [id, d, v] as const)),
    )
    const needleCards = (g: BufferGeometry) => parts(g).cards.filter((c) => c.shape === 'needles')
    const topOf = (g: BufferGeometry) =>
      new Box3().setFromBufferAttribute(g.getAttribute('position') as never).max.y
    const out = (p: Vector3) => Math.hypot(p.x, p.z)
    // How far a band of needles, by share of the tree's height, reaches from the trunk.
    const reach = (g: BufferGeometry, from: number, to: number) => {
      const top = topOf(g)
      return Math.max(
        0,
        ...needleCards(g)
          .flatMap((c) => c.corners)
          .filter((p) => p.y >= from * top && p.y < to * top)
          .map(out),
      )
    }

    it.each(both)('stands a %s on a straight trunk (level %i, shape %i)', (id, d, v) => {
      const { height, axis } = coniferTrunk(PINES[id], d, v)
      expect(out(axis(height))).toBeLessThan(0.2)
    })

    it.each(both)('keeps the lower trunk of a %s bare (level %i, shape %i)', (id, d, v) => {
      const g = model(id, d, v)
      const low = Math.min(...needleCards(g).flatMap((c) => c.corners.map((p) => p.y)))
      expect(low / topOf(g)).toBeGreaterThanOrEqual(id === 'thong' ? 0.2 : 0.4)
    })

    it.each(both)('lays %s needles in flat shelves (level %i, shape %i)', (id, d, v) => {
      // A shelf's cards come in one run between pieces of bark; the top run also holds the leader's.
      const runs: Vector3[][] = [[]]
      for (const c of walk(model(id, d, v)))
        if (c === 'bark') runs.push([])
        else runs[runs.length - 1].push(c)
      const shelves = runs.filter((r) => r.length > 0).slice(0, -1)
      expect(shelves.length).toBeGreaterThan(3)
      for (const bases of shelves) {
        const ys = bases.map((b) => b.y)
        const spread = Math.max(
          ...bases.flatMap((a) => bases.map((b) => Math.hypot(a.x - b.x, a.z - b.z))),
        )
        expect(Math.max(...ys) - Math.min(...ys)).toBeLessThan(0.4 * spread)
      }
    })

    it.each([2, 3, 4, 5])('grows Thông as a cone at level %i', (d) => {
      for (const v of [0, 1, 2, 3]) {
        const g = model('thong', d, v)
        const [lower, upper, top] = [reach(g, 0, 0.5), reach(g, 0.5, 0.75), reach(g, 0.75, 1.01)]
        expect(lower).toBeGreaterThan(upper)
        expect(top).toBeLessThanOrEqual(0.85 * lower)
      }
    })

    it.each([2, 3, 4, 5])('rounds the Scots pine crown at level %i', (d) => {
      for (const v of [0, 1, 2, 3]) {
        const g = model('scotspine', d, v)
        expect(reach(g, 0.75, 1.01)).toBeGreaterThanOrEqual(0.8 * reach(g, 0, 1.01))
      }
    })

    it('turns the Scots pine trunk orange high up', () => {
      const g = model('scotspine', 3)
      const top = topOf(g)
      const [pos, col, uvs] = ['position', 'color', 'uv'].map((a) => g.getAttribute(a))
      const [high, low]: { h: number; l: number }[][] = [[], []]
      for (let i = 0; i < pos.count; i++) {
        if (uvs.getX(i) !== w.u0 || uvs.getY(i) !== w.v0) continue
        const c = hsl(new Color(col.getX(i), col.getY(i), col.getZ(i)))
        if (pos.getY(i) > 0.6 * top) high.push(c)
        if (pos.getY(i) < 0.3 * top) low.push(c)
      }
      const orange = high.filter((c) => c.h * 360 >= 15 && c.h * 360 <= 35)
      expect(orange.length).toBeGreaterThan(high.length / 2)
      expect(mean(low.map((c) => c.l))).toBeLessThan(mean(high.map((c) => c.l)))
    })
  })

  describe('garden trees', () => {
    const trunks = (id: keyof typeof TREE_STYLES, d: number, v: number) =>
      stems(TREE_STYLES[id], d, v, mulberry32(1000 + v * 97 + d))
    const end = (st: { spine: { points: Vector3[] } }, k: number) =>
      st.spine.points[k < 0 ? st.spine.points.length + k : k]

    it.each(levels(2, ['mespilus', 'ironwood']))(
      'raises a %s on at least three stems from the ground at level %i',
      (id, d) => {
        for (const v of [0, 1, 2, 3]) {
          const t = trunks(id, d, v)
          expect(t.fork).toBe(0)
          expect(t.stems.length).toBeGreaterThanOrEqual(3)
          for (const st of t.stems) expect(end(st, 0).y).toBeLessThan(0.3)
        }
      },
    )

    it.each(levels(2, ['paperbark', 'crabapple']))(
      'forks a %s from one trunk below 1 m at level %i',
      (id, d) => {
        for (const v of [0, 1, 2, 3]) {
          const t = trunks(id, d, v)
          expect(t.fork).toBeGreaterThan(0)
          expect(t.fork).toBeLessThan(1)
          expect(t.stems.length).toBeGreaterThanOrEqual(2)
        }
      },
    )

    it.each(levels(2, ['birch', 'katsura', 'rowan']))(
      'grows a %s on one near-straight trunk at level %i',
      (id, d) => {
        for (const v of [0, 1, 2, 3]) {
          const t = trunks(id, d, v)
          expect(t.stems).toHaveLength(1)
          const [foot, top] = [end(t.stems[0], 0), end(t.stems[0], -1)]
          expect(Math.hypot(top.x - foot.x, top.z - foot.z)).toBeLessThan(0.35)
        }
      },
    )

    it.each(['mespilus', 'ironwood', 'paperbark', 'crabapple'] as const)(
      'varies the stems of a %s across its four shapes',
      (id) => {
        const forms = [0, 1, 2, 3].map((v) => {
          const t = trunks(id, 3, v)
          return `${t.stems.length}@${t.fork.toFixed(2)}`
        })
        expect(new Set(forms).size).toBeGreaterThan(1)
      },
    )

    // Without baked shade: bark colour is checked as authored, as the band is before lighting.
    const barkColours = (id: string) => {
      const g = model(id, 3, 0, false)
      const [col, uvs] = ['color', 'uv'].map((a) => g.getAttribute(a))
      const out: { h: number; s: number; l: number }[] = []
      for (let i = 0; i < col.count; i++)
        if (uvs.getX(i) === w.u0 && uvs.getY(i) === w.v0)
          out.push(
            new Color(col.getX(i), col.getY(i), col.getZ(i)).getHSL(
              { h: 0, s: 0, l: 0 },
              SRGBColorSpace,
            ),
          )
      return out
    }

    it('draws birch bark white and Paperbark maple bark cinnamon red', () => {
      const birch = barkColours('birch')
      expect(birch.filter((c) => c.l >= 0.75).length).toBeGreaterThan(birch.length / 2)
      const maple = barkColours('paperbark')
      const red = maple.filter((c) => c.h * 360 >= 5 && c.h * 360 <= 25 && c.s >= 0.4)
      expect(red.length).toBeGreaterThan(maple.length / 2)
    })

    it.each([
      ['mespilus', 'blossom'],
      ['rowan', 'floret'],
      ['crabapple', 'blossom'],
    ] as const)('flowers a %s at level 5', (id, shape) => {
      const blooms = parts(model(id, 5)).cards.filter((c) => c.shape === shape)
      expect(blooms.length).toBeGreaterThan(0)
      for (const c of blooms) {
        const { h, l } = hsl(c.tip)
        if (id === 'crabapple') expect(h * 360 >= 330 || h * 360 <= 10).toBe(true)
        else expect(l).toBeGreaterThanOrEqual(0.85)
      }
    })
  })

  // A fingerprint of every vertex position and colour, so any drift in a tree shows. Built
  // without baked shade, which the 'baked shade' tests cover.
  const fingerprint = (g: BufferGeometry) => {
    let h = 2166136261
    for (const name of ['position', 'color'])
      for (const b of new Uint8Array((g.getAttribute(name).array as Float32Array).slice().buffer))
        h = Math.imul(h ^ b, 16777619) >>> 0
    return h.toString(16)
  }

  it('builds the five timer broadleaf trees exactly as before', () => {
    const ids = ['phuong', 'mai', 'dao', 'banglang', 'da'] as const
    const prints = Object.fromEntries(
      ids.flatMap((id) =>
        [2, 3, 4, 5].flatMap((d) =>
          [0, 1, 2, 3].map((v) => [
            `${id}@${d}.${v}`,
            fingerprint(tree(TREE_STYLES[id], d, v, false)),
          ]),
        ),
      ),
    )
    expect(prints).toMatchInlineSnapshot(`
      {
        "banglang@2.0": "2c3d2099",
        "banglang@2.1": "8fdccae2",
        "banglang@2.2": "7b70e2b7",
        "banglang@2.3": "dabb99d6",
        "banglang@3.0": "a2a211c6",
        "banglang@3.1": "3b05a49a",
        "banglang@3.2": "f957de99",
        "banglang@3.3": "5122aa86",
        "banglang@4.0": "6c804f0a",
        "banglang@4.1": "5a0f71de",
        "banglang@4.2": "5819efdd",
        "banglang@4.3": "45c078f8",
        "banglang@5.0": "7657b04a",
        "banglang@5.1": "25832b48",
        "banglang@5.2": "c5b3f4cc",
        "banglang@5.3": "bd297875",
        "da@2.0": "7e5f229e",
        "da@2.1": "41039d38",
        "da@2.2": "4cb46868",
        "da@2.3": "ba547279",
        "da@3.0": "e189fa37",
        "da@3.1": "f5a015a6",
        "da@3.2": "4de1e4e2",
        "da@3.3": "e945ef6b",
        "da@4.0": "7e3ede43",
        "da@4.1": "4e345d71",
        "da@4.2": "8c3780ba",
        "da@4.3": "f04f8c7e",
        "da@5.0": "74052404",
        "da@5.1": "cfa4ca18",
        "da@5.2": "260f06d3",
        "da@5.3": "2f3ef753",
        "dao@2.0": "4554a430",
        "dao@2.1": "44db4cf3",
        "dao@2.2": "1f2ab46d",
        "dao@2.3": "d29915dc",
        "dao@3.0": "28195411",
        "dao@3.1": "66958da5",
        "dao@3.2": "d744cb03",
        "dao@3.3": "741e34dc",
        "dao@4.0": "69366de3",
        "dao@4.1": "86017fa4",
        "dao@4.2": "80730904",
        "dao@4.3": "c8f4775c",
        "dao@5.0": "8f39c389",
        "dao@5.1": "c9e2352d",
        "dao@5.2": "a9fe03aa",
        "dao@5.3": "384909c0",
        "mai@2.0": "83038559",
        "mai@2.1": "ab35ce85",
        "mai@2.2": "b94d1867",
        "mai@2.3": "bbaebfcd",
        "mai@3.0": "8eb7378b",
        "mai@3.1": "2b886817",
        "mai@3.2": "5aa454d3",
        "mai@3.3": "5398cdf0",
        "mai@4.0": "262a344f",
        "mai@4.1": "225ae6ae",
        "mai@4.2": "24ba50f6",
        "mai@4.3": "76abc4eb",
        "mai@5.0": "f609512a",
        "mai@5.1": "13a7fb39",
        "mai@5.2": "c00c14af",
        "mai@5.3": "fec8911f",
        "phuong@2.0": "73f26b20",
        "phuong@2.1": "45aba0f4",
        "phuong@2.2": "7796029a",
        "phuong@2.3": "a1fd470b",
        "phuong@3.0": "33499e8b",
        "phuong@3.1": "92c5c83f",
        "phuong@3.2": "35849d90",
        "phuong@3.3": "454f1395",
        "phuong@4.0": "60327e9a",
        "phuong@4.1": "da4c32e3",
        "phuong@4.2": "f8e99d58",
        "phuong@4.3": "94aab86a",
        "phuong@5.0": "692a491d",
        "phuong@5.1": "8cc5e21",
        "phuong@5.2": "fe8bc480",
        "phuong@5.3": "914c02dd",
      }
    `)
  })

  // tree() reads its stems the way grown() reads its one spine.
  const trunksOf = (style: (typeof TREE_STYLES)[keyof typeof TREE_STYLES], d: number, v: number) =>
    stems(style, d, v, mulberry32(1000 + v * 97 + d))
  const foot = (st: { spine: { points: Vector3[] } }) => st.spine.points[0]
  const top = (st: { spine: { points: Vector3[] } }) => st.spine.points[st.spine.points.length - 1]

  it('grows several stems from the ground, apart from each other', () => {
    const style = { ...TREE_STYLES.mai, stems: [3, 3] as const }
    for (const d of [2, 3, 4, 5])
      for (const v of [0, 1, 2, 3]) {
        const t = trunksOf(style, d, v)
        expect(t.fork).toBe(0)
        expect(t.stems).toHaveLength(3)
        for (const [i, a] of t.stems.entries()) {
          expect(foot(a).y).toBeLessThan(0.3)
          for (const b of t.stems.slice(i + 1))
            expect(foot(a).distanceTo(foot(b))).toBeGreaterThan(0.1)
        }
        expect(tree(style, d, v).getAttribute('position').count).toBeGreaterThan(0)
      }
  })

  it('forks several stems from one short trunk below its fork height', () => {
    const style = { ...TREE_STYLES.mai, stems: [3, 3] as const, forkAt: [0.5, 0.8] as const }
    for (const d of [2, 3, 4, 5])
      for (const v of [0, 1, 2, 3]) {
        const t = trunksOf(style, d, v)
        expect(t.fork).toBeGreaterThanOrEqual(0.5)
        expect(t.fork).toBeLessThanOrEqual(0.8)
        expect(t.stems).toHaveLength(3)
        for (const st of t.stems) {
          expect(foot(st).y).toBeGreaterThanOrEqual(t.fork)
          expect(Math.hypot(foot(st).x, foot(st).z)).toBeLessThan(0.1)
        }
      }
  })

  it('runs a straight trunk with its top nearly over its foot', () => {
    const style = { ...TREE_STYLES.mai, height: 4.3, straight: 0.2 }
    for (const d of [2, 3, 4, 5])
      for (const v of [0, 1, 2, 3]) {
        const [st] = trunksOf(style, d, v).stems
        expect(Math.hypot(top(st).x - foot(st).x, top(st).z - foot(st).z)).toBeLessThan(0.35)
      }
  })

  describe('Canary Island date palm', () => {
    const footRadius = (id: string) =>
      Math.max(
        ...parts(model(id, 2))
          .bark.filter((p) => p.y < 0.3)
          .map((p) => Math.hypot(p.x, p.z)),
      )

    it('stands on a thick, straight trunk', () => {
      expect(footRadius('datepalm')).toBeGreaterThanOrEqual(1.5 * footRadius('dua'))
      for (const v of [0, 1, 2, 3]) {
        const trunk = palmTrunk(3, v, DATE_PALM)
        const [foot, top] = [trunk(0), trunk(1)]
        expect(Math.hypot(top.x - foot.x, top.z - foot.z)).toBeLessThan(0.15)
      }
    })

    it('holds at least 24 green fronds in a round crown around the trunk top', () => {
      for (const v of [0, 1, 2, 3]) {
        const top = palmTrunk(3, v, DATE_PALM)(1).y
        const cards = parts(model('datepalm', 3, v)).cards
        expect(cards.every((c) => c.shape === 'palmlet')).toBe(true)
        // Each frond hangs a pair of cards from each stretch along it.
        expect(cards.length / (2 * at(3, [0, 8, 10, 11, 13]))).toBeGreaterThanOrEqual(24)
        for (const c of cards) {
          expect(hsl(c.tip).h * 360).toBeGreaterThan(60)
          for (const p of c.corners) expect(Math.abs(p.y - top)).toBeLessThanOrEqual(1.5)
        }
      }
    })
  })

  describe('rosette trees', () => {
    const ROSETTES = { cabbage: CABBAGE_TREE, screwpine: SCREW_PINE }
    const ids = Object.keys(ROSETTES) as (keyof typeof ROSETTES)[]

    it.each(ids)('ends each %s branch in a tuft of long leaves at level 3', (id) => {
      for (const v of [0, 1, 2, 3]) {
        const plan = rosettePlan(ROSETTES[id], 3, v)
        expect(plan.tufts.length).toBeGreaterThanOrEqual(3)
        for (const tuft of plan.tufts) {
          expect(tuft.leaves.length).toBeGreaterThan(0)
          for (const leaf of tuft.leaves) {
            expect(leaf.len).toBeGreaterThanOrEqual(0.5)
            expect(leaf.base.distanceTo(tuft.tip)).toBeLessThanOrEqual(0.1)
          }
        }
        // Each leaf, green or dead, ends in one pointed tip card.
        const leaves = plan.tufts.reduce((n, t) => n + t.leaves.length + t.dead.length, 0)
        const tips = parts(model(id, 3, v)).cards.filter((c) => c.shape === 'petal')
        expect(tips).toHaveLength(leaves)
      }
    })

    it.each([3, 4, 5])('hangs dead brown leaves under every Cabbage tree tuft at level %i', (d) => {
      for (const v of [0, 1, 2, 3])
        for (const tuft of rosettePlan(CABBAGE_TREE, d, v).tufts) {
          expect(tuft.dead.length).toBeGreaterThan(0)
          for (const leaf of tuft.dead) {
            expect(leaf.out.y).toBeLessThan(-0.5)
            expect(leaf.base.y).toBeLessThanOrEqual(tuft.tip.y)
            const h = hsl(leaf.color).h * 360
            expect(h).toBeGreaterThanOrEqual(25)
            expect(h).toBeLessThanOrEqual(50)
          }
        }
    })

    it.each([2, 3, 4, 5])('props a Screw pine on stilt roots at level %i', (d) => {
      for (const v of [0, 1, 2, 3]) {
        const { stilts } = rosettePlan(SCREW_PINE, d, v)
        expect(stilts.length).toBeGreaterThanOrEqual(4)
        for (const { foot } of stilts) {
          expect(foot.y).toBeLessThanOrEqual(0.08) // the root's centre; its rim is on the ground
          expect(Math.hypot(foot.x, foot.z)).toBeGreaterThanOrEqual(0.3)
        }
      }
    })
  })

  it('builds Dừa exactly as before', () => {
    const prints = Object.fromEntries(
      [2, 3, 4, 5].flatMap((d) =>
        [0, 1, 2, 3].map((v) => [`dua@${d}.${v}`, fingerprint(model('dua', d, v, false))]),
      ),
    )
    expect(prints).toMatchInlineSnapshot(`
      {
        "dua@2.0": "e69ac296",
        "dua@2.1": "40cacc48",
        "dua@2.2": "b1e40f53",
        "dua@2.3": "8b8dc7d",
        "dua@3.0": "c1520fde",
        "dua@3.1": "50ab7347",
        "dua@3.2": "63326c80",
        "dua@3.3": "322ce823",
        "dua@4.0": "4e045fa4",
        "dua@4.1": "ed2accb",
        "dua@4.2": "f366e73c",
        "dua@4.3": "efd427b5",
        "dua@5.0": "f7f229de",
        "dua@5.1": "b5a91913",
        "dua@5.2": "82bf44d7",
        "dua@5.3": "99b9a78a",
      }
    `)
  })

  it('flutters a Phượng crown tip by tip, bases still', () => {
    const sprays = leaves(parts(model('phuong', 4)).cards)
    const tops = new Set(sprays.flatMap((c) => [c.flutter[2], c.flutter[4], c.flutter[5]]))
    expect(tops.size).toBeGreaterThan(1)
    for (const c of sprays)
      for (const f of [c.flutter[0], c.flutter[1], c.flutter[3]]) expect(f).toBe(0)
  })
})

describe('baked shade', () => {
  const SHADED = [...TREES, ...GARDEN, ...Object.keys(PLANTS)]
  const lightness = (g: BufferGeometry, i: number) => {
    const c = g.getAttribute('color')
    return new Color(c.getX(i), c.getY(i), c.getZ(i)).getHSL({ h: 0, s: 0, l: 0 }, SRGBColorSpace).l
  }
  const pair = (id: string, d = 3, v = 0) => [model(id, d, v), model(id, d, v, false)] as const

  const grounded = SHADED.filter((id) => {
    const p = model(id, 3, 0, false).getAttribute('position')
    for (let i = 0; i < p.count; i++) if (p.getY(i) < 0.05) return true
    return false
  })

  it.each(grounded)('darkens %s at the ground', (id) => {
    const [on, off] = pair(id)
    const p = on.getAttribute('position')
    for (let i = 0; i < p.count; i++)
      if (p.getY(i) < 0.05)
        expect(lightness(on, i) - 0.2).toBeLessThanOrEqual(0.7 * (lightness(off, i) - 0.2) + 1e-6)
  })

  it('reaches every tree and most plants at the ground', () => {
    expect(grounded).toEqual(expect.arrayContaining([...TREES, ...GARDEN]))
    expect(grounded.length).toBeGreaterThan(SHADED.length * 0.6)
  })

  const white = uv('white')
  const isBark = (g: BufferGeometry, i: number) => {
    const t = g.getAttribute('uv')
    return t.getX(i) === white.u0 && t.getY(i) === white.v0
  }
  const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length

  it.each(['thong', 'scotspine', 'tre', 'dua', 'datepalm', 'cabbage', 'screwpine'])(
    'darkens leaves deep inside %s more than outer ones',
    (id) => {
      const [on, off] = pair(id)
      const p = on.getAttribute('position')
      const leaves = Array.from({ length: p.count }, (_, i) => i).filter((i) => !isBark(on, i))
      const mid = new Vector3()
      for (const i of leaves) mid.add(new Vector3().fromBufferAttribute(p, i))
      mid.divideScalar(leaves.length)
      const high = leaves
        .filter((i) => p.getY(i) > 0.6)
        .map((i) => ({ d: new Vector3().fromBufferAttribute(p, i).distanceTo(mid), i }))
        .sort((a, b) => a.d - b.d)
      const share = ({ i }: { i: number }) => lightness(on, i) / lightness(off, i)
      const half = high.length >> 1
      expect(mean(high.slice(0, half).map(share))).toBeLessThanOrEqual(
        mean(high.slice(half).map(share)) - 0.05,
      )
    },
  )

  it.each([...TREES, ...GARDEN])('darkens the bark inside the crown of %s', (id) => {
    const [on, off] = pair(id)
    const p = on.getAttribute('position')
    const all = Array.from({ length: p.count }, (_, i) => i)
    const leaves = all.filter((i) => !isBark(on, i))
    const mid = new Vector3()
    for (const i of leaves) mid.add(new Vector3().fromBufferAttribute(p, i))
    mid.divideScalar(leaves.length)
    const reach = Math.max(
      ...leaves.map((i) => new Vector3().fromBufferAttribute(p, i).distanceTo(mid)),
    )
    const low = Math.max(0.6, Math.min(...leaves.map((i) => p.getY(i))))
    const inside = all.filter(
      (i) =>
        isBark(on, i) &&
        p.getY(i) > low &&
        Math.hypot(p.getX(i) - mid.x, p.getZ(i) - mid.z) < 0.3 * reach,
    )
    expect(inside.length).toBeGreaterThan(0)
    expect(mean(inside.map((i) => lightness(on, i) / lightness(off, i)))).toBeLessThanOrEqual(0.8)
  })

  it.each(Object.keys(TREE_STYLES))('darkens the clump undersides of %s', (id) => {
    const [on, off] = pair(id)
    const [p, n] = [on.getAttribute('position'), on.getAttribute('normal')]
    const share = (i: number) => lightness(on, i) / lightness(off, i)
    const high = Array.from({ length: p.count }, (_, i) => i).filter(
      (i) => !isBark(on, i) && p.getY(i) > 0.6,
    )
    const down = high.filter((i) => n.getY(i) < -0.3).map(share)
    const up = high.filter((i) => n.getY(i) > 0.3).map(share)
    expect(down.length).toBeGreaterThan(0)
    expect(mean(down)).toBeLessThanOrEqual(mean(up) - 0.05)
  })

  const everyShaded = SHADED.flatMap((id) =>
    [2, 3, 4, 5].flatMap((d) =>
      Array.from({ length: variants(id, d) }, (_, v) => [id, d, v] as const),
    ),
  )

  it.each(everyShaded)('keeps the shape of %s at level %i (shape %i)', (id, d, v) => {
    const [on, off] = pair(id, d, v)
    const [a, b] = [on, off].map((g) => g.getAttribute('position').array)
    expect(a.length).toBe(b.length)
    expect(a.every((x, i) => x === b[i])).toBe(true)
    expect(on.getIndex()?.count).toBe(off.getIndex()?.count)
  })
})

describe('timer tree greens', () => {
  const FIVE = ['phuong', 'mai', 'dao', 'banglang', 'da'] as const
  const hslOf = (c: string) => new Color(c).getHSL({ h: 0, s: 0, l: 0 }, SRGBColorSpace)
  const mean = (id: (typeof FIVE)[number], k: 'h' | 's' | 'l') => {
    const cs = TREE_STYLES[id].leafColors.map(hslOf)
    return cs.reduce((a, c) => a + c[k], 0) / cs.length
  }

  it('gives each of the five its own greens', () => {
    const seen = new Set<string>()
    for (const id of FIVE)
      for (const c of TREE_STYLES[id].leafColors) {
        expect(seen.has(c.toLowerCase())).toBe(false)
        seen.add(c.toLowerCase())
        const h = hslOf(c).h * 360
        expect(h).toBeGreaterThanOrEqual(60)
        expect(h).toBeLessThanOrEqual(150)
      }
  })

  it('makes Phượng the yellowest, Đào the greyest and Đa the darkest', () => {
    const others = (id: string) => FIVE.filter((o) => o !== id)
    for (const o of others('phuong')) expect(mean('phuong', 'h')).toBeLessThan(mean(o, 'h'))
    for (const o of others('dao')) expect(mean('dao', 's')).toBeLessThan(mean(o, 's'))
    for (const o of others('da')) expect(mean('da', 'l')).toBeLessThan(mean(o, 'l'))
    expect(TREE_STYLES.phuong.leafColors.some((c) => hslOf(c).l < 0.45)).toBe(true)
  })
})

describe('border plants', () => {
  const hsl = (g: BufferGeometry, i: number) => {
    const c = g.getAttribute('color')
    return new Color(c.getX(i), c.getY(i), c.getZ(i)).getHSL({ h: 0, s: 0, l: 0 }, SRGBColorSpace)
  }
  const colours = (id: string) => {
    const g = model(id, 3, 0, false)
    return Array.from({ length: g.getAttribute('color').count }, (_, i) => hsl(g, i))
  }
  type Hsl = { h: number; s: number; l: number }
  const hue =
    (lo: number, hi: number, s = 0.3) =>
    (c: Hsl) =>
      c.h * 360 >= lo && c.h * 360 <= hi && c.s >= s
  const blueViolet = hue(225, 260)
  const purple = hue(265, 300)
  const pink = hue(325, 360)
  const golden = (c: Hsl) => hue(38, 52, 0.6)(c) && c.l > 0.45
  const cream = (c: Hsl) => hue(40, 60)(c) && c.l > 0.7
  const red = (c: Hsl) => (hue(0, 15, 0.5)(c) || hue(350, 360, 0.5)(c)) && c.l > 0.3
  const white = (c: Hsl) => c.l > 0.85

  const FLOWERS: [string, ((c: Hsl) => boolean)[]][] = [
    ['geranium', [blueViolet]],
    ['salvia', [blueViolet]],
    ['heuchera', [pink]],
    ['sedum', [pink]],
    ['rudbeckia', [golden]],
    ['yarrow', [cream]],
    ['poker', [red, golden]],
    ['verbena', [purple]],
    ['daisy', [white, golden]],
  ]
  it.each(FLOWERS)('gives %s its flower colours at Detail 3', (id, wanted) => {
    const cs = colours(id)
    for (const w of wanted) expect(cs.filter(w).length).toBeGreaterThan(cs.length * 0.03)
  })

  it('gives Heuchera plum-purple leaves, not green ones', () => {
    const g = model('heuchera', 3, 0, false)
    const t = g.getAttribute('uv')
    const white = uv('white')
    const cs = Array.from({ length: t.count }, (_, i) => i)
      .filter((i) => t.getX(i) !== white.u0 || t.getY(i) !== white.v0)
      .map((i) => hsl(g, i))
    const plum = cs.filter((c) => hue(300, 350, 0.2)(c) && c.l < 0.45).length
    const green = cs.filter(hue(60, 150, 0.2)).length
    expect(plum).toBeGreaterThan(green)
  })

  it('keeps geranium and heuchera low, and poker and verbena tall', () => {
    for (const id of ['geranium', 'heuchera']) expect(FOOTPRINT[id].height).toBeLessThanOrEqual(0.5)
    for (const id of ['poker', 'verbena']) expect(FOOTPRINT[id].height).toBeGreaterThan(1)
  })
})

describe('tropical plants', () => {
  type Tropical = keyof typeof BLADE_GREY
  const hslOf = (c: Color) => c.getHSL({ h: 0, s: 0, l: 0 }, SRGBColorSpace)
  // Every leaf card of a shape at Detail 3, unshaded: its corners, colour and texture slice.
  function cards(id: string, shape: Tropical) {
    const g = model(id, 3, 0, false)
    const [pos, col, tex] = ['position', 'color', 'uv'].map((a) => g.getAttribute(a))
    const r = RECTS[shape]
    const out: { bl: Vector3; br: Vector3; tl: Vector3; color: Color; span: number }[] = []
    for (let i = 0; i < pos.count; i += 3) {
      const u = (tex.getX(i) + tex.getX(i + 1) + tex.getX(i + 2)) / 3
      const v = (tex.getY(i) + tex.getY(i + 1) + tex.getY(i + 2)) / 3
      const [x, y] = [u * ATLAS.width, (1 - v) * ATLAS.height]
      if (!(x > r.x && x < r.x + r.w && y > r.y && y < r.y + r.h)) continue
      // A card is six corners: bl, br, tr, then bl, tr, tl.
      const p = (k: number) => new Vector3().fromBufferAttribute(pos, i + k)
      out.push({
        bl: p(0),
        br: p(1),
        tl: p(5),
        color: new Color().fromBufferAttribute(col, i + 2),
        span: ((tex.getY(i + 5) - tex.getY(i)) * ATLAS.height) / r.h,
      })
      i += 3
    }
    return out
  }
  const hue = (lo: number, hi: number) => (c: Color) => {
    const { h, s } = hslOf(c)
    return h * 360 >= lo && h * 360 <= hi && s >= 0.2
  }
  const green = hue(60, 150)
  const share = (cs: Color[], f: (c: Color) => boolean) => cs.filter(f).length / cs.length
  const colours = (id: string) => {
    const c = model(id, 3, 0, false).getAttribute('color')
    return Array.from({ length: c.count }, (_, i) => new Color().fromBufferAttribute(c, i))
  }

  it('gives Anthurium red spathes with yellow spikes', () => {
    const cs = colours('anthurium')
    expect(share(cs, (c) => hue(345, 360)(c) || hue(0, 10)(c))).toBeGreaterThan(0.01)
    expect(share(cs, hue(40, 60))).toBeGreaterThan(0.01)
  })

  it('gives Caladium pink leaf middles over green edges', () => {
    const leaves = cards('caladium', 'arrow')
    expect(leaves.filter((c) => hue(320, 360)(c.color)).length).toBeGreaterThan(leaves.length * 0.2)
    expect(leaves.filter((c) => green(c.color)).length).toBeGreaterThanOrEqual(leaves.length / 2)
  })

  it('gives Bird of paradise orange and blue flowers', () => {
    const cs = colours('strelitzia')
    expect(share(cs, hue(20, 40))).toBeGreaterThan(0.01)
    expect(share(cs, hue(200, 250))).toBeGreaterThan(0.003)
  })

  it.each([
    ['monstera', 'monstera'],
    ['alocasia', 'arrow'],
    ['calathea', 'banded'],
    ['banana', 'paddle'],
    ['strelitzia', 'paddle'],
  ] as const)('gives %s green leaves of its own shape', (id, shape) => {
    const leaves = cards(id, shape)
    expect(leaves.length).toBeGreaterThan(4)
    for (const c of leaves) expect(green(c.color)).toBe(true)
  })

  it('shows Alocasia darkest and Banana lightest of the big leaves', () => {
    // As seen: the tint times its cell's blade grey, multiplied in linear light as the shader does.
    const seen = (id: string, shape: Tropical) => {
      const g = BLADE_GREY[shape] / 255
      const k = new Color().setRGB(g, g, g, SRGBColorSpace).r
      const ls = cards(id, shape).map((c) => hslOf(c.color.clone().multiplyScalar(k)).l)
      return ls.reduce((a, b) => a + b, 0) / ls.length
    }
    expect(seen('alocasia', 'arrow')).toBeLessThan(seen('monstera', 'monstera'))
    expect(seen('monstera', 'monstera')).toBeLessThan(seen('banana', 'paddle'))
  })

  const centre = (c: { bl: Vector3; br: Vector3; tl: Vector3 }) =>
    c.bl.clone().add(c.br).add(c.tl).sub(c.bl).multiplyScalar(0.5)

  it('holds Monstera leaves out from its centre on stalks', () => {
    for (const c of cards('monstera', 'monstera'))
      expect(Math.hypot(centre(c).x, centre(c).z)).toBeGreaterThan(0.2)
  })

  it.each([
    ['alocasia', 'arrow'],
    ['strelitzia', 'paddle'],
  ] as const)('holds %s leaves up on tall stalks', (id, shape) => {
    for (const c of cards(id, shape)) expect(Math.min(c.bl.y, c.br.y, c.tl.y)).toBeGreaterThan(0.35)
  })

  it('starts every Banana leaf above a bare trunk at least 1 m tall', () => {
    for (const c of cards('banana', 'paddle'))
      expect(Math.min(c.bl.y, c.br.y, c.tl.y)).toBeGreaterThanOrEqual(1)
  })

  it.each(['banana', 'strelitzia'])(
    'shows %s paddle leaves at least 2.5 times as long as wide',
    (id) => {
      const b = paddleBlade()
      const cell = RECTS.paddle.h
      for (const c of cards(id, 'paddle')) {
        const card = c.bl.distanceTo(c.tl) / c.span
        expect((card * b.l) / cell / ((c.bl.distanceTo(c.br) * b.w) / cell)).toBeGreaterThanOrEqual(
          2.5,
        )
      }
    },
  )

  it('keeps the low plants low, the big leaves mid-height and Banana tall', () => {
    for (const id of ['caladium', 'anthurium', 'calathea'])
      expect(FOOTPRINT[id].height).toBeLessThanOrEqual(0.6)
    for (const id of ['monstera', 'alocasia', 'strelitzia']) {
      expect(FOOTPRINT[id].height).toBeGreaterThanOrEqual(0.9)
      expect(FOOTPRINT[id].height).toBeLessThanOrEqual(1.4)
    }
    expect(FOOTPRINT.banana.height).toBeGreaterThan(2)
  })
})

describe('bed grasses', () => {
  const v = (g: BufferGeometry, i: number) =>
    new Vector3().fromBufferAttribute(g.getAttribute('position'), i)
  // At Detail 3 every blade is a ribbon of 3 segments, 6 vertices each.
  const SEGMENT = 6
  const BLADE = 3 * SEGMENT
  const isWhite = (g: BufferGeometry, i: number) => {
    const t = g.getAttribute('uv')
    const w = uv('white')
    return t.getX(i) === w.u0 && t.getY(i) === w.v0
  }
  const blades = (g: BufferGeometry) => {
    const out: { width: number; tip: Vector3 }[] = []
    const n = g.getAttribute('position').count
    for (let i = 0; i < n; i += SEGMENT) {
      if (!isWhite(g, i)) continue
      out.push({
        width: v(g, i).distanceTo(v(g, i + 1)),
        tip: v(g, i + BLADE - SEGMENT + 2)
          .add(v(g, i + BLADE - SEGMENT + 5))
          .multiplyScalar(0.5),
      })
      i += BLADE - SEGMENT
    }
    return out
  }
  const plumes = (g: BufferGeometry) => {
    const out: { base: Vector3; up: Vector3 }[] = []
    for (let i = 0; i < g.getAttribute('position').count; i += SEGMENT)
      if (!isWhite(g, i))
        out.push({
          base: v(g, i)
            .add(v(g, i + 1))
            .multiplyScalar(0.5),
          up: v(g, i + 2)
            .sub(v(g, i + 1))
            .normalize(),
        })
    return out
  }
  const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length

  it.each(['fescue', 'feather', 'fountain'])(
    'gives %s at least 50 fine blades at Detail 3',
    (id) => {
      const bs = blades(model(id, 3))
      expect(bs.length).toBeGreaterThanOrEqual(50)
      for (const b of bs) expect(b.width).toBeLessThanOrEqual(0.024)
    },
  )

  it('stands Feather grass plumes above its blades, and leans Fountain grass plumes further out', () => {
    const feather = model('feather', 3)
    const leafTips = blades(feather)
      .filter((b) => b.width > 0.015)
      .map((b) => b.tip.y)
    expect(mean(plumes(feather).map((p) => p.base.y))).toBeGreaterThan(mean(leafTips))
    const lean = (id: string) => mean(plumes(model(id, 3)).map((p) => Math.acos(p.up.y)))
    expect(lean('fountain')).toBeGreaterThan(lean('feather'))
  })
})

describe('animal rigs', () => {
  const box = (g: BufferGeometry) =>
    new Box3().setFromBufferAttribute(g.getAttribute('position') as never)
  const hsl = (g: BufferGeometry, i: number) => {
    const c = g.getAttribute('color')
    return new Color(c.getX(i), c.getY(i), c.getZ(i)).getHSL({ h: 0, s: 0, l: 0 }, SRGBColorSpace)
  }

  it.each(RIG_IDS.flatMap((id) => [1, 2, 3, 4, 5].map((d) => [id, d] as const)))(
    '%s at level %i: its joints in the resting pose make up the model',
    (id, d) => {
      const joints = rig(id, d)
      const ms = poseMatrices(id, joints, REST[id])
      const g = model(id, d)
      const pos = g.getAttribute('position')
      let k = 0
      const v = new Vector3()
      joints.forEach((j, n) => {
        const p = j.geometry.getAttribute('position')
        for (let i = 0; i < p.count; i++, k++) {
          v.fromBufferAttribute(p, i).applyMatrix4(ms[n])
          expect(pos.getX(k)).toBeCloseTo(v.x, 6)
          expect(pos.getY(k)).toBeCloseTo(v.y, 6)
          expect(pos.getZ(k)).toBeCloseTo(v.z, 6)
        }
      })
      expect(k).toBe(pos.count)
    },
  )

  it.each(RIG_IDS.flatMap((id) => [2, 3, 4, 5].map((d) => [id, d] as const)))(
    '%s at level %i samples only the white patch and never flutters',
    (id, d) => {
      const g = model(id, d)
      const [uvs, flt] = [g.getAttribute('uv'), g.getAttribute('flutter')]
      const w = uv('white')
      for (let i = 0; i < uvs.count; i++) {
        expect(uvs.getX(i)).toBe(w.u0)
        expect(uvs.getY(i)).toBe(w.v0)
        expect(flt.getX(i)).toBe(0)
      }
    },
  )

  it('gives the songbird a head, two wings and two legs apart from its body', () => {
    expect(rig('songbird', 3).map((j) => j.name)).toEqual([
      'body',
      'head',
      'wingL',
      'wingR',
      'legL',
      'legR',
    ])
    expect(rig('butterfly', 3).map((j) => j.name)).toEqual(['body', 'wingL', 'wingR'])
  })

  it.each([1, 2, 3, 4, 5])('builds a robin 12 to 16 cm long at level %i', (d) => {
    const size = box(model('songbird', d)).getSize(new Vector3())
    expect(size.x).toBeGreaterThanOrEqual(0.12)
    expect(size.x).toBeLessThanOrEqual(0.16)
  })

  it('colours the robin with an orange breast and a brown back', () => {
    const g = model('songbird', 3)
    const pos = g.getAttribute('position')
    const b = box(g)
    const size = b.getSize(new Vector3())
    let breast = 0
    let back = 0
    for (let i = 0; i < pos.count; i++) {
      // tail to beak and ground to crown, both 0..1
      const x = (pos.getX(i) - b.min.x) / size.x
      const y = (pos.getY(i) - b.min.y) / size.y
      const c = hsl(g, i)
      const orange = c.h * 360 > 10 && c.h * 360 < 35 && c.s > 0.5
      const brown = c.h * 360 > 20 && c.h * 360 < 50 && c.s < 0.4 && c.l < 0.5
      if (x > 0.55 && x < 0.8 && y > 0.3 && y < 0.6 && orange) breast++
      if (x > 0.2 && x < 0.5 && y > 0.65 && brown) back++
    }
    expect(breast).toBeGreaterThan(10)
    expect(back).toBeGreaterThan(10)
  })

  it.each([1, 2, 3, 4, 5])('spreads butterfly wings 9 to 12 cm at level %i', (d) => {
    for (const kind of BUTTERFLY_KINDS) {
      const joints = rig('butterfly', d, kind)
      const wingL = box(joints[1].geometry)
      const wingR = box(joints[2].geometry)
      const span = wingL.max.z - wingR.min.z
      expect(span).toBeGreaterThanOrEqual(0.09)
      expect(span).toBeLessThanOrEqual(0.12)
    }
  })
})

describe('pet drafts', () => {
  const length = (id: string, d: number) => {
    const b = new Box3().setFromBufferAttribute(model(id, d).getAttribute('position') as never)
    return b.max.x - b.min.x
  }
  // The body's colour: the first vertex belongs to the body box.
  const coat = (id: string) => {
    const c = model(id, 1).getAttribute('color')
    return new Color(c.getX(0), c.getY(0), c.getZ(0)).getHSL({ h: 0, s: 0, l: 0 }, SRGBColorSpace)
  }

  it.each([1, 2, 3, 4, 5])(
    'makes the retriever longer than the corgi, the cat shorter, at %i',
    (d) => {
      expect(length('retriever', d)).toBeGreaterThan(length('corgi', d))
      expect(length('shorthair', d)).toBeLessThan(length('corgi', d))
    },
  )

  it('colours the retriever golden and the cat dark', () => {
    const golden = coat('retriever')
    expect(golden.h * 360).toBeGreaterThan(30)
    expect(golden.h * 360).toBeLessThan(45)
    expect(coat('shorthair').l).toBeLessThan(0.3)
  })
})
