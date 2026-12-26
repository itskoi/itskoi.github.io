import { CanvasTexture, LinearMipmapLinearFilter, SRGBColorSpace } from 'three'
import { mulberry32, type Rand } from '../random'

// Every cut-out shape the garden uses, drawn white once at startup into one texture:
// colour comes from vertex and instance colours, so one texture serves every species.
export const SHAPES = [
  'leaf',
  'frond',
  'blossom',
  'floret',
  'plume',
  'narrow',
  'white',
  'petal',
  'tuft',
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
export type Shape = (typeof SHAPES)[number]
export type Rect = { x: number; y: number; w: number; h: number }

export const ATLAS = { width: 1024, height: 1536 }
const CELL = 256
const PAD = 6

export const RECTS = Object.fromEntries(
  SHAPES.map((s, i) => [s, { x: (i % 4) * CELL, y: Math.floor(i / 4) * CELL, w: CELL, h: CELL }]),
) as Record<Shape, Rect>

// Shapes drawn around their middle rather than standing on their base.
export const CENTRED: readonly Shape[] = ['blossom', 'floret']

// Texture coordinates of a shape; the canvas is flipped on upload, so v counts from the bottom.
export function uv(shape: Shape) {
  const r = RECTS[shape]
  if (shape === 'white') {
    const u = (r.x + r.w / 2) / ATLAS.width
    const v = 1 - (r.y + r.h / 2) / ATLAS.height
    return { u0: u, v0: v, u1: u, v1: v }
  }
  return {
    u0: r.x / ATLAS.width,
    u1: (r.x + r.w) / ATLAS.width,
    v0: 1 - (r.y + r.h) / ATLAS.height,
    v1: 1 - r.y / ATLAS.height,
  }
}

type Ctx = CanvasRenderingContext2D

// One leaf blade pointing up from (0,0), length l, width w; the caller sets the transform.
function blade(ctx: Ctx, l: number, w: number) {
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.quadraticCurveTo(w, -l * 0.45, 0, -l)
  ctx.quadraticCurveTo(-w, -l * 0.45, 0, 0)
  ctx.fill()
}

function at(ctx: Ctx, x: number, y: number, angle: number, draw: () => void) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(angle)
  draw()
  ctx.restore()
}

function stem(ctx: Ctx, x0: number, y0: number, x1: number, y1: number, width: number) {
  ctx.lineWidth = width
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(x0, y0)
  ctx.lineTo(x1, y1)
  ctx.stroke()
}

// A sprig: a twig with a handful of leaves, so one card reads as a small cluster.
function leaf(ctx: Ctx, r: Rect, rand: Rand) {
  const [cx, by, h] = [r.x + r.w / 2, r.y + r.h - PAD, r.h - PAD * 2]
  ctx.strokeStyle = '#b8b8b8'
  stem(ctx, cx, by, cx, by - h * 0.7, 4)
  for (let i = 0; i < 9; i++) {
    const t = 0.15 + (i / 8) * 0.6
    const side = i === 8 ? 0 : i % 2 ? 1 : -1
    const shade = 210 + Math.floor(rand() * 45)
    ctx.fillStyle = `rgb(${shade},${shade},${shade})`
    at(ctx, cx, by - h * t, side * (0.8 + rand() * 0.4), () =>
      blade(ctx, h * (0.26 + rand() * 0.06) * (1 - t * 0.3), h * 0.09),
    )
  }
}

// A fern frond: leaflet pairs along a stalk, shrinking toward the tip, each leaflet lobed.
function frond(ctx: Ctx, r: Rect, rand: Rand) {
  const { stalk, pinnae } = frondLayout(rand)
  ctx.strokeStyle = '#c8c8c8'
  stem(ctx, r.x + stalk.x0, r.y + stalk.y0, r.x + stalk.x1, r.y + stalk.y1, stalk.width)
  for (const p of pinnae)
    at(ctx, r.x + p.x, r.y + p.y, p.angle, () => {
      ctx.fillStyle = `rgb(${p.shade},${p.shade},${p.shade})`
      blade(ctx, p.l, p.l * 0.16)
      for (const lobe of p.lobes)
        at(ctx, 0, -p.l * lobe.u, lobe.angle, () => blade(ctx, lobe.l, lobe.w))
    })
}

function petals(ctx: Ctx, x: number, y: number, size: number, count: number) {
  for (let i = 0; i < count; i++)
    at(ctx, x, y, (i / count) * Math.PI * 2, () => blade(ctx, size, size * 0.55))
}

