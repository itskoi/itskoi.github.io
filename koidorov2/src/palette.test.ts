import { Color, SRGBColorSpace } from 'three'
import brushes from './brushes.ts?raw'
import detailed from './models/detailed.ts?raw'
import leaves from './models/leaves.ts?raw'
import models from './models/models.ts?raw'
import {
  BAND,
  backdrop,
  deepen,
  GROUND_LIGHT,
  HEMI_INTENSITY,
  LAWN,
  paint,
  SHADE_FLOOR,
  SKY,
  SKY_LIGHT,
  SUN_INTENSITY,
  SUN_LIGHT,
} from './palette'
import ground from './scene/ground.ts?raw'

const HEXES = [
  ...new Set([brushes, detailed, leaves, models, ground].join('\n').match(/#[0-9a-f]{6}/gi)),
].filter((h) => h.toLowerCase() !== '#ffffff')

const hsl = (c: Color) => c.getHSL({ h: 0, s: 0, l: 0 }, SRGBColorSpace)
const hueGap = (a: number, b: number) => Math.min(Math.abs(a - b), 1 - Math.abs(a - b)) * 360

describe('paint', () => {
  it('finds the authored colours', () => {
    expect(HEXES.length).toBeGreaterThan(50)
  })

  it.each(HEXES)('draws %s in the botanical band, keeping hue and saturation', (hex) => {
    const before = hsl(new Color(hex))
    const after = hsl(paint(hex))
    // Clamping to the band and reading it back rounds by about 1e-6.
    expect(after.l).toBeGreaterThanOrEqual(0.2 - 1e-5)
    expect(after.l).toBeLessThanOrEqual(0.92 + 1e-5)
    if (before.s >= 0.06) {
      expect(hueGap(before.h, after.h)).toBeLessThan(10)
      expect(after.s).toBeCloseTo(before.s, 4)
    }
  })

  it('keeps an authored lightness inside the band', () => {
    const green = new Color().setHSL(0.3, 0.5, 0.3, SRGBColorSpace)
    expect(hsl(paint(green)).l).toBeCloseTo(0.3, 4)
  })

  it('clamps colours outside the band, hue kept', () => {
    const dark = new Color().setHSL(0.6, 0.5, 0.08, SRGBColorSpace)
    const light = new Color().setHSL(0.1, 0.5, 0.97, SRGBColorSpace)
    expect(BAND).toEqual({ min: 0.2, max: 0.92 })
    expect(hsl(paint(dark)).l).toBeCloseTo(0.2, 4)
    expect(hsl(paint(light)).l).toBeCloseTo(0.92, 4)
    expect(hueGap(hsl(paint(dark)).h, 0.6)).toBeLessThan(10)
    expect(hueGap(hsl(paint(light)).h, 0.1)).toBeLessThan(10)
  })

  it('keeps a grey grey', () => {
    expect(hsl(paint('#8b8c82')).s).toBeLessThan(0.06)
    expect(hsl(paint('#555555')).s).toBe(0)
  })

  it('passes white through as the no-tint multiplier', () => {
    expect(paint('#ffffff').getHex()).toBe(0xffffff)
  })

  it('keeps colours brighter than white inside the band', () => {
    expect(hsl(paint(new Color('#f5c431').multiplyScalar(1.3))).l).toBeLessThanOrEqual(0.92)
  })
})

describe('lawn', () => {
  // Ochre (#b99a44 sits at 44°) through olive to yellow-green.
  it.each(LAWN)('keeps %s between ochre and yellow-green', (hex) => {
    const h = hsl(new Color(hex)).h * 360
    expect(h).toBeGreaterThanOrEqual(40)
    expect(h).toBeLessThanOrEqual(90)
  })
})

describe('light', () => {
  it('is white from the sun and sky, bounced paper from below, on a paper backdrop', () => {
    expect(SUN_LIGHT).toBe('#ffffff')
    expect(SKY_LIGHT).toBe('#ffffff')
    expect(GROUND_LIGHT).toBe('#f5f1e7')
    expect(SKY).toBe('#f5f1e7')
  })

  // The sun stands at (12, 20, 6), so open ground faces it at about 0.83.
  const onGround = (hemi: number, sun: number) => hemi + sun * 0.83

  it('is a little softer than before, with the ambient no stronger than the sun', () => {
    expect(HEMI_INTENSITY).toBeLessThanOrEqual(SUN_INTENSITY)
    expect(onGround(HEMI_INTENSITY, SUN_INTENSITY)).toBeLessThan(onGround(1.6, 1.4))
    expect(onGround(HEMI_INTENSITY, SUN_INTENSITY)).toBeGreaterThan(onGround(1.6, 1.4) * 0.7)
  })
})

describe('deepen', () => {
  const bark = paint('#7a5a40')

  it('lands on the shade floor at 0 and keeps the colour at 1', () => {
    expect(hsl(deepen(bark, 0)).l).toBeCloseTo(SHADE_FLOOR, 4)
    expect(deepen(bark, 1).getHex()).toBe(bark.getHex())
  })

  it('lands on the band floor and keeps the hue', () => {
    const dark = deepen(bark, 0)
    expect(SHADE_FLOOR).toBe(BAND.min)
    expect(hueGap(hsl(dark).h, hsl(bark).h)).toBeLessThan(1)
  })
})

describe('backdrop', () => {
  const sum = (c: string) => {
    const n = Number.parseInt(c.slice(1), 16)
    return (n >> 16) + ((n >> 8) & 255) + (n & 255)
  }

  it('is warm paper with a darker grid in the light theme', () => {
    const b = backdrop(false)
    expect(b.paper).toBe('#f5f1e7')
    for (const g of b.grid) expect(sum(g)).toBeLessThan(sum(b.paper))
  })

  it('is dark paper with a lighter grid in the dark theme', () => {
    const b = backdrop(true)
    expect(b.paper).toBe('#1a1f26')
    for (const g of b.grid) {
      expect(sum(g)).toBeGreaterThan(sum(b.paper))
      expect((sum(g) - sum(b.paper)) / 765).toBeLessThanOrEqual(0.2)
    }
  })
})
