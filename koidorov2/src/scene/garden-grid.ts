import { CELL, GRID, HALF } from '../garden'

const RIM_POINTS = 128

// The bare garden's look: a line on every inner cell border, each cut off at the circle, and the
// circle's rim, as flat xyz arrays for line segments and a line loop.
export function gardenGrid(): { lines: Float32Array; rim: Float32Array } {
  const lines: number[] = []
  for (let k = 1; k < GRID; k++) {
    const v = -HALF + k * CELL
    const h = Math.sqrt(HALF * HALF - v * v)
    lines.push(v, 0, -h, v, 0, h, -h, 0, v, h, 0, v)
  }
  const rim: number[] = []
  for (let i = 0; i < RIM_POINTS; i++) {
    const a = (i / RIM_POINTS) * Math.PI * 2
    rim.push(Math.cos(a) * HALF, 0, Math.sin(a) * HALF)
  }
  return { lines: Float32Array.from(lines), rim: Float32Array.from(rim) }
}
