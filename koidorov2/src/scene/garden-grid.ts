import { HALF } from '../garden'

const RIM_POINTS = 128

// The bare garden's only line: the circle's rim, as a flat xyz array for a line loop.
// Inside it the paper and the paper's own grid show through.
export function gardenRim(): Float32Array {
  const rim: number[] = []
  for (let i = 0; i < RIM_POINTS; i++) {
    const a = (i / RIM_POINTS) * Math.PI * 2
    rim.push(Math.cos(a) * HALF, 0, Math.sin(a) * HALF)
  }
  return Float32Array.from(rim)
}
