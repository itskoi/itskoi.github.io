import { GROUNDS } from '../brushes'
import { blankGarden, CELL, GRID, HALF } from '../garden'
import { REST, RIG_IDS } from '../models/animals'
import { LAWN_FLUTTER, TREE_STYLES } from '../models/detailed'
import { model, variants } from '../models/models'
import { PET_IDS, PET_LENGTH, type PetId, reach } from '../models/pets'
import {
  BREEZE,
  behave,
  dryHome,
  follow,
  petPose,
  roamAt,
  roomToRoam,
  sway,
  WANDER_RADIUS,
} from './motion'
import { SWAY } from './scene'

describe('breeze', () => {
  const peak = (h: number) =>
    Math.max(...Array.from({ length: 40 }, (_, t) => Math.abs(sway(h, 0, 0, t / 4, false))))

  it('leaves the root still and sways taller parts more', () => {
    expect(peak(0)).toBe(0)
    expect(peak(0.7)).toBeGreaterThan(0)
    expect(peak(3)).toBeGreaterThan(peak(0.7))
  })

  it('rolls across the garden: points 3 m apart are at different points of the sway', () => {
    for (const t of [0, 1.3, 4.7])
      expect(sway(1, 0, 0, t, false)).not.toBeCloseTo(sway(1, 3, 0, t, false), 4)
  })

  it('stands still under reduced motion', () => {
    for (let t = 0; t < 10; t++) expect(sway(3, 2, 5, t, true)).toBe(0)
  })

  it('rolls slowly: the wave takes at least 5 s and the tremor at least 2.5 s', () => {
    expect((2 * Math.PI) / BREEZE.speed).toBeGreaterThanOrEqual(5)
    expect((2 * Math.PI) / BREEZE.tremorSpeed).toBeGreaterThanOrEqual(2.5)
  })

  // The shader moves a fluttering tip by (w, 0.24w, -0.5w) · flutter and bends a plant or tree
  // by w · amount · y^1.5 · (1, 0.6); at peak wind w = 1 + tremor.
  const PEAK = 1 + BREEZE.tremor
  const TIP = Math.hypot(1, 0.24, 0.5)
  const BEND = Math.hypot(1, 0.6)

  it('moves a lawn spray tip at most 4 cm', () => {
    expect(LAWN_FLUTTER * PEAK * TIP).toBeLessThanOrEqual(0.04)
  })

  it('moves every broadleaf leaf-card tip at most 4 cm from its base', () => {
    let most = 0
    for (const id of Object.keys(TREE_STYLES))
      for (const d of [2, 3, 4, 5])
        for (let v = 0; v < variants(id, d); v++) {
          const f = model(id, d, v).getAttribute('flutter')
          for (let i = 0; i < f.count; i++) most = Math.max(most, f.getX(i))
        }
    expect(most).toBeGreaterThan(0)
    expect(most * PEAK * TIP).toBeLessThanOrEqual(0.04)
  })

  it('moves a 1 m plant top and a 5 m tree top at most 7 cm', () => {
    expect(SWAY.plant * PEAK * BEND).toBeLessThanOrEqual(0.07)
    expect(SWAY.tree * 5 ** 1.5 * PEAK * BEND).toBeLessThanOrEqual(0.07)
  })
})

