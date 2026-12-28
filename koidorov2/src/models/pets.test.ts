import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { BoxGeometry, BufferGeometry, Float32BufferAttribute } from 'three'
import { BAND } from '../palette'
import { FOOTPRINT, model } from './models'
import { coatPixels, hsl, loadPet, normalise, PET_IDS, PET_LENGTH } from './pets'

const extent = (g: BufferGeometry) => {
  g.computeBoundingBox()
  const b = g.boundingBox
  if (!b) throw new Error('no box')
  return b
}

describe('normalise', () => {
  // A 1.9 m box along z standing about its middle, with a nose vertex poking out at +z.
  function source() {
    const box = new BoxGeometry(0.6, 1.6, 1.9).toNonIndexed()
    const pos = [...box.getAttribute('position').array, 0, 0.5, 1.2, 0, 0.6, 0.95, 0.1, 0.5, 0.95]
    const g = new BufferGeometry()
    g.setAttribute('position', new Float32BufferAttribute(pos, 3))
    return g
  }

  it('turns the nose to +x, scales it to its length and stands it on the ground, centred', () => {
    const b = extent(normalise(source(), 0.75))
    expect(b.max.x - b.min.x).toBeCloseTo(0.75, 5)
    expect(b.min.y).toBeCloseTo(0, 5)
    expect((b.min.z + b.max.z) / 2).toBeCloseTo(0, 5)
    expect((b.min.x + b.max.x) / 2).toBeCloseTo(0, 5)
  })

  it('puts the nose at the +x end', () => {
    const g = normalise(source(), 0.75)
    const pos = g.getAttribute('position')
    const nose = pos.count - 3
    expect(pos.getX(nose)).toBeCloseTo(extent(g).max.x, 5)
  })
})

describe('coatPixels', () => {
  const rgba = (...colors: [number, number, number][]) =>
    new Uint8ClampedArray(colors.flatMap(([r, g, b]) => [r, g, b, 255]))
  const at = (d: Uint8ClampedArray, i: number) => hsl(d[i * 4], d[i * 4 + 1], d[i * 4 + 2])

  it('paint clamps near-black and glare into the band, keeping hue and saturation', () => {
    const d = rgba([10, 4, 2], [255, 250, 240], [217, 139, 69])
    const before = [0, 1, 2].map((i) => at(d, i))
    coatPixels(d, 'paint')
    for (const i of [0, 1, 2]) {
      const c = at(d, i)
      expect(c.l).toBeGreaterThanOrEqual(BAND.min - 0.01)
      expect(c.l).toBeLessThanOrEqual(BAND.max + 0.01)
      expect(Math.abs(c.h - before[i].h)).toBeLessThan(0.03)
      expect(Math.abs(c.s - before[i].s)).toBeLessThan(0.05)
    }
    expect(at(d, 2).l).toBeCloseTo(before[2].l, 2)
  })

  it('black turns blue-grey fur near-grey at 0.2 to 0.32 lightness and keeps its shading', () => {
    const d = rgba([196, 208, 224], [150, 162, 180], [40, 42, 48])
    coatPixels(d, 'black')
    const fur = [0, 1, 2].map((i) => at(d, i))
    for (const c of fur) {
      expect(c.s).toBeLessThanOrEqual(0.15)
      expect(c.l).toBeGreaterThanOrEqual(0.2 - 0.01)
      expect(c.l).toBeLessThanOrEqual(0.32)
    }
    expect(fur[0].l).toBeGreaterThan(fur[1].l)
    expect(fur[1].l).toBeGreaterThan(fur[2].l)
  })

  it('black keeps copper eyes copper', () => {
    const d = rgba([200, 110, 40])
    coatPixels(d, 'black')
    const h = at(d, 0).h * 360
    expect(h).toBeGreaterThanOrEqual(15)
    expect(h).toBeLessThanOrEqual(45)
  })
})

// The committed files' facts, read from their JSON chunk: jsdom cannot decode their images.
function glb(id: string) {
  const b = readFileSync(resolve(process.cwd(), `koidorov2/src/models/pets/${id}.glb`))
  const json = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString())
  const prim = json.meshes[0].primitives[0]
  const pos = json.accessors[prim.attributes.POSITION]
  return {
    min: pos.min as number[],
    max: pos.max as number[],
    tris: json.accessors[prim.indices].count / 3,
  }
}

describe('pet files', () => {
  const RANGE = { corgi: [0.65, 0.85], retriever: [1.0, 1.25], shorthair: [0.45, 0.65] }

  it.each(PET_IDS)('%s is in its length range and fits its footprint', (id) => {
    const { min, max } = glb(id)
    // Source z becomes x; everything scales by length over the source's z extent.
    const k = PET_LENGTH[id] / (max[2] - min[2])
    const [length, height, width] = [max[2] - min[2], max[1] - min[1], max[0] - min[0]].map(
      (v) => v * k,
    )
    expect(length).toBeGreaterThanOrEqual(RANGE[id][0])
    expect(length).toBeLessThanOrEqual(RANGE[id][1])
    expect(height).toBeLessThanOrEqual(FOOTPRINT[id].height)
    expect(Math.hypot(length / 2, width / 2)).toBeLessThanOrEqual(FOOTPRINT[id].radius)
  })

  it.each(PET_IDS)('%s has more triangles than its draft', (id) => {
    const draft = model(id, 1)
    const draftTris = (draft.index?.count ?? draft.getAttribute('position').count) / 3
    expect(glb(id).tris).toBeGreaterThan(draftTris)
  })

  it('makes the retriever longer than the corgi, and the corgi longer than the cat', () => {
    expect(PET_LENGTH.retriever).toBeGreaterThan(PET_LENGTH.corgi)
    expect(PET_LENGTH.corgi).toBeGreaterThan(PET_LENGTH.shorthair)
  })
})

describe('loadPet', () => {
  it('fetches each pet once, and a failure stays a failure', async () => {
    const read = vi.fn((id: string) =>
      id === 'retriever'
        ? Promise.reject(new Error('offline'))
        : Promise.resolve({ geometry: new BufferGeometry(), texture: {} as never }),
    )
    const [a, b] = [loadPet('corgi', read), loadPet('corgi', read)]
    expect(await a).toBe(await b)
    await expect(loadPet('retriever', read)).rejects.toThrow('offline')
    await expect(loadPet('retriever', read)).rejects.toThrow('offline')
    expect(read).toHaveBeenCalledTimes(2)
  })
})
