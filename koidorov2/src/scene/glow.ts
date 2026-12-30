import {
  CircleGeometry,
  Color,
  CustomBlending,
  DataTexture,
  DstColorFactor,
  DynamicDrawUsage,
  InstancedMesh,
  LinearFilter,
  Matrix4,
  MeshBasicMaterial,
  OneFactor,
  PlaneGeometry,
  type Scene,
  Vector3,
  ZeroFactor,
} from 'three'
import type { Point } from '../garden'
import { FLAME } from '../models/decor'

const WARM = new Color('#ffb04a')
const REACH = 3.2 // metres of ground a lantern lights
const HALO = 2 // metres across
const UP = new Vector3(0, 1, 0)

// How strongly lanterns glow at a Light setting (percent): more on a dim day, wavering a little.
export const glowAt = (light: number, time: number) =>
  (0.45 + 0.75 * Math.min(1, Math.max(0, (130 - light) / 80))) *
  (1 + 0.05 * Math.sin(time * 5.1) + 0.04 * Math.sin(time * 8.7 + 1))

// A round light, `at(r)` bright at r of the way out, easing to nothing at its rim.
function falloff(at: (r: number) => number) {
  const n = 128
  const data = new Uint8Array(n * n * 4)
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const r = Math.min(1, Math.hypot(x + 0.5 - n / 2, y + 0.5 - n / 2) / (n / 2 - 1))
      data.fill(255 * at(r) * (1 - r * r) ** 2, (y * n + x) * 4, (y * n + x) * 4 + 4)
    }
  const t = new DataTexture(data, n, n)
  t.magFilter = t.minFilter = LinearFilter
  t.needsUpdate = true
  return t
}

const LIGHT = {
  transparent: true,
  depthWrite: false,
  toneMapped: false,
  fog: false,
  blending: CustomBlending,
  blendDst: OneFactor,
  // Cut-out leaves leave the canvas partly see-through; light must not fill that in.
  blendSrcAlpha: ZeroFactor,
  blendDstAlpha: OneFactor,
} as const

// The light of every lantern: a pool on the ground and a halo in the air, one draw call each.
export function lanternGlow(scene: Scene) {
  // Multiplies the ground under it, so pebbles stay visible; the lantern's foot shades the middle.
  const pool = new MeshBasicMaterial({
    ...LIGHT,
    blendSrc: DstColorFactor,
    map: falloff((r) => Math.min(1, Math.max(0, (r - 0.08) * 10)) / (1 + 5 * r * r)),
  })
  const haze = new MeshBasicMaterial({
    ...LIGHT,
    blendSrc: OneFactor,
    map: falloff((r) => 0.9 / (1 + 22 * r * r)),
  })
  const disc = new CircleGeometry(REACH, 48).rotateX(-Math.PI / 2)
  const card = new PlaneGeometry(HALO, HALO)
  let spots: readonly Point[] = []
  let pools: InstancedMesh | null = null
  let halos: InstancedMesh | null = null
  const clear = () => {
    for (const m of [pools, halos])
      if (m) {
        scene.remove(m)
        m.dispose()
      }
    pools = halos = null
  }
  const m = new Matrix4()
  const p = new Vector3()
  return {
    place(next: readonly Point[]) {
      clear()
      spots = next
      if (!spots.length) return
      pools = new InstancedMesh(disc, pool, spots.length)
      halos = new InstancedMesh(card, haze, spots.length)
      halos.instanceMatrix.setUsage(DynamicDrawUsage)
      pools.frustumCulled = halos.frustumCulled = false
      for (const [i, s] of spots.entries()) pools.setMatrixAt(i, m.makeTranslation(s.x, 0.06, s.z))
      scene.add(pools, halos)
    },
    update(eye: Vector3, strength: number) {
      if (!halos) return
      pool.color.copy(WARM).multiplyScalar(strength * 1.5)
      haze.color.copy(WARM).multiplyScalar(strength * 0.5)
      // Each halo faces the camera from just in front of its lantern, clear of the roof's corners.
      for (const [i, s] of spots.entries()) {
        p.set(s.x, FLAME, s.z)
        m.lookAt(eye, p, UP)
        p.add(new Vector3().setFromMatrixColumn(m, 2).multiplyScalar(0.65))
        halos.setMatrixAt(i, m.setPosition(p))
      }
      halos.instanceMatrix.needsUpdate = true
    },
    dispose() {
      clear()
      for (const material of [pool, haze]) {
        material.map?.dispose()
        material.dispose()
      }
      disc.dispose()
      card.dispose()
    },
  }
}
