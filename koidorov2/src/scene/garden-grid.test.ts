import { HALF } from '../garden'
import { gardenRim } from './garden-grid'

describe('garden rim', () => {
  it('is a loop of points at radius HALF, the only line the garden draws', () => {
    const rim = gardenRim()
    const ring = Array.from({ length: rim.length / 3 }, (_, i) => [rim[i * 3], rim[i * 3 + 2]])
    expect(ring.length).toBeGreaterThanOrEqual(96)
    for (const [x, z] of ring) expect(Math.hypot(x, z)).toBeCloseTo(HALF, 4)
  })
})
