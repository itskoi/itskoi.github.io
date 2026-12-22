import { LAWN_FLUTTER, TREE_STYLES } from '../models/detailed'
import { model, variants } from '../models/models'
import { BREEZE, sway, WANDER_RADIUS, wander } from './motion'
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
