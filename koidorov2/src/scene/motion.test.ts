import { sway, WANDER_RADIUS, wander } from './motion'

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
