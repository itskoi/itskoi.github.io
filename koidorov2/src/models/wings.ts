import { CanvasTexture, SRGBColorSpace } from 'three'
import { mulberry32 } from '../random'

export const BUTTERFLY_KINDS = ['white', 'swallowtail', 'monarch', 'blue'] as const
export type ButterflyKind = (typeof BUTTERFLY_KINDS)[number]

export const butterflyKind = (seed: number): ButterflyKind =>
  BUTTERFLY_KINDS[Math.floor(mulberry32(seed + 3)() * BUTTERFLY_KINDS.length)]

// Each kind's ground colour: the wing's vertex colour where no painted texture is drawn.
export const WING_BASE: Record<ButterflyKind, string> = {
  white: '#f5f2ea',
  swallowtail: '#f2db78',
  monarch: '#e9822b',
  blue: '#79a3e6',
}

// Wing space in metres: x runs tail to head, y from the body out to the wing tip. The outlines
// and their texture share it, so the painted pattern fits the shape exactly.
export const WING_BOX = { x0: -0.05, x1: 0.022, y1: 0.062 }

type Outline = [number, number][]

const FORE: Outline = [
  [0.004, 0.002],
  [0.012, 0.02],
  [0.016, 0.042],
  [0.012, 0.058],
  [0.002, 0.059],
  [-0.012, 0.048],
  [-0.01, 0.03],
  [-0.006, 0.004],
]
const HIND: Outline = [
  [-0.004, 0.002],
  [-0.006, 0.028],
  [-0.014, 0.04],
  [-0.026, 0.037],
  [-0.03, 0.022],
  [-0.024, 0.008],
  [-0.012, 0],
]
// A swallowtail's hindwing runs out into a tail.
const TAILED: Outline = [
  [-0.004, 0.002],
  [-0.006, 0.026],
  [-0.012, 0.04],
  [-0.026, 0.038],
  [-0.034, 0.03],
  [-0.047, 0.03],
  [-0.034, 0.022],
  [-0.028, 0.008],
  [-0.012, 0],
]

export const wingOutlines = (kind: ButterflyKind): Outline[] => [
  FORE,
  kind === 'swallowtail' ? TAILED : HIND,
]

export const WING_TEXTURE_SIZE = 256

// Paints both wings of a kind, each clipped to its own outline: everything outside stays clear.
export function drawWings(g: CanvasRenderingContext2D, kind: ButterflyKind) {
  const S = WING_TEXTURE_SIZE
  const B = WING_BOX
  const X = (x: number) => ((x - B.x0) / (B.x1 - B.x0)) * S
  const Y = (y: number) => S - (y / B.y1) * S
  const trace = (o: Outline) => {
    g.beginPath()
    g.moveTo(X(o[0][0]), Y(o[0][1]))
    for (const [x, y] of o.slice(1)) g.lineTo(X(x), Y(y))
    g.closePath()
  }
  const dot = (x: number, y: number, r: number, color: string) => {
    g.fillStyle = color
    g.beginPath()
    g.arc(X(x), Y(y), r, 0, Math.PI * 2)
    g.fill()
  }
  const base = WING_BASE[kind]
  const ink = kind === 'blue' ? '#3b4a7a' : '#211b17'
  for (const [wi, o] of wingOutlines(kind).entries()) {
    g.save()
    trace(o)
    g.clip()
    const grad = g.createRadialGradient(X(0), Y(0), 2, X(0), Y(0), S * 0.8)
    grad.addColorStop(0, kind === 'white' ? '#d9d6cf' : kind === 'blue' ? '#5d86d6' : base)
    grad.addColorStop(0.35, base)
    grad.addColorStop(1, base)
    g.fillStyle = grad
    g.fillRect(0, 0, S, S)
    // Veins fan out from the wing's root.
    g.strokeStyle = ink
    g.globalAlpha = kind === 'white' || kind === 'blue' ? 0.25 : 0.85
    g.lineWidth = kind === 'monarch' ? 3 : 2
    for (const [x, y] of o) {
      g.beginPath()
      g.moveTo(X(0), Y(0))
      g.quadraticCurveTo(X(x * 0.5), Y(y * 0.62), X(x), Y(y))
      g.stroke()
    }
    g.globalAlpha = 1
    if (kind === 'monarch' || kind === 'swallowtail') {
      g.lineWidth = 26
      trace(o)
      g.stroke()
      for (let i = 1; i < o.length - 1; i++)
        dot(o[i][0] * 0.86, o[i][1] * 0.86, 3.2, kind === 'monarch' ? '#f7f2e6' : '#f2db78')
      if (kind === 'swallowtail' && wi === 0) {
        g.lineWidth = 9
        for (const k of [0.25, 0.45]) {
          g.beginPath()
          g.moveTo(X(0.048 * k), Y(0.06 * k))
          g.lineTo(X(-0.024 * k), Y(0.05 * k))
          g.stroke()
        }
      } else if (kind === 'swallowtail') {
        dot(-0.024, 0.031, 4, '#4e7fd0')
        dot(-0.031, 0.026, 3.5, '#e2672b')
      }
    } else if (kind === 'white') {
      if (wi === 0) {
        const tip = g.createRadialGradient(X(0.012), Y(0.058), 2, X(0.012), Y(0.058), 40)
        tip.addColorStop(0, '#2f2a26')
        tip.addColorStop(1, 'rgba(47,42,38,0)')
        g.fillStyle = tip
        g.fillRect(0, 0, S, S)
        dot(0, 0.034, 5, '#3a3430')
      }
    } else {
      trace(o)
      g.strokeStyle = '#2c3350'
      g.lineWidth = 7
      g.stroke()
      g.strokeStyle = '#f4f1ea'
      g.lineWidth = 3
      g.stroke()
    }
    g.restore()
  }
}

export function wingTexture(kind: ButterflyKind) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = WING_TEXTURE_SIZE
  const ctx = canvas.getContext('2d')
  if (ctx) drawWings(ctx, kind)
  const t = new CanvasTexture(canvas)
  t.colorSpace = SRGBColorSpace
  return t
}
