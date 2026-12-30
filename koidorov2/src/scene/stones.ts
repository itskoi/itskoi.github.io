import { BufferGeometry, Float32BufferAttribute } from 'three'
import { CELL, GRID, HALF } from '../garden'
import { mulberry32 } from '../random'

const STONES = 5
const GRAVEL = 4
export const STONE_RADIUS = 0.21 // metres, at scale 1; a cell is 0.5 m, so ground shows between

// One stone for every Stepping stones cell from level 2, as [x, z, turn, scale] in a row.
// Each cell seeds its own generator, so painting elsewhere never moves a stone.
export function steppingStones(ground: Uint8Array, detail: number): Float32Array {
  if (detail < 2) return new Float32Array(0)
  const out: number[] = []
  for (let cell = 0; cell < ground.length; cell++) {
    if (ground[cell] !== STONES) continue
    const rand = mulberry32(cell * 7919 + 29)
    const x0 = -HALF + (cell % GRID) * CELL + CELL / 2
    const z0 = -HALF + Math.floor(cell / GRID) * CELL + CELL / 2
    const scale = 0.7 + rand() * 0.3
    // A smaller stone can wander further from the middle and still keep a gap to the cell edge.
    const room = CELL / 2 - 0.015 - STONE_RADIUS * scale
    out.push(
      x0 + (rand() * 2 - 1) * room,
      z0 + (rand() * 2 - 1) * room,
      rand() * Math.PI * 2,
      scale,
    )
  }
  return Float32Array.from(out)
}

export const FLAG_SHAPES = 4
// A stone's shape follows its turn, so it is as settled as the stone.
export const flagShape = (turn: number) => Math.floor(turn * 1000) % FLAG_SHAPES

// A worn flagstone: an uneven outline with softened corners, rounded shoulders and a gently
// dished top. Its outline never leaves `radius`, so the gaps between stones hold.
export function flagstone(shape: number, radius: number, sides = 24): BufferGeometry {
  const rand = mulberry32(shape * 131 + 17)
  const corners = 5 + (shape % 3)
  const cuts = Array.from({ length: corners }, (_, i) => ({
    a: ((i + (rand() - 0.5) * 0.55) / corners) * Math.PI * 2,
    d: 0.82 + rand() * 0.16,
  }))
  // The nearest of several straight cuts, blended a little so corners round off.
  const outline = (a: number) => {
    let sum = 1
    for (const c of cuts) {
      const k = Math.cos(a - c.a)
      if (k > 0.05) sum += (k / c.d) ** 14
    }
    return Math.min(1, sum ** (-1 / 14))
  }
  const rings = [
    [1, 0, 0.5],
    [1, 0.022, 0.72],
    [0.985, 0.036, 0.9],
    [0.94, 0.046, 1.04],
    [0.86, 0.051, 1.03],
    [0.5, 0.049, 1],
  ]
  const pos: number[] = []
  const col: number[] = []
  const index: number[] = []
  const tilt = [(rand() - 0.5) * 0.05, (rand() - 0.5) * 0.05]
  const put = (x: number, y: number, z: number, c: number) => {
    pos.push(x, y > 0 ? y + x * tilt[0] + z * tilt[1] : y, z)
    col.push(c, c, c)
  }
  for (const [f, y, c] of rings)
    for (let s = 0; s < sides; s++) {
      const a = (s / sides) * Math.PI * 2
      const r = radius * outline(a) * f
      put(Math.cos(a) * r, y, Math.sin(a) * r, c)
    }
  put(0, 0.047, 0, 0.98)
  for (let r = 0; r < rings.length - 1; r++)
    for (let s = 0; s < sides; s++) {
      const [a, b] = [r * sides + s, r * sides + ((s + 1) % sides)]
      index.push(a, a + sides, b, b, a + sides, b + sides)
    }
  const last = (rings.length - 1) * sides
  for (let s = 0; s < sides; s++)
    index.push(last + s, rings.length * sides, last + ((s + 1) % sides))
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new Float32BufferAttribute(col, 3))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

export type LoosePebble = {
  x: number
  z: number
  turn: number
  size: number
  tone: number
  cool: number
}

// A few pebbles lying loose on Gravel from level 3, up to three a cell. Cells on a patch's edge
// hold none: there the smooth border may show another ground.
export function loosePebbles(ground: Uint8Array, detail: number): LoosePebble[] {
  if (detail < 3) return []
  const out: LoosePebble[] = []
  ground.forEach((g, cell) => {
    if (g !== GRAVEL || [1, -1, GRID, -GRID].some((d) => ground[cell + d] !== GRAVEL)) return
    const rand = mulberry32(cell * 7919 + 53)
    for (let k = Math.floor(rand() * 4); k > 0; k--)
      out.push({
        x: -HALF + ((cell % GRID) + rand()) * CELL,
        z: -HALF + (Math.floor(cell / GRID) + rand()) * CELL,
        turn: rand() * 2 * Math.PI,
        size: 0.022 + rand() ** 2 * 0.035,
        tone: 0.95 + rand() * 0.6,
        cool: rand(),
      })
  })
  return out
}
