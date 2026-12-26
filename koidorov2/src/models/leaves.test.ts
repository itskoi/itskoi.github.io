import { createHash } from 'node:crypto'
import { mulberry32 } from '../random'
import {
  ARROW_GREY,
  ATLAS,
  arrowLayout,
  BANDED,
  type Blade,
  bandedLayout,
  drawLeaves,
  frondLayout,
  inside,
  monsteraLayout,
  outline,
  PADDLE_CARD,
  paddleBlade,
  RECTS,
  SHAPES,
  sprig,
  tuftLayout,
  uv,
  VEIN_LIGHT,
  veins,
} from './leaves'

const KINDS = [
  'feather',
  'oval',
  'lance',
  'oblong',
  'ficus',
  'bamboo',
  'palmlet',
  'heart',
  'trifoliate',
  'toothed',
  'pinnate',
  'needles',
] as const

describe('leaf texture', () => {
  const rects = SHAPES.map((s) => RECTS[s])

  it('has the grass tuft, a leaf for each tree and the tropical leaves, seven rows of four cells', () => {
    expect(SHAPES).toContain('tuft')
    for (const s of KINDS) expect(SHAPES).toContain(s)
    for (const s of ['monstera', 'arrow', 'banded', 'paddle']) expect(SHAPES).toContain(s)
    expect(SHAPES).not.toContain('spray')
    expect(ATLAS).toEqual({ width: 1024, height: 1792 })
  })

  // Hash of every drawing call the texture made before the tropical leaves were added.
  const BEFORE = {
    calls: 37360,
    sha256: '30d0773151909318a6bf93a7cf63bd65c6f45a22933f0ada9da56de6c0814369',
  }

  it('draws every existing shape exactly as before', () => {
    const log: string[] = []
    const show = (a: unknown) => (typeof a === 'number' ? a.toFixed(3) : String(a))
    const ctx = new Proxy(
      {},
      {
        get:
          (_, key) =>
          (...args: unknown[]) =>
            log.push(`${String(key)}(${args.map(show).join(',')})`),
        set: (_, key, value) => {
          log.push(`${String(key)}=${String(value)}`)
          return true
        },
      },
    ) as CanvasRenderingContext2D
    drawLeaves(ctx)
    expect(log.length).toBeGreaterThan(BEFORE.calls)
    const head = log.slice(0, BEFORE.calls).join('\n')
    expect(createHash('sha256').update(head).digest('hex')).toBe(BEFORE.sha256)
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
    const blades = (shape: (typeof KINDS)[number]) => sprig(shape, mulberry32(7)).blades
    // Length over width, measured on the drawn outline.
    const extent = (kind: Parameters<typeof outline>[0], l: number, w: number) => {
      const pts = outline(kind, l, w)
      const xs = pts.map((p) => p.x)
      const ys = pts.map((p) => p.y)
      return {
        length: Math.max(0, ...ys) - Math.min(...ys),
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

    // Outermost points along the right edge: the tips of saw teeth.
    const teethOn = (pts: { x: number; y: number }[]) => {
      const right = pts.filter((p) => p.x > 0)
      return right.filter(
        (p, i) => i > 0 && i < right.length - 1 && p.x > right[i - 1].x && p.x > right[i + 1].x,
      ).length
    }

    it('draws a heart leaf about as long as wide, notched at its base', () => {
      const b = blades('heart')[0]
      expect(b.kind).toBe('heart')
      const e = extent('heart', b.l, b.w)
      expect(e.length / e.width).toBeGreaterThanOrEqual(0.85)
      expect(e.length / e.width).toBeLessThanOrEqual(1.2)
      // The midline meets the base end of the leaf above the lobes on either side of it.
      const lowest = Math.max(...e.pts.map((p) => p.y))
      const midline = e.pts.filter((p) => Math.abs(p.x) < e.width * 0.02)
      const notch = Math.max(...midline.map((p) => p.y))
      expect(lowest - notch).toBeGreaterThan(e.length * 0.05)
    })

    it('draws three-part leaves: three leaflets from one point, the middle one longest', () => {
      const groups = new Map<string, Blade[]>()
      for (const b of blades('trifoliate')) {
        const key = `${b.x.toFixed(1)},${b.y.toFixed(1)}`
        groups.set(key, [...(groups.get(key) ?? []), b])
      }
      expect(groups.size).toBe(3)
      for (const g of groups.values()) {
        expect(g).toHaveLength(3)
        const ls = g.map((b) => b.l).sort((a, b) => b - a)
        expect(ls[0]).toBeGreaterThan(ls[1])
        expect(g[0].l).toBe(ls[0])
      }
    })

    it('draws a small toothed leaf 1.3 to 1.9 times as long as wide, at least 8 teeth a side', () => {
      const b = blades('toothed')[0]
      expect(b.kind).toBe('toothed')
      const e = extent('toothed', b.l, b.w)
      expect(e.length / e.width).toBeGreaterThanOrEqual(1.3)
      expect(e.length / e.width).toBeLessThanOrEqual(1.9)
      expect(teethOn(e.pts)).toBeGreaterThanOrEqual(8)
    })

    it('lines each row leaf with at least 11 leaflets, in pairs with one at the tip', () => {
      const sp = sprig('pinnate', mulberry32(7))
      expect(sp.stalks.length).toBeGreaterThanOrEqual(1)
      for (const s of sp.stalks) {
        const [dx, dy] = [s.x1 - s.x0, s.y1 - s.y0]
        const len = Math.hypot(dx, dy)
        const on = sp.blades.filter(
          (b) => Math.abs((b.x - s.x0) * dy - (b.y - s.y0) * dx) / len < 0.5,
        )
        expect(on.length).toBeGreaterThanOrEqual(11)
        expect(on.length % 2).toBe(1)
        const tip = on.filter((b) => Math.hypot(b.x - s.x1, b.y - s.y1) < 0.5)
        expect(tip).toHaveLength(1)
      }
    })

    it('bristles a needle twig with at least 20 thin needles along one stalk', () => {
      const sp = sprig('needles', mulberry32(7))
      expect(sp.stalks).toHaveLength(1)
      const s = sp.stalks[0]
      expect(sp.blades.length).toBeGreaterThanOrEqual(20)
      for (const b of sp.blades) {
        expect(b.l / b.w).toBeGreaterThanOrEqual(8)
        expect(b.x).toBeCloseTo(s.x0)
        expect(b.y).toBeLessThanOrEqual(s.y0)
        expect(b.y).toBeGreaterThanOrEqual(s.y1)
      }
    })

    it('draws every blade at least 6 px wide', () => {
      for (const shape of KINDS)
        for (const b of blades(shape)) expect(b.w).toBeGreaterThanOrEqual(6)
    })
  })
})

describe('veins', () => {
  const blades = (k: (typeof KINDS)[number]) => sprig(k, mulberry32(7)).blades
  type P = { x: number; y: number }
  // Ray casting: is p inside the closed polygon?
  const inside = (poly: P[], p: P) => {
    let hit = false
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [a, b] = [poly[i], poly[j]]
      if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x)
        hit = !hit
    }
    return hit
  }

  it.each(['oval', 'oblong', 'ficus', 'heart', 'toothed', 'trifoliate'] as const)(
    'gives every %s blade a midrib, side veins inside it and two shades',
    (k) => {
      for (const b of blades(k)) {
        const v = veins(b)
        expect(v).not.toBeNull()
        if (!v) continue
        expect(v.midrib.from.y - v.midrib.to.y).toBeGreaterThan(b.l * 0.8)
        for (const side of [-1, 1])
          expect(v.side.filter((s) => Math.sign(s.to.x) === side).length).toBeGreaterThanOrEqual(3)
        const poly = outline(b.kind, b.l, b.w)
        for (const s of v.side)
          for (const p of [s.from, s.ctrl, s.to]) expect(inside(poly, p)).toBe(true)
        expect(Math.abs(v.halves[0] - v.halves[1])).toBeGreaterThanOrEqual(6)
      }
    },
  )

  it.each(['lance', 'bamboo', 'palmlet'] as const)(
    'gives every %s blade a midrib and two shades but no side veins',
    (k) => {
      for (const b of blades(k)) {
        const v = veins(b)
        expect(v).not.toBeNull()
        expect(v?.side).toEqual([])
        expect(Math.abs((v?.halves[0] ?? 0) - (v?.halves[1] ?? 0))).toBeGreaterThanOrEqual(6)
      }
    },
  )

  it.each(['feather', 'pinnate', 'needles'] as const)('leaves %s blades under 10 px plain', (k) => {
    for (const b of blades(k)) if (b.w < 10) expect(veins(b)).toBeNull()
  })
})

