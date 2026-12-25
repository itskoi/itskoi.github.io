import { SRGBColorSpace } from 'three'
import { paint } from '../palette'
import { SLAB } from './scene'

describe('slab', () => {
  it('is a thin soil-tan slab just under the ground', () => {
    expect(SLAB.height).toBeLessThanOrEqual(0.25)
    expect(SLAB.y + SLAB.height / 2).toBeCloseTo(-0.02, 6)
    const h = paint(SLAB.color).getHSL({ h: 0, s: 0, l: 0 }, SRGBColorSpace).h * 360
    expect(h).toBeGreaterThanOrEqual(20)
    expect(h).toBeLessThanOrEqual(45)
  })
})
