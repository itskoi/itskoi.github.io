import { mulberry32 } from '../random'

// The scene's shader uses the same speed and curve, so this is the breeze it draws.
export const SWAY_SPEED = 1.6
export const SWAY_AMOUNT = 0.06

export const sway = (height: number, phase: number, t: number, reduced: boolean) =>
  reduced ? 0 : Math.sin(t * SWAY_SPEED + phase) * SWAY_AMOUNT * Math.max(0, height) ** 1.5

export const WANDER_RADIUS = 1.6

// A slow looping walk around the spot the animal was placed, facing the way it walks.
export function wander(seed: number, t: number, reduced: boolean) {
  if (reduced) return { dx: 0, dz: 0, heading: 0 }
  const rand = mulberry32(seed)
  const r = (WANDER_RADIUS / Math.SQRT2) * (0.6 + rand() * 0.4) // both axes peak together
  const w = 0.12 + rand() * 0.08
  const [p, q] = [rand() * 6.28, rand() * 6.28]
  const dx = r * Math.sin(w * t + p)
  const dz = r * Math.sin(0.7 * w * t + q)
  const vx = r * w * Math.cos(w * t + p)
  const vz = r * 0.7 * w * Math.cos(0.7 * w * t + q)
  return { dx, dz, heading: Math.atan2(-vz, vx) }
}