// A cluster of five-petal flowers (phượng bloom, mai, đào).
function blossom(ctx: Ctx, r: Rect, rand: Rand) {
  const [cx, cy] = [r.x + r.w / 2, r.y + r.h / 2]
  for (let i = 0; i < 6; i++) {
    const a = rand() * Math.PI * 2
    const d = i === 0 ? 0 : r.w * (0.18 + rand() * 0.14)
    const size = r.w * (0.13 + rand() * 0.05)
    ctx.fillStyle = '#ffffff'
    petals(ctx, cx + Math.cos(a) * d, cy + Math.sin(a) * d, size, 5)
    ctx.fillStyle = '#9a9a9a'
    ctx.beginPath()
    ctx.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, size * 0.18, 0, Math.PI * 2)
    ctx.fill()
  }
}

// A burst of tiny star florets (allium heads, small daisies).
function floret(ctx: Ctx, r: Rect, rand: Rand) {
  const [cx, cy] = [r.x + r.w / 2, r.y + r.h / 2]
  ctx.fillStyle = '#ffffff'
  for (let i = 0; i < 9; i++) {
    const a = rand() * Math.PI * 2
    const d = i === 0 ? 0 : r.w * (0.15 + rand() * 0.22)
    petals(ctx, cx + Math.cos(a) * d, cy + Math.sin(a) * d, r.w * 0.08, 6)
  }
}

// A feathery seed head: short barbs angled up along a stem.
function plume(ctx: Ctx, r: Rect, rand: Rand) {
  const [cx, by, h] = [r.x + r.w / 2, r.y + r.h - PAD, r.h - PAD * 2]
  ctx.strokeStyle = '#ffffff'
  stem(ctx, cx, by, cx, by - h, 4)
  for (let i = 0; i < 40; i++) {
    const t = 0.15 + rand() * 0.85
    const side = rand() < 0.5 ? -1 : 1
    const l = h * 0.16 * Math.sin(Math.PI * t)
    const y = by - h * t
    stem(ctx, cx, y, cx + side * l * 0.6, y - l, 2)
  }
}

// Three long narrow leaves fanning from one point (tre).
function narrow(ctx: Ctx, r: Rect, rand: Rand) {
  const [cx, by, h] = [r.x + r.w / 2, r.y + r.h - PAD, r.h - PAD * 2]
  for (let i = 0; i < 3; i++) {
    const shade = 220 + Math.floor(rand() * 35)
    ctx.fillStyle = `rgb(${shade},${shade},${shade})`
    at(ctx, cx, by, (i - 1) * 0.45, () => blade(ctx, h * 0.95, h * 0.09))
  }
}

// One broad petal, for flowers built petal by petal (coneflower).
function petal(ctx: Ctx, r: Rect) {
  ctx.fillStyle = '#ffffff'
  at(ctx, r.x + r.w / 2, r.y + r.h - PAD, 0, () => blade(ctx, r.h - PAD * 2, r.w * 0.3))
}

// A grass tuft: eight curved blades of mixed length fanning from one root, each with a light
// centre line.
function tuft(ctx: Ctx, r: Rect, rand: Rand) {
  for (const b of tuftLayout(rand))
    at(ctx, r.x + b.x, r.y + b.y, b.angle, () => {
      ctx.fillStyle = `rgb(${b.fill},${b.fill},${b.fill})`
      blade(ctx, b.l, b.w)
      ctx.strokeStyle = `rgb(${b.line},${b.line},${b.line})`
      stem(ctx, 0, -b.l * 0.04, 0, -b.l * 0.9, Math.max(1.2, H * 0.012))
    })
}

export type Outline = 'oval' | 'lance' | 'oblong' | 'ficus' | 'leaflet' | 'toothed' | 'heart'
type Point = { x: number; y: number }

// Half-width at t (0 at the base, 1 at the tip), as a share of the blade's widest half-width.
const PROFILE: Record<Outline, (t: number) => number> = {
  oval: (t) => Math.sin(Math.PI * t) ** 0.75,
  lance: (t) => (t < 1 / 3 ? (t * 3) ** 0.6 : ((1 - t) * 1.5) ** 1.1),
  oblong: (t) => Math.min(1, (t / 0.3) ** 0.5, ((1 - t) / 0.3) ** 0.55),
  // A rounded body ending in a short drip tip over the last tenth.
  ficus: (t) =>
    Math.max(
      Math.sqrt(Math.max(0, 1 - ((t - 0.45) / 0.46) ** 2)),
      t < 1 ? (0.08 * (1 - t)) / 0.1 : 0,
    ),
  leaflet: (t) => Math.sin(Math.PI * t) ** 0.6,
  // Birch: widest a third of the way up, drawn out to a long point.
  toothed: (t) => (t < 0.35 ? (t / 0.35) ** 0.6 : ((1 - t) / 0.65) ** 1.3),
  heart: () => 1, // drawn by its own curve in outline()
}
const TEETH: Partial<Record<Outline, number>> = { oval: 14, toothed: 10 } // per side

