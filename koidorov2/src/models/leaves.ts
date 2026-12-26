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
  'monstera',
  'arrow',
  'banded',
  'paddle',
] as const
export type Shape = (typeof SHAPES)[number]
export type Rect = { x: number; y: number; w: number; h: number }

export const ATLAS = { width: 1024, height: 1792 }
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
    // Rounded as the geometry stores it, so a solid vertex compares equal to the patch.
    const u = Math.fround((r.x + r.w / 2) / ATLAS.width)
    const v = Math.fround(1 - (r.y + r.h / 2) / ATLAS.height)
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

export type Outline =
  | 'oval'
  | 'lance'
  | 'oblong'
  | 'ficus'
  | 'leaflet'
  | 'toothed'
  | 'heart'
  | 'arrow'
  | 'paddle'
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
  arrow: () => 1, // drawn by its own curve in outline()
  // Blunt at both ends with long straight sides, like a banana leaf.
  paddle: (t) => Math.min(1, (t / 0.1) ** 0.5, ((1 - t) / 0.2) ** 0.6),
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
  if (kind === 'arrow') {
    // Right half from the tip down round a back lobe to the notch, mirrored, then smoothed.
    const half = ARROW_HALF.map(([x, y]) => ({ x: (x * w) / 2, y: y * l }))
    const left = half
      .slice(1, -1)
      .reverse()
      .map((p) => ({ x: -p.x, y: p.y }))
    return chaikin([...half, ...left], 3)
  }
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
export const VEIN_LIGHT = 12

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
    const paddle = b.kind === 'paddle'
    const n = paddle ? 18 : b.l > 70 ? 6 : 4
    const rise = paddle ? 0.08 : 0.85 // how far up a vein runs per unit out
    for (let i = 0; i < n; i++) {
      const y = base + (tip - base) * (0.14 + (i / n) * 0.72)
      // Each vein runs up and out toward the edge, stopping short of it where it ends.
      const first = 0.82 * halfWidth(pts, y)
      const reach = Math.min(first, 0.82 * halfWidth(pts, y - first * rise))
      for (const s of [-1, 1])
        side.push({
          from: { x: 0, y },
          ctrl: { x: s * reach * 0.5, y: y - reach * (paddle ? rise * 0.41 : 0.35) },
          to: { x: s * reach, y: y - reach * rise },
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
    | 'leaf'
    | 'frond'
    | 'blossom'
    | 'floret'
    | 'plume'
    | 'narrow'
    | 'white'
    | 'petal'
    | 'tuft'
    | 'monstera'
    | 'arrow'
    | 'banded'
    | 'paddle'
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
      // The paddle's many side veins stay hairline; its card is squashed sideways, not up.
      ctx.lineWidth = b.kind === 'paddle' ? 1.6 : Math.max(0.9, b.w / 30)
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
  // Drawn last, so every older cell keeps its slice of the random stream.
  drawMonstera(ctx, RECTS.monstera)
  drawArrow(ctx, RECTS.arrow)
  drawBanded(ctx, RECTS.banded)
  drawSprig(ctx, RECTS.paddle, { stalks: [], blades: [paddleBlade()] }, rand)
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

// Tropical leaves: one big leaf per cell, so one card is one leaf on its own stalk.

const grey = (g: number) => `rgb(${g},${g},${g})`

function trace(ctx: Ctx, pts: Point[]) {
  ctx.beginPath()
  ctx.moveTo(pts[0].x, pts[0].y)
  for (const p of pts.slice(1)) ctx.lineTo(p.x, p.y)
  ctx.closePath()
}

// Corner cutting on a closed outline: each pass rounds every corner a little more.
function chaikin(pts: Point[], passes: number): Point[] {
  let out = pts
  for (let k = 0; k < passes; k++)
    out = out.flatMap((p, i) => {
      const q = out[(i + 1) % out.length]
      return [
        { x: p.x * 0.75 + q.x * 0.25, y: p.y * 0.75 + q.y * 0.25 },
        { x: p.x * 0.25 + q.x * 0.75, y: p.y * 0.25 + q.y * 0.75 },
      ]
    })
  return out
}

export function inside(pts: Point[], p: Point) {
  let hit = false
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [a, b] = [pts[i], pts[j]]
    if (a.y > p.y !== b.y > p.y && p.x < a.x + ((p.y - a.y) * (b.x - a.x)) / (b.y - a.y)) hit = !hit
  }
  return hit
}

// How far a ray from `o` along unit `d` runs before it leaves the outline, to the pixel.
function edge(pts: Point[], o: Point, d: Point) {
  let t = 0
  while (inside(pts, { x: o.x + d.x * (t + 1), y: o.y + d.y * (t + 1) })) t++
  return t
}

// The arrow (sagittate) leaf's right half as shares of half-width and length, from the tip
// down round the back lobe to the notch where the stalk joins.
const ARROW_HALF: [number, number][] = [
  [0, -1],
  [0.3, -0.8],
  [0.7, -0.55],
  [0.97, -0.3],
  [0.95, -0.14],
  [0.75, -0.03],
  [0.5, 0],
  [0.26, -0.12],
  [0.06, -0.27],
  [0, -0.29],
]
export const ARROW_NOTCH = 0.29 // share of the leaf's length the lobes reach back below the stalk
// Arrow leaves are mid-grey with near-white veins, so a pale tint gives a dark leaf with pale veins.
export const ARROW_GREY = { blade: 150, vein: 250 }
export const ARROW = { l: H * 0.98, w: H * 0.66 }

export function arrowLayout() {
  const { l, w } = ARROW
  const pts = outline('arrow', l, w)
  const notch = { x: 0, y: -ARROW_NOTCH * l }
  const tip = -0.95 * l
  const side: Curve[] = []
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const y = notch.y + (tip - notch.y) * (0.1 + i * 0.17)
      const d = { x: s * 0.8, y: -0.6 }
      const reach = 0.85 * edge(pts, { x: 0, y }, d)
      side.push({
        from: { x: 0, y },
        ctrl: { x: d.x * reach * 0.55, y: y + d.y * reach * 0.35 },
        to: { x: d.x * reach, y: y + d.y * reach },
      })
    }
    // Two veins run back from the notch into each lobe.
    for (const [x, y] of [
      [0.45, -0.04],
      [0.8, -0.16],
    ])
      side.push({
        from: notch,
        ctrl: { x: (s * x * w) / 4, y: (notch.y + y * l) / 2 - 4 },
        to: { x: (s * x * w) / 2, y: y * l },
      })
  }
  return { outline: pts, midrib: { from: notch, to: { x: 0, y: tip } }, side }
}

