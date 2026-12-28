import { GROUNDS } from '../brushes'
import { CELL, GRID, HALF } from '../garden'
import { type Pose, REST, type RigId } from '../models/animals'
import { GAIT, PET_LENGTH, type PetId, reach } from '../models/pets'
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

export type PetPose = {
  dx: number
  dz: number
  heading: number
  stride: number // 0..1 through a stride
  walk: number // 1 walking, 0 stopped
  tail: number // yaw, radians
  head: number // yaw, radians
}
const STILL: PetPose = { dx: 0, dz: 0, heading: 0, stride: 0, walk: 0, tail: 0, head: 0 }

export const PACE = { mean: 0.3, spread: 0.05 } // m/s while walking
const SPEED_FACTOR = 0.823 // a loop's mean |velocity| over r·w, both axes at random phase
const ARC_STEP = 0.05 // seconds of walking between arc-length samples
const WAG = { amount: 0.5, hz: 2.6, hzSpread: 0.8 }
const FLICK = { amount: 0.35, hz: 0.35, hzSpread: 0.1 }
const CARRY = { dog: 0.15, cat: 0.08 } // tail sway while walking
const LOOK = 0.61 // 35 degrees

type Walk = {
  r: number
  w: number
  p: number
  q: number
  go: number
  stop: number
  u: number
  period: number
  arc: Float64Array // distance walked after each ARC_STEP of one period
}
const walks = new Map<number, Walk>()

// A pet's loop and its arc length, worked out once per seed so stride stays a function of time.
function walkOf(seed: number): Walk {
  const known = walks.get(seed)
  if (known) return known
  const rand = mulberry32(seed)
  const r = (WANDER_RADIUS / Math.SQRT2) * (0.6 + rand() * 0.4) // both axes peak together
  const w = (PACE.mean + (rand() * 2 - 1) * PACE.spread) / (SPEED_FACTOR * r)
  const [p, q] = [rand() * 6.28, rand() * 6.28]
  const go = 6 + rand() * 6
  const stop = 3 + rand() * 3
  const u = rand()
  const period = (20 * Math.PI) / w // sin(w·s) and sin(0.7·w·s) both come round
  const n = Math.ceil(period / ARC_STEP)
  const arc = new Float64Array(n + 1)
  for (let i = 0; i < n; i++) {
    const v = loop(r, w, p, q, (i + 0.5) * ARC_STEP)
    arc[i + 1] = arc[i] + Math.hypot(v.vx, v.vz) * ARC_STEP
  }
  const walk = { r, w, p, q, go, stop, u, period, arc }
  walks.set(seed, walk)
  return walk
}

function walked(m: Walk, clock: number) {
  const laps = Math.floor(clock / m.period)
  const i = (clock - laps * m.period) / ARC_STEP
  const k = Math.min(Math.floor(i), m.arc.length - 2)
  const inLap = m.arc[k] + (m.arc[k + 1] - m.arc[k]) * (i - k)
  return laps * m.arc[m.arc.length - 1] + inLap
}

// Where a pet is and how its body moves: it walks a loop round its spot, stops now and then to
// wag and look around, and steps in time with the ground it covers.
// `room` shrinks the loop round its spot (see roomToRoam), and the steps with it.
export function petPose(id: PetId, seed: number, t: number, reduced: boolean, room = 1): PetPose {
  if (reduced) return STILL
  const m = walkOf(seed)
  const { clock, rest } = schedule(t, m.go, m.stop)
  const at = loop(m.r * room, m.w, m.p, m.q, clock)
  const walk = 1 - rest
  const stride = ((walked(m, clock) * room) / reach(id)) % 1
  const g = GAIT[id]
  const idle = g.dog
    ? g.tail * WAG.amount * Math.sin(2 * Math.PI * (WAG.hz + m.u * WAG.hzSpread) * t + m.u * 6.28)
    : g.tail *
      FLICK.amount *
      Math.sin(2 * Math.PI * (FLICK.hz + m.u * FLICK.hzSpread) * t + m.u * 6.28)
  const carry = g.tail * (g.dog ? CARRY.dog : CARRY.cat) * Math.sin(2 * Math.PI * stride)
  const look = LOOK * (0.75 * Math.sin(0.5 * t + m.p) + 0.5 * Math.sin(1.3 * t + m.q))
  return {
    dx: at.x,
    dz: at.z,
    heading: Math.atan2(-at.vz, at.vx),
    stride,
    walk,
    tail: walk * carry + rest * idle,
    head: rest * Math.max(-LOOK, Math.min(LOOK, look)),
  }
}