describe('behave', () => {
  const SEEDS = Array.from({ length: 50 }, (_, i) => i * 7919 + 13)
  const seconds = (n: number, step = 1) => Array.from({ length: n / step }, (_, i) => i * step)

  it.each(RIG_IDS)('keeps a %s within 1.6 m of its spot over ten minutes', (id) => {
    for (const seed of SEEDS)
      for (const t of seconds(600)) {
        const p = behave(id, seed, t, false)
        expect(Math.hypot(p.dx, p.dz)).toBeLessThanOrEqual(WANDER_RADIUS)
      }
  })

  it.each(RIG_IDS)('never jumps: a %s moves under 10 cm in a 60th of a second', (id) => {
    for (const seed of SEEDS.slice(0, 5)) {
      let last = behave(id, seed, 0, false)
      for (const t of seconds(120, 1 / 60).slice(1)) {
        const p = behave(id, seed, t, false)
        expect(Math.hypot(p.dx - last.dx, p.dy - last.dy, p.dz - last.dz)).toBeLessThan(0.1)
        last = p
      }
    }
  })

  it.each(RIG_IDS)('moves two %ss with different seeds out of step', (id) => {
    const apart = seconds(60).filter((t) => {
      const [a, b] = [behave(id, 1, t, false), behave(id, 2, t, false)]
      return Math.hypot(a.dx - b.dx, a.dz - b.dz) > 0.05
    })
    expect(apart.length).toBeGreaterThan(30)
  })

  it.each(RIG_IDS)('rests a %s at its spot under reduced motion', (id) => {
    for (const t of [0, 3.3, 47]) expect(behave(id, 5, t, true)).toEqual(REST[id])
  })

  it('depends on nothing but the animal, its seed and the time', () => {
    expect(behave.length).toBe(4)
    expect(behave('songbird', 9, 12.5, false)).toEqual(behave('songbird', 9, 12.5, false))
  })

  it('keeps a songbird on the ground, wings folded, when it is not flying', () => {
    for (const seed of SEEDS.slice(0, 10))
      for (const t of seconds(120, 0.1)) {
        const p = behave('songbird', seed, t, false)
        if (p.flying) continue
        expect(p.dy).toBeLessThanOrEqual(0.1)
        expect(p.dy).toBeGreaterThanOrEqual(0)
      }
  })

  it('flies a songbird at least once a minute, flapping, never above 1.5 m, and lands', () => {
    for (const seed of SEEDS.slice(0, 10)) {
      const ps = seconds(60, 0.05).map((t) => behave('songbird', seed, t, false))
      const flying = ps.filter((p) => p.flying)
      expect(flying.length).toBeGreaterThan(0)
      expect(new Set(flying.map((p) => p.flap.toFixed(2))).size).toBeGreaterThan(3)
      for (const p of ps) expect(p.dy).toBeLessThanOrEqual(1.5)
      const takeoff = ps.findIndex((p) => p.flying)
      const landed = ps.slice(takeoff).find((p) => !p.flying)
      expect(landed?.dy).toBeLessThan(0.06)
    }
  })

  it('keeps a butterfly 0.3 to 1.2 m up, its wings always moving', () => {
    for (const seed of SEEDS.slice(0, 10))
      for (const t of seconds(60, 0.5)) {
        const [a, b] = [
          behave('butterfly', seed, t, false),
          behave('butterfly', seed, t + 0.25, false),
        ]
        expect(a.dy).toBeGreaterThanOrEqual(0.3)
        expect(a.dy).toBeLessThanOrEqual(1.2)
        expect(a.flap).not.toBeCloseTo(b.flap, 3)
      }
  })
})

