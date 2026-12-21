import { CELL, GRID, HALF } from '../garden'
import type { Levels } from '../models/detailed'
import { LAWN } from '../palette'
import { mulberry32 } from '../random'

const GRASS = 1
export const SPRAYS_PER_CELL: Levels<number> = [0, 5, 9, 14, 18]
export const CLUMPS: Levels<number> = [0, 1, 1, 2, 2]
const SPREAD = 0.1 // metres from a clump's centre to its farthest spray
const APART = 0.13 // metres from the cell's middle to each clump, so a spray's nearest centre is its own
// The first spray of each clump: where the level that adds the clump starts appending.
const FIRST = [1, 2].map((n) => SPRAYS_PER_CELL[CLUMPS.indexOf(n) - 1])

const seeded = (cell: number) => mulberry32(cell * 7919 + 17)

// Every clump a cell can have, whatever the level, drawn first from the cell's own generator:
// two spots on opposite sides of the cell's middle.
function centres(cell: number, rand: () => number): [number, number][] {
  const x = -HALF + (cell % GRID) * CELL + CELL / 2
  const z = -HALF + Math.floor(cell / GRID) * CELL + CELL / 2
  const a = rand() * Math.PI * 2
  const [dx, dz] = [Math.cos(a) * APART, Math.sin(a) * APART]
  return [
    [x + dx, z + dz],
    [x - dx, z - dz],
  ]
}
export const clumpCentres = (cell: number) => centres(cell, seeded(cell))

// Sprays for every Grass cell, as [x, z, turn, scale, pick, gain] in a row: gathered round the
// cell's clumps and turned to lean away from their centre, with a LAWN colour and a brightness.
// Each cell seeds its own generator and never the level, so painting elsewhere never moves a
// spray, and a higher level only adds sprays after the ones a lower level already draws.
export function grassBlades(ground: Uint8Array, detail: number): Float32Array {
  const per = SPRAYS_PER_CELL[detail - 1]
  let cells = 0
  for (const c of ground) if (c === GRASS) cells++
  const out = new Float32Array(cells * per * 6)
  let o = 0
  for (let cell = 0; cell < ground.length && per > 0; cell++) {
    if (ground[cell] !== GRASS) continue
    const rand = seeded(cell)
    const clumps = centres(cell, rand)
    for (let k = 0; k < per; k++) {
      const [cx, cz] = clumps[FIRST.filter((f) => k >= f).length - 1]
      const a = rand() * Math.PI * 2
      const r = SPREAD * (0.2 + rand() * 0.8)
      const [dx, dz] = [Math.cos(a) * r, Math.sin(a) * r]
      out[o++] = cx + dx
      out[o++] = cz + dz
      out[o++] = Math.atan2(-dz, dx) + (rand() - 0.5) * 0.5
      out[o++] = 0.7 + rand() * 0.6
      out[o++] = Math.floor(rand() * LAWN.length)
      out[o++] = 0.81 + rand() * 1.02
    }
  }
  return out
}
