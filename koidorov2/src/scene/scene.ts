import {
  BufferAttribute,
  BufferGeometry,
  CircleGeometry,
  Color,
  DataTexture,
  DirectionalLight,
  DoubleSide,
  Fog,
  GridHelper,
  HemisphereLight,
  InstancedBufferAttribute,
  InstancedMesh,
  Line,
  LinearFilter,
  LinearMipmapLinearFilter,
  LineBasicMaterial,
  LineLoop,
  type Material,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshDepthMaterial,
  MeshLambertMaterial,
  MOUSE,
  NeutralToneMapping,
  NoColorSpace,
  NoToneMapping,
  PCFSoftShadowMap,
  PerspectiveCamera,
  Plane,
  Quaternion,
  Raycaster,
  RGBADepthPacking,
  RingGeometry,
  Scene,
  SRGBColorSpace,
  type Texture,
  TOUCH,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { type Brush, brush } from '../brushes'
import { type Garden, GRID, HALF, type Item, inGarden, type Point } from '../garden'
import { isRig, type Joint, poseMatrices, type RigId, rig } from '../models/animals'
import { isDecor } from '../models/decor'
import { fieldSpray, stone } from '../models/detailed'
import { leafTexture } from '../models/leaves'
import { FOOTPRINT, MODEL_IDS, model, tint, variantOf, variants } from '../models/models'
import { BODY, type Body, isPet, loadPet, PET_LENGTH, type PetId, STEP } from '../models/pets'
import { BUTTERFLY_KINDS, type ButterflyKind, butterflyKind, wingTexture } from '../models/wings'
import {
  backdrop,
  GROUND_LIGHT,
  HEMI_INTENSITY,
  LAWN,
  SHADOW_INTENSITY,
  SKY,
  SKY_LIGHT,
  SUN_INTENSITY,
  SUN_LIGHT,
} from '../palette'
import { gardenRim } from './garden-grid'
import { glowAt, lanternGlow } from './glow'
import { grassBlades } from './grass-field'
import { groundPixels, SMOOTH_FROM } from './ground'
import {
  BREEZE,
  behave,
  dryHome,
  follow,
  type Roam,
  roamAt,
  roomToRoam,
  SWAY_AMOUNT,
} from './motion'
import { CLUMP_KINDS, clump, lilyPad, pebble, pondLife, pondSurface, waterLily } from './pond'
import {
  FLAG_SHAPES,
  flagShape,
  flagstone,
  loosePebbles,
  STONE_RADIUS,
  steppingStones,
} from './stones'
import { decorMaterial, flagstoneMaterial, surfaceTiles, withGroundSurface } from './surfaces'

export type SceneState = {
  garden: Garden
  mode: 'view' | 'edit'
  brush: Brush
  brushSize: number
  selected: number | null
  detail: number
  light: number // percent of the palette's light
}

const TONE_FROM = 2
const SHADOWS_FROM = 4
const ACCENT = '#bf3b2b'
// Edit with any brush but Move: the left button and one finger draw a stroke.
const painting = (s: SceneState) => s.mode === 'edit' && s.brush.id !== 'move'

const MIN_STEP = 0.05 // metres between recorded stroke points

const UP = new Vector3(0, 1, 0)
const scratch = { m: new Matrix4(), q: new Quaternion(), p: new Vector3(), s: new Vector3() }

// Adds the breeze to a material: taller vertices bend more, and the wind is read at each vertex's
// place in the garden, so gusts roll across it. Cut-out materials also move each card's tip by its
// own flutter, and keep their authored normals on both faces, so a crown of cards lights as one
// volume instead of flipping dark on every card seen from behind.
export function withSway<M extends Material>(
  material: M,
  amount: number,
  time: { value: number },
  cutOut = false,
) {
  const f = (n: number) => n.toFixed(2)
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = time
    shader.vertexShader =
      `uniform float uTime;\n${cutOut ? 'attribute float flutter;\n' : ''}${shader.vertexShader}`.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
      #ifdef USE_INSTANCING
        vec4 place = modelMatrix * instanceMatrix * vec4(transformed, 1.0);
        float wind = sin(place.z * ${f(BREEZE.z)} + uTime * ${f(BREEZE.speed)} + place.x * ${f(BREEZE.x)})
          + ${f(BREEZE.tremor)} * sin(place.x * ${f(BREEZE.tremorX)} + place.y + uTime * ${f(BREEZE.tremorSpeed)});
        float bend = ${amount.toFixed(4)} * pow(max(position.y, 0.0), 1.5);
        transformed.xz += wind * bend * vec2(1.0, 0.6);
        ${cutOut ? 'transformed += vec3(wind, 0.24 * wind, -0.5 * wind) * flutter;' : ''}
      #endif`,
      )
    if (cutOut)
      shader.fragmentShader = shader.fragmentShader.replace('normal *= faceDirection;', '')
  }
  return material
}