describe('petPose', () => {
  const SEEDS = Array.from({ length: 20 }, (_, i) => i * 7919 + 13)
  const seconds = (n: number, step = 1) => Array.from({ length: n / step }, (_, i) => i * step)
  const angle = (a: number) => Math.abs(Math.atan2(Math.sin(a), Math.cos(a)))

  it.each(PET_IDS)('keeps a %s within 1.6 m over ten minutes, facing the way it walks', (id) => {
    for (const seed of SEEDS)
      for (const t of seconds(600).slice(1)) {
        const w = petPose(id, seed, t, false)
        expect(Math.hypot(w.dx, w.dz)).toBeLessThanOrEqual(WANDER_RADIUS)
        if (w.walk !== 1) continue
        const [a, b] = [petPose(id, seed, t - 1e-3, false), petPose(id, seed, t + 1e-3, false)]
        expect(angle(Math.atan2(-(b.dz - a.dz), b.dx - a.dx) - w.heading)).toBeLessThan(0.05)
      }
  })

  it('walks three pets placed with different seeds out of step', () => {
    const pets = [3, 17, 911].map((seed) =>
      seconds(60).map((t) => petPose('corgi', seed, t, false).dx),
    )
    expect(pets[0]).not.toEqual(pets[1])
    expect(pets[1]).not.toEqual(pets[2])
  })

  it.each(PET_IDS)('stands a %s still at home under reduced motion', (id) => {
    for (const t of [0, 3.3, 47])
      expect(petPose(id, 42, t, true)).toEqual({
        dx: 0,
        dz: 0,
        heading: 0,
        stride: 0,
        walk: 0,
        tail: 0,
        head: 0,
      })
  })

  // Spells of 0.1 s samples in which the pet neither moves nor turns.
  function stills(id: (typeof PET_IDS)[number], seed: number, span: number) {
    const runs: number[] = []
    let run = 0
    let last = petPose(id, seed, 0, false)
    for (const t of seconds(span, 0.1).slice(1)) {
      const p = petPose(id, seed, t, false)
      const still = Math.hypot(p.dx - last.dx, p.dz - last.dz) < 1e-9 && p.heading === last.heading
      if (still) run += 0.1
      else if (run > 0) {
        runs.push(run)
        run = 0
      }
      last = p
    }
    return runs
  }

  it.each(PET_IDS)('pauses a %s for 3 to 6 s at least once a minute', (id) => {
    for (const seed of SEEDS) {
      const runs = stills(id, seed, 60)
      expect(runs.some((r) => r >= 3 - 0.15)).toBe(true)
      for (const r of runs) expect(r).toBeLessThanOrEqual(6.6)
    }
  })

  it.each(PET_IDS)('walks a %s on without a jump', (id) => {
    for (const seed of SEEDS.slice(0, 5)) {
      let last = petPose(id, seed, 0, false)
      for (const t of seconds(60, 1 / 60).slice(1)) {
        const p = petPose(id, seed, t, false)
        expect(Math.hypot(p.dx - last.dx, p.dz - last.dz)).toBeLessThan(0.01)
        last = p
      }
    }
  })

  it.each(PET_IDS)('walks a %s at 0.2 to 0.45 m/s on average', (id) => {
    for (const seed of SEEDS) {
      let [walked, time] = [0, 0]
      let last = petPose(id, seed, 0, false)
      for (const t of seconds(600, 0.1).slice(1)) {
        const p = petPose(id, seed, t, false)
        if (p.walk > 0.99 && last.walk > 0.99) {
          walked += Math.hypot(p.dx - last.dx, p.dz - last.dz)
          time += 0.1
        }
        last = p
      }
      expect(walked / time).toBeGreaterThanOrEqual(0.2)
      expect(walked / time).toBeLessThanOrEqual(0.45)
    }
  })

  // How far a pet walks and how many strides it takes in its first `span` seconds of walking.
  function steps(id: PetId, seed: number, span = 10) {
    let [dist, strides, time] = [0, 0, 0]
    let last = petPose(id, seed, 0, false)
    for (let t = 1 / 60; time < span; t += 1 / 60) {
      const p = petPose(id, seed, t, false)
      if (p.walk === 1 && last.walk === 1) {
        dist += Math.hypot(p.dx - last.dx, p.dz - last.dz)
        strides += (p.stride - last.stride + 1) % 1
        time += 1 / 60
      }
      last = p
    }
    return { dist, strides }
  }

  it.each(PET_IDS)('steps a %s in time with the ground it covers', (id) => {
    for (const seed of SEEDS.slice(0, 5)) {
      const { dist, strides } = steps(id, seed)
      expect(Math.abs(strides * reach(id) - dist) / dist).toBeLessThan(0.1)
    }
  })

  it('steps smaller pets more often: corgi, then cat, then retriever', () => {
    for (const seed of SEEDS.slice(0, 5)) {
      const [corgi, cat, retriever] = (['corgi', 'shorthair', 'retriever'] as const).map(
        (id) => steps(id, seed).strides,
      )
      expect(corgi).toBeGreaterThan(cat)
      expect(cat).toBeGreaterThan(retriever)
    }
  })

  it.each(PET_IDS)('holds a %s stride while it stands', (id) => {
    for (const seed of SEEDS.slice(0, 5)) {
      const stopped = seconds(60, 0.1).map((t) => petPose(id, seed, t, false))
      for (let i = 1; i < stopped.length; i++)
        if (stopped[i].walk === 0 && stopped[i - 1].walk === 0)
          expect(stopped[i].stride).toBe(stopped[i - 1].stride)
    }
  })

  it('depends on nothing but the pet, its seed and the time', () => {
    expect(petPose.length).toBe(4)
    const first = petPose('retriever', 4242, 333.3, false)
    for (const t of seconds(100)) petPose('retriever', 4242, t, false)
    expect(petPose('retriever', 4242, 333.3, false)).toEqual(first)
  })

  // Samples every 0.1 s over `span` seconds starting inside a stop that lasts at least that long.
  function standing(id: PetId, seed: number, span: number) {
    for (let t = 0; t < 120; t += 0.1) {
      const run = seconds(span + 0.1, 0.1).map((d) => petPose(id, seed, t + d, false))
      if (run.every((p) => p.walk < 0.5)) return run
    }
    throw new Error('no stop that long')
  }
  const turns = (xs: number[]) =>
    xs.slice(2).filter((x, i) => Math.sign(x - xs[i + 1]) !== Math.sign(xs[i + 1] - xs[i])).length

  it.each(['corgi', 'retriever'] as const)(
    'wags a %s tail to each side at least twice a second',
    (id) => {
      for (const seed of SEEDS.slice(0, 5)) {
        const tail = standing(id, seed, 1).map((p) => p.tail)
        const flips = tail.slice(1).filter((x, i) => Math.sign(x) !== Math.sign(tail[i])).length
        expect(flips).toBeGreaterThanOrEqual(4)
      }
    },
  )

  it('wags the corgi stub less than the retriever tail', () => {
    const most = (id: PetId) => Math.max(...standing(id, 13, 1).map((p) => Math.abs(p.tail)))
    expect(most('corgi')).toBeLessThan(most('retriever'))
  })

  it('flicks the cat tail slowly', () => {
    for (const seed of SEEDS.slice(0, 5)) {
      const tail = standing('shorthair', seed, 2).map((p) => p.tail)
      expect(new Set(tail).size).toBeGreaterThan(1)
      expect(turns(tail)).toBeLessThanOrEqual(4)
    }
  })

  it.each(PET_IDS)('turns a standing %s head to look around, never past 35 degrees', (id) => {
    for (const seed of SEEDS.slice(0, 5)) {
      const head = standing(id, seed, 1.5).map((p) => p.head)
      expect(new Set(head.map((h) => h.toFixed(3))).size).toBeGreaterThan(1)
      for (const t of seconds(120, 0.1)) {
        const p = petPose(id, seed, t, false)
        expect(Math.abs(p.head)).toBeLessThanOrEqual((35 * Math.PI) / 180)
        if (p.walk === 1) expect(Math.abs(p.head)).toBe(0)
      }
    }
  })
})