// A blade's outline pointing up from (0,0) to (0,-l), widest w across, as points in order.
export function outline(kind: Outline, l: number, w: number): Point[] {
  if (kind === 'heart')
    // The heart curve, notch at the stalk and point at the tip; its lobes reach back past the stalk.
    return Array.from({ length: 80 }, (_, i) => {
      const a = (i / 80) * Math.PI * 2
      const hx = 16 * Math.sin(a) ** 3
      const hy = 13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)
      return { x: (hx / 32) * w, y: (-(5 - hy) / 20) * l * 0.82 }
    })
  const teeth = TEETH[kind] ?? 0
  const n = teeth ? teeth * 4 : 40
  const half = Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n
    // Saw teeth: every other sample sits a little inside the profile.
    const tooth = teeth && i % 2 === 1 ? 0.86 : 1
    return { x: (w / 2) * PROFILE[kind](t) * tooth, y: -l * t }
  })
  return [
    ...half,
    ...half
      .slice(1, -1)
      .reverse()
      .map((p) => ({ x: -p.x, y: p.y })),
  ]
}

export type Pinna = {
  x: number
  y: number
  angle: number
  l: number
  shade: number
  lobes: { u: number; angle: number; l: number; w: number }[]
}

// The fern frond within its cell: pairs of leaflets, each lobed along both edges.
export function frondLayout(rand: Rand): { stalk: Stalk; pinnae: Pinna[] } {
  const pinnae: Pinna[] = []
  for (let i = 0; i < 14; i++) {
    const t = 0.1 + (i / 13) * 0.84
    const l = H * 0.29 * (1 - t * 0.85)
    const shade = 215 + Math.floor(rand() * 35)
    const lobes = [0, 1, 2, 3].flatMap((k) => {
      const u = 0.18 + k * 0.2
      return [-1, 1].map((side) => ({
        u,
        angle: side * 1.1,
        l: l * 0.2 * (1 - u * 0.5),
        w: l * 0.12,
      }))
    })
    for (const side of [-1, 1])
      pinnae.push({ x: BASE.x, y: BASE.y - H * t, angle: side * 1.3, l, shade, lobes })
  }
  return { stalk: { x0: BASE.x, y0: BASE.y, x1: BASE.x, y1: BASE.y - H * 0.95, width: 3 }, pinnae }
}

export type GrassBlade = {
  x: number
  y: number
  angle: number
  l: number
  w: number
  fill: number
  line: number
}

// The lawn tuft within its cell; each blade is filled a little dark so its centre line shows.
export function tuftLayout(rand: Rand): GrassBlade[] {
  // spike: finer, fuller lawn tuft
  return Array.from({ length: 14 }, (_, i) => {
    const angle = (i / 13 - 0.5) * 1.4 + (rand() - 0.5) * 0.2
    const shade = 215 + Math.floor(rand() * 40)
    // Long blades in the middle would leave the cell when tilted, so the outer ones are shorter.
    const l = H * (0.62 + rand() * 0.38) * (1 - Math.abs(angle) * 0.6)
    return {
      x: BASE.x + (i / 13 - 0.5) * H * 0.12,
      y: BASE.y,
      angle,
      l: l * (0.75 + rand() * 0.25),
      w: H * 0.036,
      fill: shade - 30,
      line: shade,
    }
  })
}

export type Blade = { x: number; y: number; angle: number; l: number; w: number; kind: Outline }
export type Stalk = { x0: number; y0: number; x1: number; y1: number; width: number }
type Curve = { from: Point; ctrl: Point; to: Point }
// A blade's veins in its own frame (base at 0,0, tip up at 0,-l), and the grey offsets its two
// halves are filled with. Veins are drawn paler than the blade so they read on deep greens.
export type Veins = { midrib: { from: Point; to: Point }; side: Curve[]; halves: [number, number] }
const VEIN_LIGHT = 12