const WATER = GROUNDS.indexOf('water')
const LOOP_SAMPLES = 360
const clearance = (id: PetId) => PET_LENGTH[id] / 2 + 0.1 // half its body and a little more

// Whether any water cell lies within `reach` of (x, z).
function waterNear(ground: Uint8Array, x: number, z: number, reach: number) {
  const cell = (v: number) => Math.floor((v + HALF) / CELL)
  for (let iz = Math.max(0, cell(z - reach)); iz <= Math.min(GRID - 1, cell(z + reach)); iz++)
    for (let ix = Math.max(0, cell(x - reach)); ix <= Math.min(GRID - 1, cell(x + reach)); ix++) {
      if (ground[iz * GRID + ix] !== WATER) continue
      const dx = Math.max(Math.abs(x - (-HALF + (ix + 0.5) * CELL)) - CELL / 2, 0)
      const dz = Math.max(Math.abs(z - (-HALF + (iz + 0.5) * CELL)) - CELL / 2, 0)
      if (Math.hypot(dx, dz) <= reach) return true
    }
  return false
}

// How much of its loop a pet may walk, 0 to 1, so its body never reaches a water cell.
// Water out of its way leaves it all its room.
export function roomToRoam(ground: Uint8Array, x: number, z: number, id: PetId, seed: number) {
  const clear = clearance(id)
  if (waterNear(ground, x, z, clear)) return 0
  const m = walkOf(seed)
  if (!waterNear(ground, x, z, m.r * Math.SQRT2 + clear)) return 1 // the common case
  let room = 1
  for (let k = 0; k < LOOP_SAMPLES; k++) {
    const u = (k / LOOP_SAMPLES) * 20 * Math.PI // the loop's phase, w · clock, over one period
    const [px, pz] = [m.r * Math.sin(u + m.p), m.r * Math.sin(0.7 * u + m.q)]
    const n = Math.ceil(Math.hypot(px, pz) / (CELL / 4))
    for (let j = 1; j <= n && j / n <= room; j++)
      if (waterNear(ground, x + (px * j) / n, z + (pz * j) / n, clear)) {
        room = (j - 1) / n
        break
      }
  }
  return room
}

const SEARCH = { step: 0.25, far: 8 } // metres between rings, and the farthest ring
const ENOUGH = 0.75 // the share of its loop a pet needs dry to roam somewhere

// The nearest point, in rings round (x, z), that `fits`; null if none within SEARCH.far.
function nearest(x: number, z: number, fits: (x: number, z: number) => boolean) {
  for (let r = SEARCH.step; r <= SEARCH.far; r += SEARCH.step) {
    const n = Math.ceil((2 * Math.PI * r) / SEARCH.step)
    for (let k = 0; k < n; k++) {
      const [px, pz] = [
        x + r * Math.cos((2 * Math.PI * k) / n),
        z + r * Math.sin((2 * Math.PI * k) / n),
      ]
      if (fits(px, pz)) return { x: px, z: pz }
    }
  }
  return null
}

