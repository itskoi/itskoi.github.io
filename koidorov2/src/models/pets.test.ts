import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { BoxGeometry, BufferGeometry, Float32BufferAttribute } from 'three'
import { BAND } from '../palette'
import { FOOTPRINT, model } from './models'
import {
  BODY,
  bend,
  coatPixels,
  hsl,
  loadPet,
  normalise,
  PET_IDS,
  PET_LENGTH,
  type PetId,
  STEP,
} from './pets'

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

describe('bend', () => {
  // A point on a pet, from fractions of its length: fx from the tail end, fy up, fz to its side.
  const at = (id: PetId, fx: number, fy: number, fz = 0) => {
    const L = PET_LENGTH[id]
    return { x: (fx - 0.5) * L, y: fy * L, z: fz * L }
  }
  const go = (id: PetId, p: ReturnType<typeof at>, stride: number, walk = 1, tail = 0, head = 0) =>
    bend(p, { stride, walk, tail, head }, BODY[id], PET_LENGTH[id])
  const feet = (id: PetId) => {
    const b = BODY[id]
    return {
      frontLeft: at(id, b.mid + 0.25, 0, 0.05),
      frontRight: at(id, b.mid + 0.25, 0, -0.05),
      hindRight: at(id, b.mid - 0.25, 0, -0.05),
    }
  }

  it.each(PET_IDS)('swings a %s legs in diagonal pairs', (id) => {
    const f = feet(id)
    for (const s of [0, 0.1, 0.3, 0.6]) {
      const moved = (p: ReturnType<typeof at>) => go(id, p, s + 0.25).x - go(id, p, s).x
      expect(Math.sign(moved(f.frontLeft))).toBe(Math.sign(moved(f.hindRight)))
      expect(Math.sign(moved(f.frontLeft))).toBe(-Math.sign(moved(f.frontRight)))
      expect(Math.abs(moved(f.frontLeft))).toBeGreaterThan(0.005)
    }
  })

  it.each(PET_IDS)(
    'keeps a %s foot on the ground as it pushes back, lifting it a little to step',
    (id) => {
      const foot = feet(id).frontLeft
      for (let s = 0; s < 1; s += 0.05) {
        const now = go(id, foot, s)
        const next = go(id, foot, s + 0.01)
        if (next.x < now.x) expect(now.y).toBeCloseTo(0, 9)
        expect(now.y).toBeLessThanOrEqual(STEP.lift * PET_LENGTH[id] + 1e-9)
      }
    },
  )

  it.each(PET_IDS)('bobs a %s back by at most 3 %% of its length, and only up and down', (id) => {
    const b = BODY[id]
    const back = at(id, b.mid, b.legTop + 0.15, 0.02)
    for (let s = 0; s < 1; s += 0.05) {
      const p = go(id, back, s)
      expect(p.x).toBeCloseTo(back.x, 9)
      expect(p.z).toBeCloseTo(back.z, 9)
      expect(p.y - back.y).toBeGreaterThanOrEqual(0)
      expect(p.y - back.y).toBeLessThanOrEqual(0.03 * PET_LENGTH[id])
    }
  })

  it.each(PET_IDS)('leaves a standing %s exactly as loaded', (id) => {
    for (let fx = 0; fx <= 1; fx += 0.1)
      for (let fy = 0; fy <= 0.8; fy += 0.1) {
        const p = at(id, fx, fy, 0.04)
        expect(go(id, p, 0.37, 0)).toEqual(p)
      }
  })

  const turn = (p: { x: number; z: number }, q: { x: number; z: number }, pivot: number) => {
    const d = Math.atan2(q.z, q.x - pivot) - Math.atan2(p.z, p.x - pivot)
    return Math.atan2(Math.sin(d), Math.cos(d))
  }

  it.each(PET_IDS)('turns a %s tail tip by the tail angle, and not its middle', (id) => {
    const b = BODY[id]
    const tip = at(id, 0, b.tailY + 0.05, 0)
    const pivot = (b.tailX - 0.5) * PET_LENGTH[id]
    expect(turn(tip, go(id, tip, 0, 0, 0.4), pivot)).toBeCloseTo(0.4, 6)
    const middle = at(id, b.mid, b.legTop + 0.15, 0.02)
    expect(go(id, middle, 0, 0, 0.4)).toEqual(middle)
  })

  it.each(PET_IDS)('turns a %s nose by the head angle', (id) => {
    const b = BODY[id]
    const nose = at(id, 1, b.headY + 0.1, 0)
    const pivot = (b.headX - 0.5) * PET_LENGTH[id]
    expect(turn(nose, go(id, nose, 0, 0, 0, -0.5), pivot)).toBeCloseTo(-0.5, 6)
  })
})