// The right-hand edge of a left-right symmetric outline at height y.
function halfWidth(pts: Point[], y: number) {
  let x = 0
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [a, b] = [pts[i], pts[j]]
    if (a.y > y !== b.y > y) x = Math.max(x, a.x + ((y - a.y) * (b.x - a.x)) / (b.y - a.y))
  }
  return x
}

// Blades under 10 px stay plain; side veins only on broad blades, where they have room to show.
export function veins(b: Blade): Veins | null {
  if (b.w < 10) return null
  const heart = b.kind === 'heart'
  const base = heart ? -b.l * 0.02 : 0
  const tip = heart ? -b.l * 0.86 : -b.l * 0.96
  const side: Curve[] = []
  if (b.w >= 18 && b.l < b.w * 4) {
    const pts = outline(b.kind, b.l, b.w)
    const n = b.l > 70 ? 6 : 4
    for (let i = 0; i < n; i++) {
      const y = base + (tip - base) * (0.14 + (i / n) * 0.72)
      // Each vein runs up and out toward the edge, stopping short of it where it ends.
      const first = 0.82 * halfWidth(pts, y)
      const reach = Math.min(first, 0.82 * halfWidth(pts, y - first * 0.85))
      for (const s of [-1, 1])
        side.push({
          from: { x: 0, y },
          ctrl: { x: s * reach * 0.5, y: y - reach * 0.35 },
          to: { x: s * reach, y: y - reach * 0.85 },
        })
    }
  }
  return { midrib: { from: { x: 0, y: base }, to: { x: 0, y: tip } }, side, halves: [-28, -46] }
}
export type Sprig = { stalks: Stalk[]; blades: Blade[] }

const H = CELL - PAD * 2
const BASE = { x: CELL / 2, y: CELL - PAD }

// Leaves along a stalk from the base, alternating sides, each angled out by `spread`.
function alongStalk(
  kind: Outline,
  count: number,
  stalkLength: number,
  l: number,
  w: number,
  spread: number,
  rand: Rand,
): Sprig {
  const top = BASE.y - stalkLength
  const blades: Blade[] = []
  for (let i = 0; i < count; i++) {
    const t = 0.25 + (i / Math.max(1, count - 1)) * 0.75
    const side = i % 2 ? 1 : -1
    const scale = 1 - t * 0.25
    blades.push({
      x: BASE.x,
      y: BASE.y - stalkLength * t,
      angle: side * (spread + (rand() - 0.5) * 0.2),
      l: l * scale,
      w: w * scale,
      kind,
    })
  }
  blades.push({ x: BASE.x, y: top, angle: 0, l, w, kind })
  return { stalks: [{ x0: BASE.x, y0: BASE.y, x1: BASE.x, y1: top, width: 4 }], blades }
}

