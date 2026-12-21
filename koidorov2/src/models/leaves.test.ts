import { ATLAS, drawLeaves, RECTS, SHAPES, uv } from './leaves'

describe('leaf texture', () => {
  const rects = SHAPES.map((s) => RECTS[s])

  it('has the grass tuft and the leaf spray', () => {
    expect(SHAPES).toContain('tuft')
    expect(SHAPES).toContain('spray')
  })

  it('keeps every shape inside the texture', () => {
    for (const r of rects) {
      expect(r.x).toBeGreaterThanOrEqual(0)
      expect(r.y).toBeGreaterThanOrEqual(0)
      expect(r.x + r.w).toBeLessThanOrEqual(ATLAS.width)
      expect(r.y + r.h).toBeLessThanOrEqual(ATLAS.height)
    }
  })

  it('never overlaps two shapes', () => {
    rects.forEach((a, i) => {
      for (const b of rects.slice(i + 1)) {
        const apart = a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y
        expect(apart).toBe(true)
      }
    })
  })

  it('samples solid parts from the middle of an opaque white patch', () => {
    const calls: { style: string; rect: number[] }[] = []
    let style = ''
    const ctx = new Proxy(
      {},
      {
        get: (_, key) =>
          key === 'fillRect'
            ? (...rect: number[]) => calls.push({ style, rect })
            : key === 'fillStyle'
              ? style
              : () => {},
        set: (_, key, value) => {
          if (key === 'fillStyle') style = value
          return true
        },
      },
    ) as CanvasRenderingContext2D
    drawLeaves(ctx)
    const w = RECTS.white
    expect(calls).toContainEqual({ style: '#ffffff', rect: [w.x, w.y, w.w, w.h] })
    const p = uv('white')
    expect(p.u0 * ATLAS.width).toBeCloseTo(w.x + w.w / 2)
    expect((1 - p.v0) * ATLAS.height).toBeCloseTo(w.y + w.h / 2)
  })
})