// Bends a pet's model as it walks and idles, from its instance's gait (stride, walk, tail, head),
// by the regions of its BODY: the same sums as bend() in models/pets.
export function withGait<M extends Material>(material: M, b: Body, L: number) {
  const f = (n: number) => n.toFixed(4)
  const [top, headX, tailX] = [b.legTop * L, (b.headX - 0.5) * L, (b.tailX - 0.5) * L]
  material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      `attribute vec4 gait;\nvec2 yaw(vec2 d, float a) { return vec2(d.x * cos(a) - d.y * sin(a), d.x * sin(a) + d.y * cos(a)); }\n${shader.vertexShader}`.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
      {
        float walk = gait.y;
        float stride = gait.x;
        if (position.y < ${f(top)}) {
          bool front = position.x > ${f((b.mid - 0.5) * L)};
          float phase = 6.2831853 * (stride + ((front == (position.z > 0.0)) ? 0.0 : 0.5));
          transformed.x += walk * ${f(STEP.swing)} * sin(phase) * (${f(top)} - position.y);
          transformed.y += walk * ${f(STEP.lift * L)} * max(0.0, cos(phase)) * (1.0 - position.y / ${f(top)});
        }
        transformed.y += walk * ${f(STEP.bob * L)} * 0.5 * (1.0 - cos(12.5663706 * stride)) * smoothstep(0.0, ${f(top)}, position.y);
        float hw = smoothstep(${f(headX)}, ${f(headX + 0.08 * L)}, position.x) * smoothstep(${f((b.headY - 0.05) * L)}, ${f(b.headY * L)}, position.y);
        if (hw > 0.0) {
          vec2 d = yaw(vec2(transformed.x - ${f(headX)}, transformed.z), gait.w * hw);
          transformed.y += walk * ${f(STEP.nod)} * sin(12.5663706 * stride) * d.x * hw;
          transformed.xz = vec2(${f(headX)} + d.x, d.y);
        }
        if (position.x < ${f(tailX)} && position.y > ${f(b.tailY * L)}) {
          vec2 d = yaw(vec2(transformed.x - ${f(tailX)}, transformed.z), gait.z * (${f(tailX)} - position.x) / ${f(b.tailX * L)});
          transformed.xz = vec2(${f(tailX)} + d.x, d.y);
        }
      }`,
      )
  }
  return material
}

function groundTexture(pixels: { size: number; data: Uint8Array }) {
  const t = new DataTexture(pixels.data, pixels.size, pixels.size)
  t.magFilter = LinearFilter
  t.colorSpace = SRGBColorSpace
  if (pixels.size > GRID) {
    t.generateMipmaps = true
    t.minFilter = LinearMipmapLinearFilter
    t.anisotropy = 8
  }
  t.needsUpdate = true
  return t
}

export const SWAY: Record<string, number> = { plant: SWAY_AMOUNT * 1.4, tree: SWAY_AMOUNT * 0.12 }

// Solid things that are no brush's model: lily pads, pebbles, the plain stepping stones.
const PLAIN = 'plain'

function makeMaterials(
  detail: number,
  time: { value: number },
  leaves: Texture,
  decorLook: () => Material,
) {
  return new Map<string, { look: Material; depth: Material | null }>(
    [...MODEL_IDS, PLAIN].map((id) => {
      const kind = id === PLAIN ? null : brush(id).kind
      const sway = (kind && SWAY[kind]) || 0
      if (detail === 1) {
        const m = new MeshLambertMaterial({
          vertexColors: true,
          side: kind === 'plant' || kind === 'animal' ? DoubleSide : undefined,
        })
        return [id, { look: sway ? withSway(m, sway, time) : m, depth: null }]
      }
      if (detail >= SMOOTH_FROM && isDecor(id)) return [id, { look: decorLook(), depth: null }]
      const look = new MeshLambertMaterial({
        vertexColors: true,
        map: leaves,
        alphaTest: 0.35,
        alphaToCoverage: true,
        side: DoubleSide,
      })
      const depth = new MeshDepthMaterial({
        depthPacking: RGBADepthPacking,
        map: leaves,
        alphaTest: 0.35,
      })
      return [id, { look: withSway(look, sway, time, true), depth: withSway(depth, sway, time) }]
    }),
  )
}

export function createGardenScene(canvas: HTMLCanvasElement, onStroke: (points: Point[]) => void) {
  const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
  const renderer = new WebGLRenderer({ canvas, antialias: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.shadowMap.type = PCFSoftShadowMap
  // The sun and everything that casts stand still, so the shadow map is drawn only when the garden
  // or the level changes; leaves swaying in it is not worth a second full pass every frame.
  renderer.shadowMap.autoUpdate = false
  const scene = new Scene()
  const darkQuery = window.matchMedia('(prefers-color-scheme: dark)')
  const paper = new Color(SKY)
  scene.background = paper
  const fog = new Fog(SKY, 60, 150)
  scene.fog = fog
  const camera = new PerspectiveCamera(40, 1, 0.1, 200)
  camera.position.set(20, 18, 20)
  const hemi = new HemisphereLight(SKY_LIGHT, GROUND_LIGHT, HEMI_INTENSITY)
  scene.add(hemi)
  const sun = new DirectionalLight(SUN_LIGHT, SUN_INTENSITY)
  sun.position.set(12, 20, 6)
  sun.shadow.camera.left = -HALF * 1.45
  sun.shadow.camera.right = HALF * 1.45
  sun.shadow.camera.top = HALF * 1.45
  sun.shadow.camera.bottom = -HALF * 1.45
  sun.shadow.camera.near = 1
  sun.shadow.camera.far = 80
  sun.shadow.bias = -0.0004
  sun.shadow.normalBias = 0.03
  sun.shadow.intensity = SHADOW_INTENSITY
  scene.add(sun)

  const controls = new OrbitControls(camera, canvas)
  controls.enableDamping = true
  controls.maxPolarAngle = Math.PI * 0.45
  controls.minDistance = 6
  controls.maxDistance = 60
  controls.screenSpacePanning = false

  const ground = new Mesh(
    new CircleGeometry(HALF, 128),
    new MeshLambertMaterial({
      map: groundTexture(groundPixels(new Uint8Array(GRID * GRID), [], 1)),
      alphaTest: 0.5, // bare cells are see-through, so the paper shows under them
    }),
  )
  const surfaces = surfaceTiles()
  const mask: { value: Texture | null } = { value: null }
  const fine = { value: 0 } // 1 while the level shows surfaces
  withGroundSurface(ground.material, surfaces.tiles, mask, fine)
  const glow = { value: 0 }
  const decorLook = () => decorMaterial(surfaces.tiles, glow)
  const flagLook = flagstoneMaterial(surfaces.tiles)
  const lamps = lanternGlow(scene)
  ground.rotation.x = -Math.PI / 2
  ground.receiveShadow = true
  scene.add(ground)
  // The bare garden's rim, just under the ground so painted cells hide it.
  const gridLook = new LineBasicMaterial()
  const rim = new LineLoop(
    new BufferGeometry().setAttribute('position', new BufferAttribute(gardenRim(), 3)),
    gridLook,
  )
  rim.position.y = -0.01
  scene.add(rim)
  // 2 m cells on the paper around the garden; fog fades the lines into the paper with distance.
  let grid = new GridHelper(240, 120)
  // The paper, its fog and its grid follow the system's light or dark theme as it changes.
  const showBackdrop = () => {
    const b = backdrop(darkQuery.matches)
    paper.set(b.paper)
    fog.color.set(b.paper)
    gridLook.color.set(b.grid[0])
    scene.remove(grid)
    grid.dispose()
    grid = new GridHelper(240, 120, b.grid[0], b.grid[1])
    grid.position.y = -0.22
    scene.add(grid)
  }
  showBackdrop()
  darkQuery.addEventListener('change', showBackdrop)

  const time = { value: 0 }
  const leaves = leafTexture()
  const meshes = new Map<string, InstancedMesh>()
  let detail = 1
  let geometries = new Map<string, BufferGeometry>()
  let materials = makeMaterials(1, time, leaves, decorLook)
  const key = (id: string, variant: number) => `${id}:${variant}`
  // Pets drawn from their own models from level 2, once loaded; until then, their draft.
  const pets = new Map<PetId, { geometry: BufferGeometry; material: MeshLambertMaterial }>()
  const asked = new Set<PetId>()
  let destroyed = false
  function askForPet(id: PetId) {
    asked.add(id)
    loadPet(id).then(
      (m) => {
        if (destroyed) return
        pets.set(id, {
          geometry: m.geometry,
          material: withGait(
            new MeshLambertMaterial({ map: m.texture, side: DoubleSide }),
            BODY[id],
            PET_LENGTH[id],
          ),
        })
        const old = meshes.get(key(id, 0))
        if (old) {
          dropMesh(old)
          meshes.delete(key(id, 0))
        }
        if (state) setItems(state.garden.items)
      },
      (e) => console.warn(`${id} keeps its draft:`, e),
    )
  }

  // Everything a level decides: models, materials, light and shadows. The old ones are freed.
  function setDetail(level: number) {
    detail = level
    fine.value = level >= SMOOTH_FROM ? 1 : 0
    if (fine.value)
      surfaces.load(() => {
        canvas.dataset.surfaces = 'ready'
      })
    for (const g of geometries.values()) g.dispose()
    for (const m of materials.values()) {
      m.look.dispose()
      m.depth?.dispose()
    }
    for (const mesh of meshes.values()) dropMesh(mesh)
    meshes.clear()
    dropField()
    dropStones()
    dropPond()
    geometries = new Map(
      MODEL_IDS.filter((id) => !isRig(id)).flatMap((id) =>
        Array.from(
          { length: variants(id, level) },
          (_, v) => [key(id, v), model(id, level, v)] as const,
        ),
      ),
    )
    materials = makeMaterials(level, time, leaves, decorLook)
    buildRigs(level)
    renderer.toneMapping = level >= TONE_FROM ? NeutralToneMapping : NoToneMapping
    const shadows = level >= SHADOWS_FROM
    renderer.shadowMap.enabled = shadows
    sun.castShadow = shadows
    sun.shadow.map?.dispose()
    sun.shadow.map = null
    sun.shadow.mapSize.setScalar(level >= 5 ? 4096 : 2048)
    ground.material.needsUpdate = true
  }

  // The lawn: one instanced spray drawn over every Grass cell, from level 2 up, in raw jx3d tones.
  const LAWN_COLORS = LAWN.map((c) => new Color(c))
  let field: InstancedMesh | null = null
  function paintField(next: SceneState) {
    const blades = grassBlades(next.garden.ground, detail)
    const count = blades.length / 6
    if (field && field.instanceMatrix.count < count) {
      scene.remove(field)
      field.geometry.dispose()
      field.dispose()
      field = null
    }
    const material = materials.get('feather')
    if (!field && count > 0 && material) {
      field = new InstancedMesh(fieldSpray(), material.look, count)
      field.receiveShadow = true
      field.frustumCulled = false
      scene.add(field)
    }
    canvas.dataset.grass = String(count)
    if (!field) return
    const tone = new Color()
    for (let i = 0; i < count; i++) {
      const [x, z, turn, scale, pick, gain] = blades.subarray(i * 6, i * 6 + 6)
      scratch.p.set(x, 0, z)
      scratch.q.setFromAxisAngle(UP, turn)
      scratch.s.set(scale, scale, scale)
      field.setMatrixAt(i, scratch.m.compose(scratch.p, scratch.q, scratch.s))
      field.setColorAt(i, tone.copy(LAWN_COLORS[pick]).multiplyScalar(gain))
    }
    field.count = count
    field.instanceMatrix.needsUpdate = true
    if (field.instanceColor) field.instanceColor.needsUpdate = true
  }
  function dropField() {
    if (!field) return
    scene.remove(field)
    field.geometry.dispose()
    field.dispose()
    field = null
  }

  // Stepping stones: a slab on every Stones cell from level 2, a worn flagstone from level 3, and
  // the pebbles lying loose on Gravel.
  let stones: InstancedMesh[] = []
  function paintStones(next: SceneState) {
    dropStones()
    const laid = steppingStones(next.garden.ground, detail)
    const cells = Array.from({ length: laid.length / 4 }, (_, i) => laid.subarray(i * 4, i * 4 + 4))
    canvas.dataset.stones = String(cells.length)
    const plain = materials.get(PLAIN)?.look
    if (!plain) return
    const tone = new Color()
    const lay = (geometry: BufferGeometry, material: Material, count: number, casts: boolean) => {
      const mesh = new InstancedMesh(geometry, material, count)
      mesh.castShadow = casts
      mesh.receiveShadow = true
      mesh.frustumCulled = false
      stones.push(mesh)
      scene.add(mesh)
      return mesh
    }
    const fineStones = detail >= SMOOTH_FROM
    for (let shape = 0; shape < (fineStones ? FLAG_SHAPES : 1); shape++) {
      const mine = fineStones ? cells.filter(([, , turn]) => flagShape(turn) === shape) : cells
      if (!mine.length) continue
      const mesh = fineStones
        ? lay(flagstone(shape, STONE_RADIUS), flagLook, mine.length, true)
        : lay(stone(detail, STONE_RADIUS), plain, mine.length, true)
      mine.forEach(([x, z, turn, scale], i) => {
        scratch.p.set(x, 0, z)
        scratch.q.setFromAxisAngle(UP, turn)
        scratch.s.set(scale, 1, scale)
        mesh.setMatrixAt(i, scratch.m.compose(scratch.p, scratch.q, scratch.s))
        const odd = (turn * 97) % 1
        const t = 0.84 + odd * 0.3
        if (fineStones)
          tone.setRGB(t, t * (0.975 + odd * 0.025), t * (0.9 + ((odd * 13) % 1) * 0.14))
        else tone.setScalar(0.88 + (scale - 0.7) * 0.4)
        mesh.setColorAt(i, tone)
      })
    }
    const loose = loosePebbles(next.garden.ground, detail)
    if (!loose.length) return
    const mesh = lay(pebble(detail), plain, loose.length, false)
    loose.forEach((p, i) => {
      scratch.p.set(p.x, p.size * 0.12, p.z)
      scratch.q.setFromAxisAngle(UP, p.turn)
      scratch.s.setScalar(p.size)
      mesh.setMatrixAt(i, scratch.m.compose(scratch.p, scratch.q, scratch.s))
      mesh.setColorAt(
        i,
        tone.setRGB(p.tone, p.tone * (1 + p.cool * 0.06), p.tone * (1 + p.cool * 0.2)),
      )
    })
  }
  function dropStones() {
    for (const m of stones) {
      scene.remove(m)
      m.geometry.dispose()
      m.dispose()
    }
    stones = []
  }

  // The pond from level 3: its moving surface, and its pads, lilies, pebbles and bank clumps,
  // each kind one instanced mesh.
  let pond: (Mesh | InstancedMesh)[] = []
  function paintPond(next: SceneState) {
    dropPond()
    const ground = next.garden.ground
    const surface = detail >= 3 ? pondSurface(ground, time) : null
    canvas.dataset.pond = String(surface ? surface.geometry.getAttribute('position').count / 6 : 0)
    if (!surface) return
    pond.push(surface)
    const solid = materials.get(PLAIN)?.look
    const swaying = materials.get('feather')?.look
    if (!solid || !swaying) return
    const life = pondLife(ground, detail)
    const tone = new Color()
    const lay = (
      geometry: BufferGeometry,
      material: Material,
      rows: { x: number; z: number; turn: number }[],
      size: (i: number) => [number, number, number],
      shade: (i: number) => number,
    ) => {
      if (!rows.length) return geometry.dispose()
      const mesh = new InstancedMesh(geometry, material, rows.length)
      rows.forEach((r, i) => {
        scratch.p.set(r.x, 0, r.z)
        scratch.q.setFromAxisAngle(UP, r.turn)
        scratch.s.set(...size(i))
        mesh.setMatrixAt(i, scratch.m.compose(scratch.p, scratch.q, scratch.s))
        mesh.setColorAt(i, tone.setScalar(shade(i)))
      })
      mesh.receiveShadow = true
      mesh.frustumCulled = false
      pond.push(mesh)
    }
    const { pads, lilies, pebbles, clumps } = life
    lay(
      lilyPad(detail),
      solid,
      pads,
      (i) => [pads[i].size, 1, pads[i].size],
      (i) => 0.9 + pads[i].tone * 0.15,
    )
    for (const pink of [false, true]) {
      const rows = lilies.filter((l) => l.pink === pink)
      lay(
        waterLily(pink, detail),
        solid,
        rows,
        () => [1, 1, 1],
        () => 1,
      )
    }
    const s = (i: number) => pebbles[i].size
    lay(
      pebble(detail),
      solid,
      pebbles,
      (i) => [s(i), s(i), s(i)],
      (i) => 0.85 + pebbles[i].tone * 0.3,
    )
    for (const kind of CLUMP_KINDS) {
      const rows = clumps.filter((c) => c.kind === kind)
      lay(
        clump(kind, detail),
        swaying,
        rows,
        (i) => [rows[i].size, rows[i].size, rows[i].size],
        () => 1,
      )
    }
    for (const m of pond) scene.add(m)
  }
  function dropPond() {
    for (const m of pond) {
      scene.remove(m)
      m.geometry.dispose()
      if (m instanceof InstancedMesh) m.dispose()
      else (m.material as Material).dispose()
    }
    pond = []
  }

  function paintGround(next: SceneState) {
    const old = ground.material.map
    const pixels = groundPixels(next.garden.ground, next.garden.items, detail)
    ground.material.map = groundTexture(pixels)
    mask.value?.dispose()
    mask.value = pixels.mask ? groundTexture({ size: pixels.size, data: pixels.mask }) : null
    if (mask.value) mask.value.colorSpace = NoColorSpace
    ground.material.needsUpdate = true
    old?.dispose()
  }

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
  // Each pet's dry home and how much of its loop it may walk there, by item id, and what its
  // drawing remembers so it can walk to a new home rather than jump.
  let aims = new Map<number, { x: number; z: number; home: Point; room: number }>()
  const roams = new Map<number, Roam>()

  // Songbirds and butterflies: one instanced mesh per moving part, posed every frame. Butterflies
  // come as one set per kind, each kind's wings painted with its own texture from level 2.
  type RigSet = {
    id: RigId
    kind: ButterflyKind | null
    joints: Joint[]
    meshes: InstancedMesh[]
    wings: Material | null
    items: Item[]
  }
  let rigSets: RigSet[] = []
  function rigMeshes(set: RigSet, capacity: number) {
    const look = materials.get(set.id)?.look
    if (!look) return []
    return set.joints.map((j) => {
      const mesh = new InstancedMesh(
        j.geometry,
        set.wings && j.name.startsWith('wing') ? set.wings : look,
        capacity,
      )
      mesh.count = 0
      mesh.receiveShadow = true
      mesh.frustumCulled = false
      scene.add(mesh)
      return mesh
    })
  }
  function buildRigs(level: number) {
    dropRigs()
    const sets: [RigId, ButterflyKind | null][] = [
      ['songbird', null],
      ...BUTTERFLY_KINDS.map((k) => ['butterfly', k] as [RigId, ButterflyKind]),
    ]
    rigSets = sets.map(([id, kind]) => {
      const set: RigSet = {
        id,
        kind,
        joints: rig(id, level, kind ?? undefined),
        meshes: [],
        wings:
          kind && level > 1
            ? new MeshLambertMaterial({ map: wingTexture(kind), side: DoubleSide, alphaTest: 0.5 })
            : null,
        items: [],
      }
      set.meshes = rigMeshes(set, 16)
      return set
    })
  }
  function dropRigs() {
    for (const set of rigSets) {
      for (const mesh of set.meshes) {
        scene.remove(mesh)
        mesh.dispose()
      }
      for (const j of set.joints) j.geometry.dispose()
      if (set.wings instanceof MeshLambertMaterial) set.wings.map?.dispose()
      set.wings?.dispose()
    }
    rigSets = []
  }
  function setRigItems(items: Item[]) {
    for (const set of rigSets) {
      set.items = items.filter(
        (i) => i.brush === set.id && (!set.kind || butterflyKind(i.seed) === set.kind),
      )
      if (set.meshes[0] && set.meshes[0].instanceMatrix.count < set.items.length) {
        for (const mesh of set.meshes) {
          scene.remove(mesh)
          mesh.dispose()
        }
        set.meshes = rigMeshes(set, 2 ** Math.ceil(Math.log2(set.items.length + 1)))
      }
      for (const mesh of set.meshes) mesh.count = set.items.length
    }
  }
  const placement = new Matrix4()
  const jointWorld = new Matrix4()
  function poseRigs(reduced: boolean) {
    for (const set of rigSets)
      set.items.forEach((i, n) => {
        const pose = behave(set.id, i.seed, time.value, reduced)
        scratch.p.set(i.x + pose.dx, pose.dy, i.z + pose.dz)
        scratch.q.setFromAxisAngle(UP, reduced ? i.turn : pose.heading)
        scratch.s.setScalar(i.scale)
        placement.compose(scratch.p, scratch.q, scratch.s)
        poseMatrices(set.id, set.joints, pose).forEach((m, k) => {
          set.meshes[k].setMatrixAt(n, jointWorld.multiplyMatrices(placement, m))
          set.meshes[k].instanceMatrix.needsUpdate = true
        })
      })
  }

  // A pet model's mesh shares the loaded model's buffers and adds each instance's gait.
  function gaitGeometry(model: BufferGeometry, capacity: number) {
    const g = new BufferGeometry()
    for (const [name, a] of Object.entries(model.attributes)) g.setAttribute(name, a)
    g.setIndex(model.getIndex())
    return g.setAttribute('gait', new InstancedBufferAttribute(new Float32Array(capacity * 4), 4))
  }

  function dropMesh(mesh: InstancedMesh) {
    scene.remove(mesh)
    mesh.dispose()
    if (mesh.geometry.hasAttribute('gait')) mesh.geometry.dispose()
  }

  function place(mesh: InstancedMesh, n: number, i: Item, dx = 0, dz = 0, heading = i.turn) {
    scratch.p.set(i.x + dx, 0, i.z + dz)
    scratch.q.setFromAxisAngle(UP, heading)
    scratch.s.setScalar(i.scale)
    mesh.setMatrixAt(n, scratch.m.compose(scratch.p, scratch.q, scratch.s))
  }

  function setItems(items: Item[]) {
    const groups = new Map<string, Item[]>()
    for (const i of items) {
      const k = key(i.brush, variantOf(i.brush, i.seed, detail))
      const list = groups.get(k)
      if (list) list.push(i)
      else groups.set(k, [i])
    }
    for (const [k, geometry] of geometries) {
      const id = k.slice(0, k.indexOf(':'))
      const list = groups.get(k) ?? []
      if (detail > 1 && list.length > 0 && isPet(id) && !asked.has(id)) askForPet(id)
      const pet = detail > 1 && isPet(id) ? pets.get(id) : undefined
      let mesh = meshes.get(k)
      if (!mesh || mesh.instanceMatrix.count < list.length) {
        if (mesh) dropMesh(mesh)
        const capacity = Math.max(16, 2 ** Math.ceil(Math.log2(list.length + 1)))
        const material = materials.get(id)
        if (!material) continue
        mesh = new InstancedMesh(
          pet ? gaitGeometry(pet.geometry, capacity) : geometry,
          pet?.material ?? material.look,
          capacity,
        )
        if (material.depth && !pet) mesh.customDepthMaterial = material.depth
        // Plants are too low to throw a shadow worth drawing; animals walk, and the map is not redrawn as they do.
        mesh.castShadow = brush(id).kind === 'tree' || brush(id).kind === 'decoration'
        mesh.receiveShadow = true
        mesh.frustumCulled = false
        meshes.set(k, mesh)
        scene.add(mesh)
      }
      const kind = brush(id).kind
      const tinted = kind === 'plant' || (kind === 'tree' && detail > 1)
      list.forEach((i, n) => {
        place(mesh, n, i)
        mesh.setColorAt(n, tinted ? tint(i.seed) : new Color('#ffffff'))
      })
      mesh.count = list.length
      mesh.instanceMatrix.needsUpdate = true
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    }
    animals = items.filter((i) => brush(i.brush).kind === 'animal' && !isRig(i.brush))
    setRigItems(items)
    lamps.place(detail >= SMOOTH_FROM ? items.filter((i) => i.brush === 'lantern') : [])
  }

  function update(next: SceneState) {
    const prev = state
    state = next
    if (prev?.light !== next.light) {
      hemi.intensity = (HEMI_INTENSITY * next.light) / 100
      sun.intensity = (SUN_INTENSITY * next.light) / 100
    }
    const relevel = prev?.detail !== next.detail
    if (relevel) setDetail(next.detail)
    const itemsChanged = prev?.garden.items !== next.garden.items
    if (relevel || prev?.garden.ground !== next.garden.ground || (itemsChanged && detail >= 3))
      paintGround(next)
    if (itemsChanged || prev?.garden.ground !== next.garden.ground) {
      const { ground, items } = next.garden
      const was = aims
      aims = new Map()
      for (const i of items) {
        if (!isPet(i.brush)) continue
        const home = dryHome(ground, i.x, i.z, i.brush, i.seed)
        const room = roomToRoam(ground, home.x, home.z, i.brush, i.seed)
        aims.set(i.id, { x: i.x, z: i.z, home, room })
        const old = was.get(i.id)
        // Pets in the garden as it loads start settled; one placed or moved later starts where it was put.
        if (!prev) roams.set(i.id, roamAt(home.x, home.z, room, true))
        else if (!old || old.x !== i.x || old.z !== i.z) roams.set(i.id, roamAt(i.x, i.z, 0, false))
      }
      for (const id of roams.keys()) if (!aims.has(id)) roams.delete(id)
    }
    if (relevel || itemsChanged) {
      setItems(next.garden.items)
      renderer.shadowMap.needsUpdate = true
    }
    if (relevel || prev?.garden.ground !== next.garden.ground) {
      paintField(next)
      paintStones(next)
      paintPond(next)
      renderer.shadowMap.needsUpdate = true
    }
    const edit = next.mode === 'edit'
    const paints = painting(next)
    controls.mouseButtons = paints
      ? { LEFT: null, MIDDLE: MOUSE.DOLLY, RIGHT: MOUSE.ROTATE }
      : { LEFT: MOUSE.ROTATE, MIDDLE: MOUSE.DOLLY, RIGHT: edit ? MOUSE.ROTATE : MOUSE.PAN }
    controls.touches = paints
      ? { ONE: null, TWO: TOUCH.DOLLY_ROTATE }
      : { ONE: TOUCH.ROTATE, TWO: TOUCH.DOLLY_PAN }
    cursor.scale.setScalar(next.brush.id === 'select' ? 0.4 : next.brushSize)
    if (!paints) cursor.visible = false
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
    if (!hit || !inGarden(hit)) return null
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
    if (!state || !painting(state) || ev.button !== 0) return
    const p = groundPoint(ev)
    if (!p) return
    stroke = { pointer: ev.pointerId, points: [p] }
    canvas.setPointerCapture(ev.pointerId)
  }
  function moveTo(ev: PointerEvent) {
    const p = groundPoint(ev)
    cursor.visible = !!state && painting(state) && !!p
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
    const before = time.value
    if (!reduced) time.value = (performance.now() - start) / 1000
    const dt = Math.min(0.1, time.value - before) // a hidden tab comes back without a leap
    const t = controls.target
    const k = Math.min(1, HALF / (Math.hypot(t.x, t.z) || 1))
    t.set(t.x * k, 0, t.z * k)
    controls.update()
    if (animals.length > 0) {
      const byBrush = new Map<string, number>()
      for (const i of animals) {
        if (!isPet(i.brush)) continue
        const m = meshes.get(key(i.brush, 0)) as InstancedMesh
        const n = byBrush.get(i.brush) ?? 0
        byBrush.set(i.brush, n + 1)
        const [aim, roam] = [aims.get(i.id), roams.get(i.id)]
        if (!aim || !roam) continue
        const {
          x,
          z,
          pose: w,
        } = follow(roam, i.brush, i.seed, time.value, dt, aim.home, aim.room, reduced)
        place(m, n, i, x - i.x, z - i.z, reduced ? i.turn : w.heading)
        m.instanceMatrix.needsUpdate = true
        const gait = m.geometry.getAttribute('gait')
        if (gait) {
          gait.setXYZW(n, w.stride, w.walk, w.tail, w.head)
          gait.needsUpdate = true
        }
      }
    }
    poseRigs(reduced)
    glow.value = glowAt(state?.light ?? 100, time.value)
    lamps.update(camera.position, glow.value)
    renderer.render(scene, camera)
  }
  tick()

  return {
    update,
    destroy() {
      destroyed = true
      for (const p of pets.values()) p.material.dispose()
      cancelAnimationFrame(frame)
      darkQuery.removeEventListener('change', showBackdrop)
      grid.dispose()
      observer.disconnect()
      controls.dispose()
      canvas.removeEventListener('pointerdown', down)
      canvas.removeEventListener('pointermove', moveTo)
      canvas.removeEventListener('pointerup', up)
      canvas.removeEventListener('pointercancel', up)
      canvas.removeEventListener('contextmenu', noMenu)
      for (const g of geometries.values()) g.dispose()
      for (const m of materials.values()) {
        m.look.dispose()
        m.depth?.dispose()
      }
      for (const m of meshes.values()) dropMesh(m)
      dropRigs()
      dropPond()
      dropField()
      dropStones()
      leaves.dispose()
      ground.material.map?.dispose()
      mask.value?.dispose()
      flagLook.dispose()
      lamps.dispose()
      surfaces.dispose()
      renderer.dispose()
    },
  }
}