describe('tropical leaves', () => {
  type P = { x: number; y: number }
  const dist = (p: P, y: number) => Math.hypot(p.x, p.y - y)

  it('splits the Monstera leaf in from its edge and holes it beside the midrib', () => {
    const { outline: poly, slits, holes } = monsteraLayout()
    for (const side of [-1, 1]) {
      expect(slits.filter((s) => Math.sign(s[0].x) === side).length).toBeGreaterThanOrEqual(5)
      expect(holes.filter((h) => Math.sign(h.x) === side).length).toBeGreaterThanOrEqual(4)
    }
    for (const [in0, in1, out0, out1] of slits) {
      // The inner end lies inside the leaf, the outer end past its edge.
      for (const p of [in0, in1]) expect(inside(poly, p)).toBe(true)
      for (const p of [out0, out1]) expect(inside(poly, p)).toBe(false)
    }
    for (const h of holes) {
      const [c, s] = [Math.cos(h.angle), Math.sin(h.angle)]
      const rim = [
        { x: h.x + c * h.rx, y: h.y + s * h.rx },
        { x: h.x - c * h.rx, y: h.y - s * h.rx },
        { x: h.x - s * h.ry, y: h.y + c * h.ry },
        { x: h.x + s * h.ry, y: h.y - c * h.ry },
      ]
      for (const p of rim) {
        expect(inside(poly, p)).toBe(true)
        for (const sl of slits) expect(inside(sl, p)).toBe(false)
      }
    }
  })

  it("reaches the arrow leaf's lobes back past the stalk, with veins far paler than its blade", () => {
    const { outline: poly, midrib, side } = arrowLayout()
    const l = midrib.from.y - midrib.to.y
    expect(Math.max(...poly.map((p) => p.y))).toBeGreaterThan(midrib.from.y + l * 0.3)
    expect(ARROW_GREY.vein - ARROW_GREY.blade).toBeGreaterThanOrEqual(2 * VEIN_LIGHT)
    for (const v of side) expect(inside(poly, v.to)).toBe(true)
    expect(side.filter((v) => v.to.y > midrib.from.y).length).toBeGreaterThanOrEqual(2)
  })

  it('bands the Calathea leaf light and dark along its midrib, at least three turns a side', () => {
    const { bands } = bandedLayout()
    for (const side of [-1, 1]) {
      // The bands a line beside the midrib (a fifth of the leaf's width out) crosses, base first.
      const run = bands
        .filter((b) => b.side === side && b.l * Math.abs(Math.sin(b.angle)) > 0.2 * BANDED.w)
        .sort((a, b) => b.y - a.y)
      const turns = run
        .slice(1)
        .filter((b, i) => b.grey > BANDED.base !== run[i].grey > BANDED.base)
      expect(turns.length).toBeGreaterThanOrEqual(3)
    }
  })

  it('draws the paddle with side veins, long and narrow once on its card', () => {
    const b = paddleBlade()
    expect(veins(b)?.side.length).toBeGreaterThanOrEqual(20)
    expect(b.l / (b.w * PADDLE_CARD)).toBeGreaterThanOrEqual(2.5)
    expect(dist({ x: 0, y: -b.l }, 0)).toBeLessThanOrEqual(RECTS.paddle.h)
  })
})