function drawArrow(ctx: Ctx, r: Rect) {
  const { outline: pts, midrib, side } = arrowLayout()
  at(ctx, r.x + BASE.x, r.y + BASE.y, 0, () => {
    trace(ctx, pts)
    ctx.fillStyle = grey(ARROW_GREY.blade)
    ctx.fill()
    ctx.save()
    ctx.clip()
    ctx.strokeStyle = grey(ARROW_GREY.vein)
    ctx.lineCap = 'round'
    ctx.lineWidth = 4
    ctx.beginPath()
    ctx.moveTo(midrib.from.x, midrib.from.y)
    ctx.lineTo(midrib.to.x, midrib.to.y)
    ctx.stroke()
    ctx.lineWidth = 2.5
    ctx.beginPath()
    for (const c of side) {
      ctx.moveTo(c.from.x, c.from.y)
      ctx.quadraticCurveTo(c.ctrl.x, c.ctrl.y, c.to.x, c.to.y)
    }
    ctx.stroke()
    ctx.restore()
  })
}

// Monstera: the heart curve, split in from the edge and holed in a row beside the midrib.
const MONSTERA_LOBE = 0.165 // share of the leaf's length its lobes reach back below the stalk
export const MONSTERA = { l: H * 0.93, w: H * 0.86 }
export type Hole = { x: number; y: number; rx: number; ry: number; angle: number }

export function monsteraLayout() {
  const { l, w } = MONSTERA
  const pts = outline('heart', l, w)
  const top = -0.88 * l
  // Splits fan from the midrib: down and out at the lobes, up and out near the tip.
  const rays = Array.from({ length: 7 }, (_, i) => {
    const t = 0.08 + (i / 6) * 0.74
    return { y: top * t, a: -0.55 + t * 1.35 }
  })
  const slits: Point[][] = []
  const holes: Hole[] = []
  for (const s of [-1, 1]) {
    const dir = (a: number) => ({ x: s * Math.cos(a), y: -Math.sin(a) })
    rays.forEach(({ y, a }, i) => {
      const d = dir(a)
      const o = { x: 0, y }
      const reach = edge(pts, o, d)
      const p = (t: number, off: number) => ({
        x: o.x + d.x * t - d.y * off,
        y: o.y + d.y * t + d.x * off,
      })
      const gap = Math.max(3, reach * 0.07)
      slits.push([p(reach * 0.4, -2), p(reach * 0.4, 2), p(reach + 20, gap), p(reach + 20, -gap)])
      const next = rays[i + 1]
      if (!next) return
      const m = { y: (y + next.y) / 2, a: (a + next.a) / 2 }
      const dm = dir(m.a)
      const rm = edge(pts, { x: 0, y: m.y }, dm)
      holes.push({
        x: dm.x * rm * 0.24,
        y: m.y + dm.y * rm * 0.24,
        rx: rm * 0.075,
        ry: Math.max(2.5, rm * 0.03),
        angle: Math.atan2(dm.y, dm.x),
      })
    })
  }
  return { outline: pts, midrib: { from: { x: 0, y: 0 }, to: { x: 0, y: top } }, slits, holes }
}