// The sprig each tree leaf shape draws, in cell pixels from the cell's top left.
export function sprig(
  shape: Exclude<
    Shape,
    'leaf' | 'frond' | 'blossom' | 'floret' | 'plume' | 'narrow' | 'white' | 'petal' | 'tuft'
  >,
  rand: Rand,
): Sprig {
  if (shape === 'bamboo') {
    // A thin twig with narrow leaves hanging off its outer part, all pointing on toward its tip
    // like the fingers of a hand, the way bamboo leaves droop in layered sprays.
    const stalk = H * 0.45
    const n = 7
    const blades: Blade[] = Array.from({ length: n }, (_, i) => {
      const t = 0.2 + (i / (n - 1)) * 0.8
      const side = i % 2 ? 1 : -1
      const l = H * (0.58 - 0.06 * t)
      return {
        x: BASE.x,
        y: BASE.y - stalk * t,
        angle: side * (0.62 - 0.5 * t) + (rand() - 0.5) * 0.1,
        l,
        w: l / 8,
        kind: 'lance',
      }
    })
    return {
      stalks: [{ x0: BASE.x, y0: BASE.y, x1: BASE.x, y1: BASE.y - stalk, width: 3 }],
      blades,
    }
  }
  if (shape === 'palmlet') {
    // One side of a stretch of palm frond: a comb of long leaflets rising from the base line,
    // all leaning toward the frond's tip (+x).
    const n = 13
    const blades: Blade[] = Array.from({ length: n }, (_, i) => ({
      x: PAD + 6 + (i / (n - 1)) * (CELL - PAD * 2 - 80),
      y: BASE.y,
      angle: 0.3 + (rand() - 0.5) * 0.08,
      l: H * 0.98,
      w: 22,
      kind: 'lance',
    }))
    return { stalks: [], blades }
  }
  if (shape === 'needles') {
    // A pine twig: a short stalk bristling with long thin needles, all swept toward its tip.
    const len = H * 0.55
    const blades: Blade[] = Array.from({ length: 34 }, (_, j) => {
      const u = 0.2 + 0.8 * (j / 33)
      const side = j % 2 ? 1 : -1
      return {
        x: BASE.x,
        y: BASE.y - len * u,
        angle: side * (0.25 + 0.55 * rand()) * (1.1 - u * 0.5),
        l: H * (0.3 + 0.12 * rand()),
        w: 6,
        kind: 'leaflet',
      }
    })
    return { stalks: [{ x0: BASE.x, y0: BASE.y, x1: BASE.x, y1: BASE.y - len, width: 4 }], blades }
  }
  if (shape === 'heart') return alongStalk('heart', 4, H * 0.5, H * 0.25, H * 0.25, 1.2, rand)
  if (shape === 'toothed')
    return alongStalk('toothed', 7, H * 0.55, H * 0.25, (H * 0.25) / 1.6, 0.9, rand)
  if (shape === 'trifoliate') {
    // Three leaves, each three leaflets from the end of its own stalk, the middle one longest.
    const top = BASE.y - H * 0.42
    const fork = BASE.y - H * 0.2
    const stalks: Stalk[] = [{ x0: BASE.x, y0: BASE.y, x1: BASE.x, y1: top, width: 4 }]
    const ends: [number, number, number][] = [[BASE.x, top, 0]]
    for (const a of [-1, 1]) {
      const [x, y] = [BASE.x + Math.sin(a) * H * 0.1, fork - Math.cos(a) * H * 0.1]
      stalks.push({ x0: BASE.x, y0: fork, x1: x, y1: y, width: 3 })
      ends.push([x, y, a])
    }
    const blades: Blade[] = []
    const l = H * 0.24
    for (const [x, y, a] of ends)
      for (const [da, k] of [
        [0, 1],
        [-0.8, 0.78],
        [0.8, 0.78],
      ])
        blades.push({
          x,
          y,
          angle: a + da + (rand() - 0.5) * 0.1,
          l: l * k,
          w: (l * k) / 2.3,
          kind: 'toothed',
        })
    return { stalks, blades }
  }
  if (shape === 'pinnate') {
    // Two leaves, each six pairs of leaflets along a stalk and one at its tip.
    const stalks: Stalk[] = []
    const blades: Blade[] = []
    const [len, l] = [H * 0.82, H * 0.13]
    for (const a of [-0.32, 0.32]) {
      const [dx, dy] = [Math.sin(a), -Math.cos(a)]
      stalks.push({
        x0: BASE.x,
        y0: BASE.y,
        x1: BASE.x + dx * len,
        y1: BASE.y + dy * len,
        width: 3,
      })
      const leaflet = (u: number, angle: number): Blade => ({
        x: BASE.x + dx * len * u,
        y: BASE.y + dy * len * u,
        angle,
        l,
        w: l / 3,
        kind: 'leaflet',
      })
      for (let j = 0; j < 6; j++)
        for (const side of [-1, 1]) blades.push(leaflet(0.25 + (j / 5) * 0.65, a + side * 1.05))
      blades.push(leaflet(1, a))
    }
    return { stalks, blades }
  }
  if (shape === 'oval')
    return alongStalk('oval', 6, H * 0.5, H * 0.28, (H * 0.28) / 2.2, 0.95, rand)
  if (shape === 'lance')
    return alongStalk('lance', 8, H * 0.55, H * 0.36, (H * 0.36) / 5, 0.8, rand)
  if (shape === 'oblong')
    return alongStalk('oblong', 4, H * 0.5, H * 0.42, (H * 0.42) / 2.4, 1.0, rand)
  if (shape === 'ficus') {
    // Leaves crowd the end of a short twig, as on a fig.
    const top = BASE.y - H * 0.38
    const blades: Blade[] = [-1.45, -0.75, 0, 0.75, 1.45].map((a, i) => ({
      x: BASE.x,
      y: top + (i % 2) * 8,
      angle: a + (rand() - 0.5) * 0.15,
      l: H * 0.4 * (1 - Math.abs(a) * 0.15),
      w: (H * 0.4 * (1 - Math.abs(a) * 0.15)) / 1.7,
      kind: 'ficus',
    }))
    return { stalks: [{ x0: BASE.x, y0: BASE.y, x1: BASE.x, y1: top, width: 5 }], blades }
  }
  // feather: a bipinnate leaf, side stalks off a central one, each lined with leaflet pairs.
  const top = BASE.y - H * 0.95
  const stalks: Stalk[] = [{ x0: BASE.x, y0: BASE.y, x1: BASE.x, y1: top, width: 3 }]
  const blades: Blade[] = []
  const pinnae = 8
  for (let k = 0; k < pinnae; k++) {
    const t = 0.18 + (k / (pinnae - 1)) * 0.74
    const side = k % 2 ? 1 : -1
    const len = H * 0.42 * (1 - t * 0.45)
    const a = side * (1.05 - t * 0.35)
    const [x0, y0] = [BASE.x, BASE.y - H * 0.95 * t]
    const [dx, dy] = [Math.sin(a), -Math.cos(a)]
    stalks.push({ x0, y0, x1: x0 + dx * len, y1: y0 + dy * len, width: 2 })
    const pairs = 14
    for (let j = 0; j < pairs; j++) {
      const u = 0.1 + (j / (pairs - 1)) * 0.88
      const l = 15 * (1 - u * 0.3)
      for (const s of [-1, 1])
        blades.push({
          x: x0 + dx * len * u,
          y: y0 + dy * len * u,
          angle: a + s * 1.15,
          l,
          w: 6,
          kind: 'leaflet',
        })
    }
  }
  return { stalks, blades }
}

