import { mulberry32 } from '../random'
import { ATLAS, drawLeaves, outline, RECTS, SHAPES, sprig, uv } from './leaves'

describe('leaf texture', () => {
  const rects = SHAPES.map((s) => RECTS[s])

  it('has the grass tuft and a leaf for each tree, in a square texture', () => {
    expect(SHAPES).toContain('tuft')
    for (const s of ['feather', 'oval', 'lance', 'oblong', 'ficus', 'bamboo', 'palmlet'] as const)
      expect(SHAPES).toContain(s)
    expect(SHAPES).not.toContain('spray')
    expect(ATLAS).toEqual({ width: 1024, height: 1024 })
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

  describe('tree leaves', () => {
    const KINDS = ['feather', 'oval', 'lance', 'oblong', 'ficus', 'bamboo', 'palmlet'] as const
    const blades = (shape: (typeof KINDS)[number]) => sprig(shape, mulberry32(7)).blades
    // Length over width, measured on the drawn outline.
    const extent = (kind: Parameters<typeof outline>[0], l: number, w: number) => {
      const pts = outline(kind, l, w)
      const xs = pts.map((p) => p.x)
      return {
        length: -Math.min(...pts.map((p) => p.y)),
        width: Math.max(...xs) - Math.min(...xs),
        pts,
      }
    }
    const own = {
      feather: 'leaflet',
      oval: 'oval',
      lance: 'lance',
      oblong: 'oblong',
      ficus: 'ficus',
    } as const

    it('lays out at least 80 leaflets on the feathery leaf', () => {
      expect(blades('feather').length).toBeGreaterThanOrEqual(80)
    })

    it('gives each broadleaf sprig blades of its own outline', () => {
      for (const [shape, kind] of Object.entries(own))
        for (const b of blades(shape as keyof typeof own)) expect(b.kind).toBe(kind)
    })

    it('draws a toothed oval leaf 1.8 to 2.6 times as long as wide', () => {
      const b = blades('oval')[0]
      const e = extent('oval', b.l, b.w)
      expect(e.length / e.width).toBeGreaterThanOrEqual(1.8)
      expect(e.length / e.width).toBeLessThanOrEqual(2.6)
      const right = e.pts.filter((p) => p.x > 0)
      const teeth = right.filter(
        (p, i) => i > 0 && i < right.length - 1 && p.x > right[i - 1].x && p.x > right[i + 1].x,
      )
      expect(teeth.length).toBeGreaterThanOrEqual(12)
    })

    it('draws the long, oblong and fig leaves in their proportions', () => {
      const b = (shape: keyof typeof own) => blades(shape)[0]
      const r = (shape: keyof typeof own) => {
        const e = extent(own[shape], b(shape).l, b(shape).w)
        return e.length / e.width
      }
      expect(r('lance')).toBeGreaterThanOrEqual(4)
      expect(r('oblong')).toBeGreaterThanOrEqual(2)
      expect(r('oblong')).toBeLessThanOrEqual(2.8)
      expect(r('ficus')).toBeGreaterThanOrEqual(1.4)
      expect(r('ficus')).toBeLessThanOrEqual(2)
      const longest = (shape: keyof typeof own) => Math.max(...blades(shape).map((x) => x.l))
      for (const other of ['feather', 'oval', 'lance', 'ficus'] as const)
        expect(longest('oblong')).toBeGreaterThan(longest(other))
    })

    it('narrows the fig leaf to a point over its last tenth', () => {
      const e = extent('ficus', 100, 60)
      const widest = Math.max(...e.pts.map((p) => p.x))
      for (const p of e.pts.filter((q) => q.y <= -90))
        expect(Math.abs(p.x)).toBeLessThan(widest * 0.3)
    })

    it('hangs at least 5 narrow bamboo leaves off a twig, all pointing on along it', () => {
      const bs = blades('bamboo')
      expect(bs.length).toBeGreaterThanOrEqual(5)
      for (const b of bs) {
        expect(b.l / b.w).toBeGreaterThanOrEqual(7)
        expect(Math.abs(b.angle)).toBeLessThanOrEqual(0.7)
      }
    })

    it('combs at least 9 long palm leaflets, all leaning the same way', () => {
      const bs = blades('palmlet')
      expect(bs.length).toBeGreaterThanOrEqual(9)
      const angles = bs.map((b) => b.angle)
      for (const b of bs) expect(b.l / b.w).toBeGreaterThanOrEqual(8)
      expect(Math.min(...angles)).toBeGreaterThan(0)
      expect(Math.max(...angles) - Math.min(...angles)).toBeLessThan(0.1)
    })

    it('draws every blade at least 6 px wide', () => {
      for (const shape of KINDS)
        for (const b of blades(shape)) expect(b.w).toBeGreaterThanOrEqual(6)
    })
  })
})
