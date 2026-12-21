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
  'spray',
] as const
export type Shape = (typeof SHAPES)[number]
export type Rect = { x: number; y: number; w: number; h: number }

export const ATLAS = { width: 1024, height: 768 }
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

// A fern-like compound leaf: many small leaflet pairs along a curved stem (phượng).
function frond(ctx: Ctx, r: Rect, rand: Rand) {
  const [cx, by, h] = [r.x + r.w / 2, r.y + r.h - PAD, r.h - PAD * 2]
  ctx.strokeStyle = '#c8c8c8'
  stem(ctx, cx, by, cx, by - h * 0.95, 3)
  for (let i = 0; i < 14; i++) {
    const t = 0.12 + (i / 13) * 0.82
    const l = h * 0.2 * (1 - t * 0.55)
    const shade = 220 + Math.floor(rand() * 35)
    ctx.fillStyle = `rgb(${shade},${shade},${shade})`
    for (const side of [-1, 1]) at(ctx, cx, by - h * t, side * 1.1, () => blade(ctx, l, l * 0.3))
  }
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

// A grass tuft: eight curved blades of mixed length fanning from one root.
function tuft(ctx: Ctx, r: Rect, rand: Rand) {
  const [cx, by, h] = [r.x + r.w / 2, r.y + r.h - PAD, r.h - PAD * 2]
  for (let i = 0; i < 8; i++) {
    const a = (i / 7 - 0.5) * 1.3 + (rand() - 0.5) * 0.15
    const shade = 215 + Math.floor(rand() * 40)
    ctx.fillStyle = `rgb(${shade},${shade},${shade})`
    // Long blades in the middle would leave the cell when tilted, so the outer ones are shorter.
    const l = h * (0.62 + rand() * 0.38) * (1 - Math.abs(a) * 0.6)
    at(ctx, cx + (i / 7 - 0.5) * h * 0.1, by, a, () => blade(ctx, l, h * 0.055))
  }
}

// A forked sprig of about fourteen leaves, so one card reads as a hanging spray.
function spray(ctx: Ctx, r: Rect, rand: Rand) {
  const [cx, by, h] = [r.x + r.w / 2, r.y + r.h - PAD, r.h - PAD * 2]
  const fork = by - h * 0.38
  ctx.strokeStyle = '#b8b8b8'
  stem(ctx, cx, by, cx, fork, 4)
  const leafy = (x: number, y: number, a: number, l: number) => {
    const shade = 210 + Math.floor(rand() * 45)
    ctx.fillStyle = `rgb(${shade},${shade},${shade})`
    at(ctx, x, y, a, () => blade(ctx, l, l * 0.32))
  }
  leafy(cx, by - h * 0.16, -1.05, h * 0.18)
  leafy(cx, by - h * 0.24, 1.05, h * 0.18)
  for (const fa of [-0.45, 0.42]) {
    const [ex, ey] = [cx + Math.sin(fa) * h * 0.45, fork - Math.cos(fa) * h * 0.45]
    stem(ctx, cx, fork, ex, ey, 3)
    for (let i = 0; i < 5; i++) {
      const t = 0.12 + (i / 4) * 0.8
      const side = i % 2 ? 1 : -1
      leafy(cx + (ex - cx) * t, fork + (ey - fork) * t, fa + side * 0.95, h * 0.2 * (1 - t * 0.3))
    }
    leafy(ex, ey, fa, h * 0.16)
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
  spray(ctx, RECTS.spray, rand)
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