function drawMonstera(ctx: Ctx, r: Rect) {
  const { outline: pts, midrib, slits, holes } = monsteraLayout()
  at(ctx, r.x + BASE.x, r.y + BASE.y - MONSTERA_LOBE * MONSTERA.l, 0, () => {
    trace(ctx, pts)
    ctx.fillStyle = grey(BLADE_GREY.monstera)
    ctx.fill()
    ctx.strokeStyle = grey(BLADE_GREY.monstera + VEIN_LIGHT)
    ctx.lineCap = 'round'
    ctx.lineWidth = 4
    ctx.beginPath()
    ctx.moveTo(midrib.from.x, midrib.from.y)
    ctx.lineTo(midrib.to.x, midrib.to.y)
    ctx.stroke()
    ctx.globalCompositeOperation = 'destination-out'
    ctx.fillStyle = '#000000'
    for (const s of slits) {
      trace(ctx, s)
      ctx.fill()
    }
    for (const h of holes) {
      ctx.beginPath()
      ctx.ellipse(h.x, h.y, h.rx, h.ry, h.angle, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.globalCompositeOperation = 'source-over'
  })
}

// Calathea: an oval leaf feathered with alternating light and dark bands along its midrib.
export const BANDED = { l: H * 0.97, w: H * 0.5, base: 200 }
export type Band = { y: number; angle: number; l: number; w: number; grey: number; side: number }

export function bandedLayout() {
  const { l, w } = BANDED
  const pts = outline('leaflet', l, w)
  const a = 0.6 // radians above square to the midrib
  const bands: Band[] = []
  for (const side of [-1, 1])
    for (let i = 0; i < 9; i++) {
      const y = -l * (0.08 + i * 0.095)
      const reach = edge(pts, { x: 0, y }, { x: side * Math.cos(a), y: -Math.sin(a) })
      bands.push({
        y,
        angle: side * (Math.PI / 2 - a),
        l: reach * 0.85,
        w: l * 0.035,
        grey: i % 2 ? 245 : 125,
        side,
      })
    }
  return { outline: pts, bands }
}

function drawBanded(ctx: Ctx, r: Rect) {
  const { outline: pts, bands } = bandedLayout()
  at(ctx, r.x + BASE.x, r.y + BASE.y, 0, () => {
    trace(ctx, pts)
    ctx.fillStyle = grey(BANDED.base)
    ctx.fill()
    ctx.save()
    ctx.clip()
    for (const b of bands)
      at(ctx, 0, b.y, b.angle, () => {
        ctx.fillStyle = grey(b.grey)
        blade(ctx, b.l, b.w)
      })
    ctx.strokeStyle = grey(250)
    stem(ctx, 0, 0, 0, -BANDED.l * 0.95, 2.5)
    ctx.restore()
  })
}

// The paddle fills its cell's width; cards show it about 3.5 times as tall as wide.
export const PADDLE_CARD = 1 / 3.5 // card width over height

// Each tropical cell's typical blade grey, so a tint can be judged as it will show.
export const BLADE_GREY: Record<'monstera' | 'arrow' | 'banded' | 'paddle', number> = {
  monstera: 222,
  arrow: ARROW_GREY.blade,
  banded: BANDED.base,
  paddle: 230 - 37, // drawSprig's average shade, less its two halves' average darkening
}
export const paddleBlade = (): Blade => ({
  x: BASE.x,
  y: BASE.y,
  angle: 0,
  l: H * 0.98,
  w: H * 0.96,
  kind: 'paddle',
})

// Where the stalk meets the leaf, as a share of the card's height from its base.
export const ATTACH: Record<'monstera' | 'arrow' | 'banded' | 'paddle', number> = {
  monstera: (PAD + MONSTERA_LOBE * MONSTERA.l) / CELL,
  arrow: (PAD + ARROW_NOTCH * ARROW.l) / CELL,
  banded: PAD / CELL,
  paddle: PAD / CELL,
}