// Where a pet roams from: its placed spot if it has room to walk there, or else the nearest spot
// with no water within three quarters of its loop. A pet hemmed in by water settles for dry.
export function dryHome(ground: Uint8Array, x: number, z: number, id: PetId, seed: number) {
  const clear = clearance(id)
  const inside = (px: number, pz: number) => Math.hypot(px, pz) < HALF - clear
  const dry = (px: number, pz: number) => inside(px, pz) && !waterNear(ground, px, pz, clear)
  if (dry(x, z) && roomToRoam(ground, x, z, id, seed) >= ENOUGH) return { x, z }
  const loop = ENOUGH * walkOf(seed).r * Math.SQRT2 + clear
  const roomy = (px: number, pz: number) => inside(px, pz) && !waterNear(ground, px, pz, loop)
  return nearest(x, z, roomy) ?? (dry(x, z) ? { x, z } : (nearest(x, z, dry) ?? { x, z }))
}

const LEAVE = 0.6 // m/s a pet walks out of water at
const EASE = 0.5 // how fast its loop grows or shrinks, of its full size a second

// What a pet's drawing remembers between frames, so it can move to a new home without a jump.
export type Roam = {
  x: number // the home it roams round now
  z: number
  k: number // how much of its loop it walks now
  settled: boolean
  phase: number // stride offset that keeps the legs in step once settled
  stride: number
  heading: number
  px: number // where it was last drawn
  pz: number
}
export const roamAt = (x: number, z: number, k: number, settled: boolean): Roam => ({
  x,
  z,
  k,
  settled,
  phase: 0,
  stride: 0,
  heading: 0,
  px: x,
  pz: z,
})

const toward = (from: number, to: number, most: number) =>
  from + Math.max(-most, Math.min(most, to - from))

// Where to draw a pet this frame and how its body moves. Settled, it is petPose round its home.
// Moving to a new home or room, it walks there steadily, its steps counted from the ground it covers.
export function follow(
  r: Roam,
  id: PetId,
  seed: number,
  t: number,
  dt: number,
  home: { x: number; z: number },
  room: number,
  reduced: boolean,
): { x: number; z: number; pose: PetPose } {
  if (reduced) {
    Object.assign(r, roamAt(home.x, home.z, room, true))
    return { x: home.x, z: home.z, pose: STILL }
  }
  const away = Math.hypot(home.x - r.x, home.z - r.z)
  if (r.settled && away === 0 && r.k === room) {
    const p = petPose(id, seed, t, false, room)
    const pose = { ...p, stride: (p.stride + r.phase) % 1 }
    Object.assign(r, { stride: pose.stride, heading: p.heading, px: r.x + p.dx, pz: r.z + p.dz })
    return { x: r.px, z: r.pz, pose }
  }
  r.settled = false
  const go = Math.min(away, LEAVE * dt)
  if (away > 0) {
    r.x += ((home.x - r.x) * go) / away
    r.z += ((home.z - r.z) * go) / away
  }
  if (go === away) [r.x, r.z] = [home.x, home.z]
  r.k = toward(r.k, r.x === home.x && r.z === home.z ? room : 0, EASE * dt)
  const p = petPose(id, seed, t, false, r.k)
  const [x, z] = [r.x + p.dx, r.z + p.dz]
  const moved = Math.hypot(x - r.px, z - r.pz)
  r.stride = (r.stride + moved / reach(id)) % 1
  if (moved > 1e-6) r.heading = Math.atan2(-(z - r.pz), x - r.px)
  ;[r.px, r.pz] = [x, z]
  const g = GAIT[id]
  const tail = g.tail * (g.dog ? CARRY.dog : CARRY.cat) * Math.sin(2 * Math.PI * r.stride)
  const pose = { dx: p.dx, dz: p.dz, heading: r.heading, stride: r.stride, walk: 1, tail, head: 0 }
  if (r.x === home.x && r.z === home.z && r.k === room) {
    r.settled = true
    r.phase = (r.stride - petPose(id, seed, t, false, room).stride + 1) % 1
  }
  return { x, z, pose }
}