function drawSprig(ctx: Ctx, r: Rect, sp: Sprig, rand: Rand) {
  ctx.strokeStyle = '#b8b8b8'
  for (const s of sp.stalks) stem(ctx, r.x + s.x0, r.y + s.y0, r.x + s.x1, r.y + s.y1, s.width)
  for (const b of sp.blades) {
    const shade = 205 + Math.floor(rand() * 50)
    ctx.fillStyle = `rgb(${shade},${shade},${shade})`
    at(ctx, r.x + b.x, r.y + b.y, b.angle, () => {
      const pts = outline(b.kind, b.l, b.w)
      ctx.beginPath()
      ctx.moveTo(pts[0].x, pts[0].y)
      for (const p of pts.slice(1)) ctx.lineTo(p.x, p.y)
      ctx.closePath()
      ctx.fill()
      const v = veins(b)
      if (!v) return
      const grey = (g: number) => `rgb(${g},${g},${g})`
      ctx.save()
      ctx.clip()
      ctx.fillStyle = grey(shade + v.halves[0])
      ctx.fillRect(-b.w, -b.l * 1.2, b.w * 2, b.l * 1.4)
      ctx.fillStyle = grey(shade + v.halves[1])
      ctx.fillRect(0, -b.l * 1.2, b.w, b.l * 1.4)
      ctx.strokeStyle = grey(Math.min(255, shade + VEIN_LIGHT))
      ctx.lineCap = 'round'
      ctx.lineWidth = Math.max(1.2, b.w / 16)
      ctx.beginPath()
      ctx.moveTo(v.midrib.from.x, v.midrib.from.y)
      ctx.lineTo(v.midrib.to.x, v.midrib.to.y)
      ctx.stroke()
      ctx.lineWidth = Math.max(0.9, b.w / 30)
      ctx.beginPath()
      for (const c of v.side) {
        ctx.moveTo(c.from.x, c.from.y)
        ctx.quadraticCurveTo(c.ctrl.x, c.ctrl.y, c.to.x, c.to.y)
      }
      ctx.stroke()
      ctx.restore()
    })
  }
}

export function drawLeaves(ctx: Ctx) {
  const rand = mulberry32(7)
  leaf(ctx, RECTS.leaf, rand)
  frond(ctx, RECTS.frond, rand)
  blossom(ctx, RECTS.blossom, rand)
  floret(ctx, RECTS.floret, rand)
  plume(ctx, RECTS.plume, rand)
  narrow(ctx, RECTS.narrow, rand)
  petal(ctx, RECTS.petal)
  tuft(ctx, RECTS.tuft, rand)
  for (const shape of [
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
  ] as const)
    drawSprig(ctx, RECTS[shape], sprig(shape, rand), rand)
  const w = RECTS.white
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(w.x, w.y, w.w, w.h)
}

export function leafTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = ATLAS.width
  canvas.height = ATLAS.height
  const ctx = canvas.getContext('2d')
  if (ctx) drawLeaves(ctx)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.minFilter = LinearMipmapLinearFilter
  texture.anisotropy = 4
  return texture
}
