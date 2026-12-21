import {
  BoxGeometry,
  BufferGeometry,
  Color,
  DataTexture,
  DirectionalLight,
  DoubleSide,
  Fog,
  HemisphereLight,
  InstancedMesh,
  Line,
  LinearFilter,
  LineBasicMaterial,
  type Material,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  MOUSE,
  PerspectiveCamera,
  Plane,
  PlaneGeometry,
  Quaternion,
  Raycaster,
  RingGeometry,
  Scene,
  SRGBColorSpace,
  TOUCH,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { type Brush, brush } from '../brushes'
import { type Garden, GRID, HALF, type Item, type Point } from '../garden'
import { FOOTPRINT, MODEL_IDS, model, tint } from '../models/models'
import { SWAY_AMOUNT, SWAY_SPEED, wander } from './motion'

export type SceneState = {
  garden: Garden
  mode: 'view' | 'edit'
  brush: Brush
  brushSize: number
  selected: number | null
}

const GROUND_COLORS = ['#c4a57c', '#9cbf7a', '#e6dcc2', '#6fa3b3'].map((c) => new Color(c))
const ACCENT = '#bf3b2b'
const MIN_STEP = 0.05 // metres between recorded stroke points

const UP = new Vector3(0, 1, 0)
const scratch = { m: new Matrix4(), q: new Quaternion(), p: new Vector3(), s: new Vector3() }

// Adds the breeze to a material: taller vertices move more, each instance on its own phase.
function withSway(material: MeshLambertMaterial, amount: number, time: { value: number }) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = time
    shader.vertexShader = `uniform float uTime;\n${shader.vertexShader}`.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      #ifdef USE_INSTANCING
        vec4 home = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        float phase = home.x * 0.7 + home.z * 0.5;
        float bend = ${amount.toFixed(4)} * pow(max(position.y, 0.0), 1.5);
        transformed.x += sin(uTime * ${SWAY_SPEED.toFixed(2)} + phase) * bend;
        transformed.z += cos(uTime * ${(SWAY_SPEED * 0.8).toFixed(2)} + phase) * bend * 0.6;
      #endif`,
    )
  }
  return material
}

function groundTexture(ground: Uint8Array, texture?: DataTexture) {
  const data = texture ? (texture.image.data as Uint8Array) : new Uint8Array(GRID * GRID * 4)
  for (let iz = 0; iz < GRID; iz++) {
    for (let ix = 0; ix < GRID; ix++) {
      const c = GROUND_COLORS[ground[iz * GRID + ix]]
      const grain = 0.96 + (((ix * 73856093) ^ (iz * 19349663)) % 9) / 100 // a little variety per cell
      const o = ((GRID - 1 - iz) * GRID + ix) * 4
      data[o] = Math.min(255, c.r * 255 * grain)
      data[o + 1] = Math.min(255, c.g * 255 * grain)
      data[o + 2] = Math.min(255, c.b * 255 * grain)
      data[o + 3] = 255
    }
  }
  const t = texture ?? new DataTexture(data, GRID, GRID)
  t.magFilter = LinearFilter
  t.colorSpace = SRGBColorSpace
  t.needsUpdate = true
  return t
}

