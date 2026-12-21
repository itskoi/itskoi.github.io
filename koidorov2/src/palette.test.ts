import { Color, SRGBColorSpace } from 'three'
import brushes from './brushes.ts?raw'
import detailed from './models/detailed.ts?raw'
import leaves from './models/leaves.ts?raw'
import models from './models/models.ts?raw'
import { HEMI_INTENSITY, pastel, SUN_INTENSITY } from './palette'
import ground from './scene/ground.ts?raw'

const HEXES = [
  ...new Set([brushes, detailed, leaves, models, ground].join('\n').match(/#[0-9a-f]{6}/gi)),
].filter((h) => h.toLowerCase() !== '#ffffff')

const hsl = (c: Color) => c.getHSL({ h: 0, s: 0, l: 0 }, SRGBColorSpace)
const hueGap = (a: number, b: number) => Math.min(Math.abs(a - b), 1 - Math.abs(a - b)) * 360

describe('pastel', () => {
  it('finds the authored colours', () => {
    expect(HEXES.length).toBeGreaterThan(50)
  })

  it.each(HEXES)('lifts %s into the pastel band, keeping hue and saturation', (hex) => {
    const before = hsl(new Color(hex))
    const after = hsl(pastel(hex))
    expect(after.l).toBeGreaterThanOrEqual(0.45)
    expect(after.l).toBeLessThanOrEqual(0.9)
    if (before.s >= 0.06) {
      expect(hueGap(before.h, after.h)).toBeLessThan(10)
      expect(after.s >= before.s - 1e-6 || Math.abs(after.s - 0.85) < 1e-6).toBe(true)
    }
  })

  it('keeps a grey grey', () => {
    expect(hsl(pastel('#8b8c82')).s).toBeLessThan(0.06)
    expect(hsl(pastel('#555555')).s).toBe(0)
  })

  it('passes white through as the no-tint multiplier', () => {
    expect(pastel('#ffffff').getHex()).toBe(0xffffff)
  })

  it('keeps colours brighter than white inside the band', () => {
    expect(hsl(pastel(new Color('#f5c431').multiplyScalar(1.3))).l).toBeLessThanOrEqual(0.9)
  })
})

describe('light', () => {
  // The sun stands at (12, 20, 6), so open ground faces it at about 0.83.
  const onGround = (hemi: number, sun: number) => hemi + sun * 0.83

  it('is a little softer than before, with the ambient no stronger than the sun', () => {
    expect(HEMI_INTENSITY).toBeLessThanOrEqual(SUN_INTENSITY)
    expect(onGround(HEMI_INTENSITY, SUN_INTENSITY)).toBeLessThan(onGround(1.6, 1.4))
    expect(onGround(HEMI_INTENSITY, SUN_INTENSITY)).toBeGreaterThan(onGround(1.6, 1.4) * 0.7)
  })
})
