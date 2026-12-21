import { sway, WANDER_RADIUS, wander } from './motion'

describe('breeze', () => {
  it('sways taller parts more, and nothing under reduced motion', () => {
    const at = (h: number) =>
      Math.max(...Array.from({ length: 40 }, (_, t) => Math.abs(sway(h, 0, t / 4, false))))
    expect(at(0)).toBe(0)
    expect(at(0.7)).toBeGreaterThan(0)
    expect(at(3)).toBeGreaterThan(at(0.7))
    for (let t = 0; t < 10; t++) expect(sway(3, 1, t, true)).toBe(0)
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
