import { REST, RIG_IDS } from '../models/animals'
import { LAWN_FLUTTER, TREE_STYLES } from '../models/detailed'
import { model, variants } from '../models/models'
import { BREEZE, behave, sway, WANDER_RADIUS, wander } from './motion'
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

describe('wander', () => {
  it('stays near home and moves over time', () => {
    const spots = Array.from({ length: 200 }, (_, t) => wander(42, t / 2, false))
    for (const s of spots) expect(Math.hypot(s.dx, s.dz)).toBeLessThanOrEqual(WANDER_RADIUS)
    expect(new Set(spots.map((s) => s.dx.toFixed(3))).size).toBeGreaterThan(50)
  })

  it('differs between animals', () => {
    expect(wander(1, 5, false)).not.toEqual(wander(2, 5, false))
  })

  it('stands still at home under reduced motion', () => {
    for (let t = 0; t < 10; t++) expect(wander(42, t, true)).toEqual({ dx: 0, dz: 0, heading: 0 })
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

  it('keeps the corgi, retriever and cat within 1.6 m too, facing the way they walk', () => {
    for (const seed of SEEDS)
      for (const t of seconds(600)) {
        const w = wander(seed, t, false)
        expect(Math.hypot(w.dx, w.dz)).toBeLessThanOrEqual(WANDER_RADIUS)
        const [a, b] = [wander(seed, t - 1e-3, false), wander(seed, t + 1e-3, false)]
        const way = Math.atan2(-(b.dz - a.dz), b.dx - a.dx)
        expect(
          Math.abs(Math.atan2(Math.sin(way - w.heading), Math.cos(way - w.heading))),
        ).toBeLessThan(0.05)
      }
  })

  it('walks three pets placed with different seeds out of step', () => {
    const pets = [3, 17, 911].map((seed) => seconds(60).map((t) => wander(seed, t, false).dx))
    expect(pets[0]).not.toEqual(pets[1])
    expect(pets[1]).not.toEqual(pets[2])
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
