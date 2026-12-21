import { CELL, GRID, HALF } from '../garden'
import type { Levels } from '../models/detailed'
import { mulberry32 } from '../random'

const GRASS = 1
export const BLADES_PER_CELL: Levels<number> = [0, 6, 12, 24, 32]

// Blades for every Grass cell, as [x, z, turn, scale] in a row. Each cell seeds its own
// generator and never the level, so painting elsewhere never moves a blade, and a higher
// level only adds blades after the ones a lower level already draws.
export function grassBlades(ground: Uint8Array, detail: number): Float32Array {
  const per = BLADES_PER_CELL[detail - 1]
  let cells = 0
  for (const c of ground) if (c === GRASS) cells++
  const out = new Float32Array(cells * per * 4)
  let o = 0
  for (let cell = 0; cell < ground.length && per > 0; cell++) {
    if (ground[cell] !== GRASS) continue
    const rand = mulberry32(cell * 7919 + 17)
    const x0 = -HALF + (cell % GRID) * CELL
    const z0 = -HALF + Math.floor(cell / GRID) * CELL
    for (let k = 0; k < per; k++) {
      out[o++] = x0 + (0.02 + rand() * 0.96) * CELL
      out[o++] = z0 + (0.02 + rand() * 0.96) * CELL
      out[o++] = rand() * Math.PI * 2
      out[o++] = 0.7 + rand() * 0.6
    }
  }
  return out
}