describe('roomToRoam', () => {
  const WATER = GROUNDS.indexOf('water')
  const centre = (i: number) => -HALF + (i + 0.5) * CELL
  // Bare ground with water wherever `wet` says, cell by cell.
  function ground(wet: (x: number, z: number) => boolean) {
    const g = blankGarden().ground
    for (let iz = 0; iz < GRID; iz++)
      for (let ix = 0; ix < GRID; ix++) if (wet(centre(ix), centre(iz))) g[iz * GRID + ix] = WATER
    return g
  }
  // How far a point is from the nearest water cell's edge.
  function toWater(g: Uint8Array, x: number, z: number) {
    let near = Infinity
    for (let c = 0; c < g.length; c++) {
      if (g[c] !== WATER) continue
      const dx = Math.max(Math.abs(x - centre(c % GRID)) - CELL / 2, 0)
      const dz = Math.max(Math.abs(z - centre(Math.floor(c / GRID))) - CELL / 2, 0)
      near = Math.min(near, Math.hypot(dx, dz))
    }
    return near
  }
  const dry = ground(() => false)
  const strip = ground((x) => x > 1 && x < 4)

  it.each(PET_IDS)('gives a %s all its room with no water', (id) => {
    expect(roomToRoam(dry, 0, 0, id, 7)).toBe(1)
  })

  it.each(PET_IDS)('keeps a %s body off a pond 1 m away, and still lets it walk', (id) => {
    for (const seed of [7, 13, 99]) {
      const room = roomToRoam(strip, 0, 0, id, seed)
      expect(room).toBeGreaterThan(0)
      expect(room).toBeLessThan(1)
      const spots = Array.from({ length: 600 }, (_, t) => petPose(id, seed, t, false, room))
      for (const p of spots) expect(toWater(strip, p.dx, p.dz)).toBeGreaterThan(PET_LENGTH[id] / 2)
      expect(new Set(spots.map((p) => p.dx.toFixed(2))).size).toBeGreaterThan(10)
    }
  })

  it.each(PET_IDS)('stands a %s placed in water still at its spot', (id) => {
    const room = roomToRoam(strip, 2, 0, id, 7)
    expect(room).toBe(0)
    for (const t of [0, 5, 50]) {
      const p = petPose(id, 7, t, false, room)
      expect(Math.hypot(p.dx, p.dz)).toBe(0)
    }
  })

  it('pays no heed to water out of its way', () => {
    const far = ground((x) => x > 3.5 && x < 6)
    for (const id of PET_IDS) expect(roomToRoam(far, 0, 0, id, 7)).toBe(1)
  })

  it('still steps in time with the ground on a smaller loop', () => {
    let [dist, strides] = [0, 0]
    let last = petPose('retriever', 7, 0, false, 0.5)
    for (let t = 1 / 60; t < 30; t += 1 / 60) {
      const p = petPose('retriever', 7, t, false, 0.5)
      if (p.walk === 1 && last.walk === 1) {
        dist += Math.hypot(p.dx - last.dx, p.dz - last.dz)
        strides += (p.stride - last.stride + 1) % 1
      }
      last = p
    }
    expect(Math.abs(strides * reach('retriever') - dist) / dist).toBeLessThan(0.1)
  })

  it.each(PET_IDS)('keeps a %s home where it is placed in open dry ground', (id) => {
    expect(dryHome(dry, 0, 0, id, 7)).toEqual({ x: 0, z: 0 })
    expect(dryHome(strip, -3, 0, id, 7)).toEqual({ x: -3, z: 0 })
  })

  // A home a pet can walk from: its body clear of water, three quarters of its loop dry.
  function roomy(g: Uint8Array, id: PetId, seed: number, home: { x: number; z: number }) {
    expect(toWater(g, home.x, home.z)).toBeGreaterThan(PET_LENGTH[id] / 2)
    expect(Math.hypot(home.x, home.z)).toBeLessThan(HALF)
    expect(roomToRoam(g, home.x, home.z, id, seed)).toBeGreaterThanOrEqual(0.75)
  }

  it.each(PET_IDS)('moves a %s home out of a pond to where it has room to walk', (id) => {
    for (const seed of [7, 13, 99]) {
      const home = dryHome(strip, 2, 0, id, seed)
      roomy(strip, id, seed, home)
      expect(Math.hypot(home.x - 2, home.z)).toBeLessThan(4)
    }
  })

  it.each(PET_IDS)('walks a %s placed at the water edge, not on the spot', (id) => {
    for (const seed of [7, 13, 99]) {
      const home = dryHome(strip, 0.7, 0, id, seed)
      roomy(strip, id, seed, home)
      const room = roomToRoam(strip, home.x, home.z, id, seed)
      let [walked, last] = [0, petPose(id, seed, 0, false, room)]
      for (let t = 0.1; t < 60; t += 0.1) {
        const p = petPose(id, seed, t, false, room)
        walked += Math.hypot(p.dx - last.dx, p.dz - last.dz)
        expect(toWater(strip, home.x + p.dx, home.z + p.dz)).toBeGreaterThan(PET_LENGTH[id] / 2)
        last = p
      }
      expect(walked).toBeGreaterThan(3)
    }
  })

  it('falls back to the nearest dry spot, then the spot itself, with no roomy ground', () => {
    // A ring of land 1 m wide inside a sea: dry, but never room for three quarters of a loop.
    const moat = ground((x, z) => Math.abs(Math.hypot(x, z) - 2.5) > 0.5 && Math.hypot(x, z) < 12)
    const home = dryHome(moat, 2.5, 0, 'shorthair', 7)
    expect(toWater(moat, home.x, home.z)).toBeGreaterThan(PET_LENGTH.shorthair / 2)
    const sea = ground((x, z) => Math.hypot(x, z) < 10)
    expect(dryHome(sea, 0, 0, 'corgi', 7)).toEqual({ x: 0, z: 0 })
  })

  describe('follow', () => {
    const id = 'retriever'
    const seed = 7
    const DT = 1 / 60

    it('draws a settled pet exactly as petPose does', () => {
      const room = roomToRoam(strip, 0, 0, id, seed)
      const roam = roamAt(0, 0, room, true)
      for (let t = 0; t < 20; t += DT) {
        const { x, z, pose } = follow(roam, id, seed, t, DT, { x: 0, z: 0 }, room, false)
        const p = petPose(id, seed, t, false, room)
        expect([x, z, pose.heading, pose.stride]).toEqual([p.dx, p.dz, p.heading, p.stride])
      }
    })

    it('walks a pet placed in the pond out to dry ground, then settles, without a jump', () => {
      const home = dryHome(strip, 2, 0, id, seed)
      const room = roomToRoam(strip, home.x, home.z, id, seed)
      const roam = roamAt(2, 0, 0, false)
      let last = follow(roam, id, seed, 0, DT, home, room, false)
      let settledAt = -1
      for (let t = DT; t < 90; t += DT) {
        const now = follow(roam, id, seed, t, DT, home, room, false)
        const moved = Math.hypot(now.x - last.x, now.z - last.z)
        expect(moved).toBeLessThan(0.04)
        if (!roam.settled) {
          expect(now.pose.walk).toBe(1)
          if (moved > 1e-4) {
            const way = Math.atan2(-(now.z - last.z), now.x - last.x)
            expect(
              Math.abs(
                Math.atan2(Math.sin(way - now.pose.heading), Math.cos(way - now.pose.heading)),
              ),
            ).toBeLessThan(0.01)
          }
        } else if (settledAt < 0) {
          settledAt = t
          const step = Math.abs(now.pose.stride - last.pose.stride)
          expect(Math.min(step, 1 - step)).toBeLessThan(0.1)
        } else {
          const p = petPose(id, seed, t, false, room)
          expect(now.x).toBeCloseTo(home.x + p.dx, 9)
          expect(now.z).toBeCloseTo(home.z + p.dz, 9)
          expect(toWater(strip, now.x, now.z)).toBeGreaterThan(PET_LENGTH[id] / 2)
        }
        last = now
      }
      expect(settledAt).toBeGreaterThan(0)
      expect(settledAt).toBeLessThan(30)
    })

    it('stands a pet at its dry home under reduced motion', () => {
      const home = dryHome(strip, 2, 0, id, seed)
      const roam = roamAt(2, 0, 0, false)
      const { x, z } = follow(roam, id, seed, 5, DT, home, 0.4, true)
      expect([x, z]).toEqual([home.x, home.z])
    })
  })
})