export function createGardenScene(canvas: HTMLCanvasElement, onStroke: (points: Point[]) => void) {
  const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
  const renderer = new WebGLRenderer({ canvas, antialias: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  const scene = new Scene()
  scene.background = new Color('#dfe9e4')
  scene.fog = new Fog('#dfe9e4', 45, 90)
  const camera = new PerspectiveCamera(40, 1, 0.1, 200)
  camera.position.set(20, 18, 20)
  scene.add(new HemisphereLight('#f4f1e6', '#7d8f6a', 1.6))
  const sun = new DirectionalLight('#fff3dc', 1.6)
  sun.position.set(12, 20, 6)
  scene.add(sun)

  const controls = new OrbitControls(camera, canvas)
  controls.enableDamping = true
  controls.maxPolarAngle = Math.PI * 0.45
  controls.minDistance = 6
  controls.maxDistance = 60
  controls.screenSpacePanning = false

  const ground = new Mesh(
    new PlaneGeometry(HALF * 2, HALF * 2),
    new MeshLambertMaterial({ map: groundTexture(new Uint8Array(GRID * GRID)) }),
  )
  ground.rotation.x = -Math.PI / 2
  scene.add(ground)
  const slab = new Mesh(
    new BoxGeometry(HALF * 2, 1, HALF * 2),
    new MeshLambertMaterial({ color: '#8a6a48' }),
  )
  slab.position.y = -0.52 // its top sits under the ground plane, so they never fight for the same depth
  scene.add(slab)

  const time = { value: 0 }
  const meshes = new Map<string, InstancedMesh>()
  const geometries = new Map(MODEL_IDS.map((id) => [id, model(id)]))
  const materials = new Map<string, Material>(
    MODEL_IDS.map((id) => {
      const kind = brush(id).kind
      const m = new MeshLambertMaterial({
        vertexColors: true,
        side: kind === 'plant' ? DoubleSide : undefined,
      })
      if (kind === 'plant') return [id, withSway(m, SWAY_AMOUNT * 1.4, time)]
      if (kind === 'tree') return [id, withSway(m, SWAY_AMOUNT * 0.12, time)]
      return [id, m]
    }),
  )

  const ring = new Mesh(
    new RingGeometry(0.9, 1, 48),
    new MeshBasicMaterial({ color: ACCENT, transparent: true, opacity: 0.9 }),
  )
  ring.rotation.x = -Math.PI / 2
  ring.visible = false
  scene.add(ring)
  const cursor = new Mesh(
    new RingGeometry(0.94, 1, 48),
    new MeshBasicMaterial({ color: ACCENT, transparent: true, opacity: 0.7 }),
  )
  cursor.rotation.x = -Math.PI / 2
  cursor.visible = false
  scene.add(cursor)
  const trail = new Line(new BufferGeometry(), new LineBasicMaterial({ color: ACCENT }))
  scene.add(trail)

  let state: SceneState | null = null
  let animals: Item[] = []

  function place(mesh: InstancedMesh, n: number, i: Item, dx = 0, dz = 0, heading = i.turn) {
    scratch.p.set(i.x + dx, 0, i.z + dz)
    scratch.q.setFromAxisAngle(UP, heading)
    scratch.s.setScalar(i.scale)
    mesh.setMatrixAt(n, scratch.m.compose(scratch.p, scratch.q, scratch.s))
  }

  function setItems(items: Item[]) {
    const groups = new Map<string, Item[]>()
    for (const i of items) groups.set(i.brush, [...(groups.get(i.brush) ?? []), i])
    for (const id of MODEL_IDS) {
      const list = groups.get(id) ?? []
      let mesh = meshes.get(id)
      if (!mesh || mesh.instanceMatrix.count < list.length) {
        if (mesh) {
          scene.remove(mesh)
          mesh.dispose()
        }
        const capacity = Math.max(16, 2 ** Math.ceil(Math.log2(list.length + 1)))
        mesh = new InstancedMesh(
          geometries.get(id) as BufferGeometry,
          materials.get(id) as Material,
          capacity,
        )
        mesh.frustumCulled = false
        meshes.set(id, mesh)
        scene.add(mesh)
      }
      const plant = brush(id).kind === 'plant'
      list.forEach((i, n) => {
        place(mesh, n, i)
        mesh.setColorAt(n, plant ? tint(i.seed) : new Color('#ffffff'))
      })
      mesh.count = list.length
      mesh.instanceMatrix.needsUpdate = true
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    }
    animals = items.filter((i) => brush(i.brush).kind === 'animal')
  }

  function update(next: SceneState) {
    const prev = state
    state = next
    if (prev?.garden.ground !== next.garden.ground)
      groundTexture(next.garden.ground, ground.material.map as DataTexture)
    if (prev?.garden.items !== next.garden.items) setItems(next.garden.items)
    const edit = next.mode === 'edit'
    controls.mouseButtons = edit
      ? { LEFT: null, MIDDLE: MOUSE.DOLLY, RIGHT: MOUSE.ROTATE }
      : { LEFT: MOUSE.ROTATE, MIDDLE: MOUSE.DOLLY, RIGHT: MOUSE.PAN }
    controls.touches = edit
      ? { ONE: null, TWO: TOUCH.DOLLY_ROTATE }
      : { ONE: TOUCH.ROTATE, TWO: TOUCH.DOLLY_PAN }
    cursor.scale.setScalar(next.brush.id === 'select' ? 0.4 : next.brushSize)
    if (!edit) cursor.visible = false
    const chosen = next.garden.items.find((i) => i.id === next.selected)
    ring.visible = edit && !!chosen
    if (chosen) {
      ring.position.set(chosen.x, 0.03, chosen.z)
      ring.scale.setScalar(Math.max(0.5, FOOTPRINT[chosen.brush].radius * 0.6))
    }
  }

  const raycaster = new Raycaster()
  const floor = new Plane(UP, 0)
  function groundPoint(ev: PointerEvent): Point | null {
    const r = canvas.getBoundingClientRect()
    raycaster.setFromCamera(
      new Vector2(
        ((ev.clientX - r.left) / r.width) * 2 - 1,
        -((ev.clientY - r.top) / r.height) * 2 + 1,
      ),
      camera,
    )
    const hit = raycaster.ray.intersectPlane(floor, new Vector3())
    if (!hit || Math.abs(hit.x) >= HALF || Math.abs(hit.z) >= HALF) return null
    return { x: hit.x, z: hit.z }
  }

  let stroke: { pointer: number; points: Point[] } | null = null
  const touches = new Set<number>()
  const showTrail = (points: Point[]) =>
    trail.geometry.setFromPoints(points.map((p) => new Vector3(p.x, 0.04, p.z)))

  function down(ev: PointerEvent) {
    if (ev.pointerType === 'touch') touches.add(ev.pointerId)
    if (touches.size > 1) {
      stroke = null // a second finger turns the camera instead
      showTrail([])
      return
    }
    if (state?.mode !== 'edit' || ev.button !== 0) return
    const p = groundPoint(ev)
    if (!p) return
    stroke = { pointer: ev.pointerId, points: [p] }
    canvas.setPointerCapture(ev.pointerId)
  }
  function moveTo(ev: PointerEvent) {
    const p = groundPoint(ev)
    cursor.visible = state?.mode === 'edit' && !!p
    if (p) cursor.position.set(p.x, 0.03, p.z)
    if (!stroke || ev.pointerId !== stroke.pointer || !p) return
    const last = stroke.points[stroke.points.length - 1]
    if (Math.hypot(p.x - last.x, p.z - last.z) < MIN_STEP) return
    stroke.points.push(p)
    showTrail(stroke.points)
  }
  function up(ev: PointerEvent) {
    touches.delete(ev.pointerId)
    if (!stroke || ev.pointerId !== stroke.pointer) return
    const { points } = stroke
    stroke = null
    showTrail([])
    if (ev.type === 'pointerup') onStroke(points)
  }
  const noMenu = (ev: Event) => ev.preventDefault()
  canvas.addEventListener('pointerdown', down)
  canvas.addEventListener('pointermove', moveTo)
  canvas.addEventListener('pointerup', up)
  canvas.addEventListener('pointercancel', up)
  canvas.addEventListener('pointerleave', () => {
    cursor.visible = false
  })
  canvas.addEventListener('contextmenu', noMenu)

  const resize = () => {
    const { clientWidth: w, clientHeight: h } = canvas
    if (w === 0 || h === 0) return
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.zoom = Math.min(1, camera.aspect * 1.1) // a tall phone screen still shows the whole garden
    camera.updateProjectionMatrix()
  }
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  resize()

  let frame = 0
  const start = performance.now()
  function tick() {
    frame = requestAnimationFrame(tick)
    const reduced = reducedQuery.matches
    if (!reduced) time.value = (performance.now() - start) / 1000
    const keep = (v: number) => Math.max(-HALF, Math.min(HALF, v))
    controls.target.set(keep(controls.target.x), 0, keep(controls.target.z))
    controls.update()
    if (animals.length > 0) {
      const byBrush = new Map<string, number>()
      for (const i of animals) {
        const m = meshes.get(i.brush) as InstancedMesh
        const n = byBrush.get(i.brush) ?? 0
        byBrush.set(i.brush, n + 1)
        const w = wander(i.seed, time.value, reduced)
        place(m, n, i, w.dx, w.dz, reduced ? i.turn : w.heading)
        m.instanceMatrix.needsUpdate = true
      }
    }
    renderer.render(scene, camera)
  }
  tick()

  return {
    update,
    destroy() {
      cancelAnimationFrame(frame)
      observer.disconnect()
      controls.dispose()
      canvas.removeEventListener('pointerdown', down)
      canvas.removeEventListener('pointermove', moveTo)
      canvas.removeEventListener('pointerup', up)
      canvas.removeEventListener('pointercancel', up)
      canvas.removeEventListener('contextmenu', noMenu)
      for (const g of geometries.values()) g.dispose()
      for (const m of materials.values()) m.dispose()
      for (const m of meshes.values()) m.dispose()
      ground.material.map?.dispose()
      renderer.dispose()
    },
  }
}
