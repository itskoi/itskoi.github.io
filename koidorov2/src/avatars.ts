import { useEffect, useState } from 'react'
import {
  Box3,
  DoubleSide,
  Mesh,
  MeshLambertMaterial,
  PerspectiveCamera,
  Scene,
  Sphere,
  Vector3,
  WebGLRenderer,
} from 'three'
import { type Brush, brush } from './brushes'
import { DEFAULT_DETAIL } from './detail'
import { FOOTPRINT, MODEL_IDS, model } from './models/models'
import { isPet, loadPet, type PetModel } from './models/pets'
import { studio } from './studio'

type Done = (url: string | null) => void

// Draws avatars one per frame, so a tab of detailed trees never freezes the timer, and keeps
// each for the visit. Once drawing fails (no WebGL), every request gets null for good.
export function avatarQueue(
  draw: (id: string) => string,
  nextFrame: (step: () => void) => void = requestAnimationFrame,
  // A pet's request waits for its model; loaded or not, it is then drawn.
  prepare: (id: string) => Promise<unknown> | undefined = () => undefined,
) {
  const drawn = new Map<string, string>()
  const queue: { id: string; done: Done }[] = []
  let failed = false
  let pending = false

  const schedule = () => {
    if (pending || !queue.length) return
    pending = true
    nextFrame(step)
  }
  const step = () => {
    pending = false
    const job = queue.shift()
    if (!job) return
    if (!failed && !drawn.has(job.id)) {
      try {
        drawn.set(job.id, draw(job.id))
      } catch {
        failed = true
      }
    }
    job.done(drawn.get(job.id) ?? null)
    schedule()
  }

  return {
    drawn: (id: string) => drawn.get(id),
    // Returns a cancel: an avatar still waiting is then never drawn.
    request(id: string, done: Done): () => void {
      const known = drawn.get(id)
      if (known || failed) {
        done(known ?? null)
        return () => {}
      }
      const job = { id, done }
      let cancelled = false
      const enqueue = () => {
        if (cancelled) return
        queue.push(job)
        schedule()
      }
      const wait = prepare(id)
      if (wait) wait.then(enqueue, enqueue)
      else enqueue()
      return () => {
        cancelled = true
        const i = queue.indexOf(job)
        if (i >= 0) queue.splice(i, 1)
      }
    },
  }
}

const SIZE = 128 // pixels, twice the shown size for sharp screens
const FOV = 30
const FILL = 0.92 // share of the frame the model spans
const VIEW = new Vector3(20, 18, 20).normalize() // the garden camera's direction

// Every model fills its avatar alike, whatever its height: the name and the garden show scale.
// From the garden camera's direction, the camera centres on the points' projected extent and
// backs off until it spans FILL of the frame. Box corners or a bounding sphere would leave a
// round crown at half the frame.
export function frame(camera: PerspectiveCamera, points: readonly Vector3[]) {
  const box = new Box3().setFromPoints([...points])
  const center = box.getCenter(new Vector3())
  let dist = box.getBoundingSphere(new Sphere()).radius / Math.sin(((FOV / 2) * Math.PI) / 180)
  const place = () => {
    camera.position.copy(center).addScaledVector(VIEW, dist)
    camera.lookAt(center)
    camera.updateMatrixWorld()
  }
  // Perspective makes one step slightly off; three settle it.
  for (let i = 0; i < 3; i++) {
    place()
    const seen = new Box3().setFromPoints(points.map((p) => p.clone().project(camera)))
    const mid = seen.getCenter(new Vector3())
    mid.z = center.clone().project(camera).z
    center.copy(mid.unproject(camera))
    const size = seen.getSize(new Vector3())
    dist *= Math.max(size.x, size.y) / 2 / FILL
  }
  place()
}

// About this many vertices per model are enough to find its outline.
const SAMPLES = 1500

function samplePoints(mesh: Mesh): Vector3[] {
  const pos = mesh.geometry.getAttribute('position')
  const step = Math.max(1, Math.ceil(pos.count / SAMPLES))
  const out: Vector3[] = []
  for (let i = 0; i < pos.count; i += step)
    out.push(new Vector3().fromBufferAttribute(pos, i).add(mesh.position))
  return out
}

export const hasAvatar = (b: Brush) => b.kind === 'mix' || MODEL_IDS.includes(b.id)

// A mix stands one plant from each layer together, tall at the back, packed a little closer
// than their footprints so they read as one bed.
function parts(b: Brush) {
  if (b.kind !== 'mix') return [{ id: b.id, x: 0, z: 0 }]
  const r = (id: string) => 0.55 * (FOOTPRINT[id]?.radius ?? 0.3)
  const [low, mid, tall] = [b.low[0], b.mid[0], b.tall[0]]
  return [
    { id: tall, x: 0, z: -(r(tall) + r(mid)) },
    { id: mid, x: -r(mid), z: 0 },
    { id: low, x: r(low) + r(mid), z: r(low) },
  ]
}

function makeStage() {
  const canvas = document.createElement('canvas')
  canvas.width = SIZE
  canvas.height = SIZE
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true })
  renderer.setClearColor(0, 0)
  const scene = new Scene()
  const { material } = studio(renderer, scene, DEFAULT_DETAIL, 100)
  return { canvas, renderer, scene, material, camera: new PerspectiveCamera(FOV, 1, 0.01, 200) }
}

// One renderer for every avatar: browsers allow only a few WebGL contexts per page.
let stage: ReturnType<typeof makeStage> | undefined

function drawAvatar(id: string): string {
  stage ??= makeStage()
  const { canvas, renderer, scene, material, camera } = stage
  const meshes = parts(brush(id)).map((p) => {
    const pet = DEFAULT_DETAIL > 1 ? loaded.get(p.id) : undefined
    const mesh = pet
      ? new Mesh(pet.geometry, new MeshLambertMaterial({ map: pet.texture, side: DoubleSide }))
      : new Mesh(model(p.id, DEFAULT_DETAIL), material)
    mesh.position.set(p.x, 0, p.z)
    scene.add(mesh)
    return mesh
  })
  frame(camera, meshes.flatMap(samplePoints))
  renderer.render(scene, camera)
  // Read in the same task as the render, before the drawing buffer is cleared.
  const url = canvas.toDataURL()
  for (const mesh of meshes) {
    scene.remove(mesh)
    // A pet's model is shared with the garden; only its avatar material is this draw's.
    if (mesh.material === material) mesh.geometry.dispose()
    else (mesh.material as MeshLambertMaterial).dispose()
  }
  return url
}

const loaded = new Map<string, PetModel>()
const avatars = avatarQueue(drawAvatar, requestAnimationFrame, (id) =>
  DEFAULT_DETAIL > 1 && isPet(id) ? loadPet(id).then((m) => loaded.set(id, m)) : undefined,
)

// The avatar's image URL, or null while it is drawn or when this device cannot draw 3D.
export function useAvatar(id: string): string | null {
  const [url, setUrl] = useState(() => avatars.drawn(id) ?? null)
  useEffect(() => avatars.request(id, setUrl), [id])
  return url
}
