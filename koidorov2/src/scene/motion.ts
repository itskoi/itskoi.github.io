import { type Pose, REST, type RigId } from '../models/animals'
import { mulberry32 } from '../random'

// The breeze: a slow wave rolling across the garden plus a faster tremor. The scene's shader is
// built from these numbers, so `sway` is the curve the GPU draws.
export const BREEZE = {
  x: 0.45,
  z: 0.82,
  speed: 1.1,
  tremorX: 2.2,
  tremorSpeed: 2.2,
  tremor: 0.25,
}
export const SWAY_AMOUNT = 0.03

export const wind = (x: number, y: number, z: number, t: number) =>
  Math.sin(z * BREEZE.z + t * BREEZE.speed + x * BREEZE.x) +
  BREEZE.tremor * Math.sin(x * BREEZE.tremorX + y + t * BREEZE.tremorSpeed)

export const sway = (height: number, x: number, z: number, t: number, reduced: boolean) =>
  reduced ? 0 : wind(x, height, z, t) * SWAY_AMOUNT * Math.max(0, height) ** 1.5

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

const ease = (x: number) => {
  const t = Math.min(1, Math.max(0, x))
  return t * t * (3 - 2 * t)
}

// Move for `go` seconds, settle for `stop`, repeat. The moving clock stops while settled, so the
// animal stops in place and goes on from there.
function schedule(t: number, go: number, stop: number) {
  const cycle = go + stop
  const n = Math.floor(t / cycle)
  const f = t - n * cycle
  const rest = f < go ? 0 : ease((f - go) / 0.6) * ease((cycle - f) / 0.6)
  return { clock: n * go + Math.min(f, go), rest }
}

// A Lissajous loop round home; both axes peak together, at r·√2.
function loop(r: number, w: number, p: number, q: number, s: number) {
  return {
    x: r * Math.sin(w * s + p),
    z: r * Math.sin(0.7 * w * s + q),
    vx: r * w * Math.cos(w * s + p),
    vz: r * 0.7 * w * Math.cos(0.7 * w * s + q),
  }
}

// Where a songbird or butterfly is and what its parts are doing, from its seed and the time
// alone, so painting elsewhere never makes it jump.
export function behave(id: RigId, seed: number, t: number, reduced: boolean): Pose {
  if (reduced) return REST[id]
  const rand = mulberry32(seed)
  const [u1, u2, u3, u4, u5] = [rand(), rand(), rand(), rand(), rand()]
  const [p, q] = [u3 * 6.28, u4 * 6.28]
  if (id === 'songbird') {
    const every = 15 + u1 * 10 // seconds from one flight to the next
    const FLIGHT = 2
    const AHEAD = 9 // how far along its loop, in loop seconds, a flight carries it
    const n = Math.floor(t / every)
    const tc = t - n * every
    const onGround = n * (every - FLIGHT) + Math.min(tc, every - FLIGHT)
    const { clock, rest } = schedule(onGround, 3 + u2 * 2, 1.2 + u5)
    const HOP = 0.4 // seconds a hop takes, landing included; it moves in the first 35 %
    const k = clock / HOP
    const into = k - Math.floor(k)
    const hopped = Math.floor(k) * HOP + HOP * ease(into / 0.35)
    const flight = tc > every - FLIGHT ? (tc - (every - FLIGHT)) / FLIGHT : 0
    const m = loop(1.05, 0.32, p, q, hopped + n * AHEAD + AHEAD * ease(flight))
    const hop = rest > 0 || flight > 0 ? 0 : 0.05 * Math.sin(Math.PI * Math.min(1, into / 0.35))
    return {
      dx: m.x,
      dy: hop + 1.2 * Math.sin(Math.PI * flight),
      dz: m.z,
      heading: Math.atan2(-m.vz, m.vx),
      flap: flight > 0 ? 0.9 * Math.sin(t * Math.PI * 2 * 9) : 0,
      peck: rest * Math.max(0, Math.sin(t * Math.PI * 2 * 1.6)) ** 3,
      flying: flight > 0 ? 1 : 0,
      rest,
    }
  }
  const WOBBLE = 0.22
  const m = loop((WANDER_RADIUS - WOBBLE) / Math.SQRT2, 0.35 + u1 * 0.1, p, q, t)
  const o = WOBBLE * 0.6
  const glide = Math.sin(t * 0.7 + u2 * 6) > 0.75 // short spells of slower, shallower beats
  // Never a whole number of beats in a quarter second, so the wings are never caught twice alike.
  const rate = glide ? 2.5 : 6.5 + u5 * 0.8
  return {
    dx: m.x + o * Math.sin(t * 2.3 + p),
    dy: 0.3 + 0.45 * (1 + Math.sin(t * 0.9 + u2 * 6)),
    dz: m.z + o * Math.sin(t * 1.9 + q),
    heading: Math.atan2(
      -(m.vz + o * 1.9 * Math.cos(t * 1.9 + q)),
      m.vx + o * 2.3 * Math.cos(t * 2.3 + p),
    ),
    flap: (glide ? 0.35 : 0.2) + (glide ? 0.25 : 0.75) * Math.sin(t * Math.PI * 2 * rate),
    peck: 0,
    flying: 1,
    rest: 0,
  }
}