describe('fern and grass', () => {
  const CELL = 256
  const tipOf = (x: number, y: number, angle: number, l: number) => ({
    x: x + Math.sin(angle) * l,
    y: y - Math.cos(angle) * l,
  })
  const inCell = (p: { x: number; y: number }) => p.x >= 0 && p.x <= CELL && p.y >= 0 && p.y <= CELL

  it('lays the fern frond out as tapering, lobed leaflet pairs inside its cell', () => {
    const { pinnae } = frondLayout(mulberry32(7))
    const pairs = new Map<number, number[]>()
    for (const p of pinnae) pairs.set(p.y, [...(pairs.get(p.y) ?? []), p.l])
    const lengths = [...pairs.entries()].sort((a, b) => b[0] - a[0]).map(([, ls]) => ls)
    expect(lengths.length).toBeGreaterThanOrEqual(12)
    for (const ls of lengths) expect(ls).toHaveLength(2)
    for (let i = 1; i < lengths.length; i++)
      expect(lengths[i][0]).toBeLessThanOrEqual(lengths[i - 1][0])
    for (const p of pinnae) {
      for (const side of [-1, 1])
        expect(p.lobes.filter((l) => Math.sign(l.angle) === side).length).toBeGreaterThanOrEqual(3)
      expect(inCell(tipOf(p.x, p.y, p.angle, p.l))).toBe(true)
    }
  })

  it('draws the lawn tuft as at least 14 fine blades', () => {
    const blades = tuftLayout(mulberry32(7))
    expect(blades.length).toBeGreaterThanOrEqual(14)
    // The old blades were 5.5% of the cell's drawing height wide, over 5% of the cell.
    for (const b of blades) expect(b.w).toBeLessThan(CELL * 0.045)
  })

  it('gives every lawn grass blade a lighter centre line, inside its cell', () => {
    const blades = tuftLayout(mulberry32(7))
    expect(blades.length).toBeGreaterThan(0)
    for (const b of blades) {
      expect(b.line).toBeGreaterThan(b.fill)
      expect(inCell(tipOf(b.x, b.y, b.angle, b.l))).toBe(true)
    }
  })
})
