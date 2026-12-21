import { CELL, GRID, HALF } from '../garden'
import { mulberry32 } from '../random'

const STONES = 5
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
