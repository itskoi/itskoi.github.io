import {
  Box3,
  type BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  type Mesh,
  type MeshStandardMaterial,
  SRGBColorSpace,
  type Texture,
} from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { BAND } from '../palette'
import corgi from './pets/corgi.glb?url'
import retriever from './pets/retriever.glb?url'
import shorthair from './pets/shorthair.glb?url'

export const PET_IDS = ['corgi', 'retriever', 'shorthair'] as const
export type PetId = (typeof PET_IDS)[number]
export const isPet = (id: string): id is PetId => (PET_IDS as readonly string[]).includes(id)

// Nose to tail tip along the ground, in metres.
export const PET_LENGTH: Record<PetId, number> = { corgi: 0.75, retriever: 1.1, shorthair: 0.55 }

// How far each part of a pet's gait bends: swing and nod in radians, bob and lift as fractions of length.
export const STEP = { swing: 0.4, bob: 0.02, lift: 0.035, nod: 0.05 }

// What a pet does while it stands: dogs wag, the cat flicks; tail scales the swing.
export const GAIT: Record<PetId, { dog: boolean; tail: number }> = {
  corgi: { dog: true, tail: 0.35 }, // a short stub, so a small wiggle
  retriever: { dog: true, tail: 1 },
  shorthair: { dog: false, tail: 1 },
}

// Where each model bends, as fractions of its length from the tail end: legs below legTop
// (front of mid are front legs), the head beyond headX above headY, the tail behind tailX above tailY.
export type Body = {
  mid: number
  legTop: number
  tailX: number
  headX: number
  headY: number
  tailY: number
}
export const BODY: Record<PetId, Body> = {
  corgi: { mid: 0.45, legTop: 0.085, tailX: 0.12, headX: 0.8, headY: 0.36, tailY: 0.34 },
  retriever: { mid: 0.45, legTop: 0.21, tailX: 0.13, headX: 0.75, headY: 0.45, tailY: 0.38 },
  shorthair: { mid: 0.52, legTop: 0.17, tailX: 0.22, headX: 0.78, headY: 0.36, tailY: 0.24 },
}

// The ground one stride covers: each foot swings swing · legTop ahead and behind.
export const reach = (id: PetId) => 4 * STEP.swing * BODY[id].legTop * PET_LENGTH[id]

export type Gait = { stride: number; walk: number; tail: number; head: number }

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
const yaw = (x: number, z: number, a: number) => [
  x * Math.cos(a) - z * Math.sin(a),
  x * Math.sin(a) + z * Math.cos(a),
]

// Where one point of a pet's model goes as it walks and idles. The scene's shader (withGait) does
// the same sums on the GPU; this twin lets the tests read them.
export function bend(p: { x: number; y: number; z: number }, g: Gait, b: Body, L: number) {
  let { x, y, z } = p
  const top = b.legTop * L
  if (p.y < top) {
    const front = p.x > (b.mid - 0.5) * L
    const phase = 2 * Math.PI * (g.stride + (front === p.z > 0 ? 0 : 0.5))
    x += g.walk * STEP.swing * Math.sin(phase) * (top - p.y)
    y += g.walk * STEP.lift * L * Math.max(0, Math.cos(phase)) * (1 - p.y / top)
  }
  y += g.walk * STEP.bob * L * 0.5 * (1 - Math.cos(4 * Math.PI * g.stride)) * smooth(0, top, p.y)
  const headX = (b.headX - 0.5) * L
  const hw = smooth(headX, headX + 0.08 * L, p.x) * smooth((b.headY - 0.05) * L, b.headY * L, p.y)
  if (hw > 0) {
    const [dx, dz] = yaw(x - headX, z, g.head * hw)
    y += g.walk * STEP.nod * Math.sin(4 * Math.PI * g.stride) * dx * hw
    x = headX + dx
    z = dz
  }
  const tailX = (b.tailX - 0.5) * L
  if (p.x < tailX && p.y > b.tailY * L) {
    const [dx, dz] = yaw(x - tailX, z, (g.tail * (tailX - p.x)) / (b.tailX * L))
    x = tailX + dx
    z = dz
  }
  return { x, y, z }
}

// The source files stand Y up with the nose toward +z; the garden's animals face +x.
export function normalise(g: BufferGeometry, length: number): BufferGeometry {
  g.rotateY(Math.PI / 2)
  const box = new Box3().setFromBufferAttribute(g.getAttribute('position') as BufferAttribute)
  const k = length / (box.max.x - box.min.x)
  g.scale(k, k, k)
  box.min.multiplyScalar(k)
  box.max.multiplyScalar(k)
  g.translate(-(box.min.x + box.max.x) / 2, -box.min.y, -(box.min.z + box.max.z) / 2)
  return g
}

// HSL in 0..1 from sRGB bytes; a pixel pass over a 1024² texture cannot afford a Color per texel.
export function hsl(r8: number, g8: number, b8: number) {
  const [r, g, b] = [r8 / 255, g8 / 255, b8 / 255]
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const l = (max + min) / 2
  const d = max - min
  if (d === 0) return { h: 0, s: 0, l }
  const s = d / (1 - Math.abs(2 * l - 1))
  const h = max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4
  return { h: h / 6, s, l }
}

function rgb(h: number, s: number, l: number): [number, number, number] {
  const c = (1 - Math.abs(2 * l - 1)) * s
  const f = (n: number) => {
    const k = (n + h * 12) % 12
    return Math.round(255 * (l - (c / 2) * Math.max(-1, Math.min(k - 3, 9 - k, 1))))
  }
  return [f(0), f(8), f(4)]
}

const COPPER = { from: 15 / 360, to: 45 / 360, s: 0.35 }
const BLACK = { s: 0.04, range: 0.12 } // fur lands between the band floor and floor + range

// Brings a texture's pixels into the garden palette: paint clamps lightness into the band as
// paint() does; black turns the coat black, keeping its shading and the copper eyes.
export function coatPixels(data: Uint8ClampedArray, coat: 'paint' | 'black') {
  for (let i = 0; i < data.length; i += 4) {
    let { h, s, l } = hsl(data[i], data[i + 1], data[i + 2])
    const copper = h >= COPPER.from && h <= COPPER.to && s > COPPER.s
    if (coat === 'black' && !copper) {
      s = Math.min(s, BLACK.s)
      l = BAND.min + BLACK.range * l
    }
    const [r, g, b] = rgb(h, s, Math.min(BAND.max, Math.max(BAND.min, l)))
    data[i] = r
    data[i + 1] = g
    data[i + 2] = b
  }
}

export type PetModel = { geometry: BufferGeometry; texture: Texture }

const URLS: Record<PetId, string> = { corgi, retriever, shorthair }

function coatTexture(image: HTMLImageElement | ImageBitmap, coat: 'paint' | 'black') {
  const canvas = document.createElement('canvas')
  canvas.width = image.width
  canvas.height = image.height
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) throw new Error('no 2d canvas')
  ctx.drawImage(image, 0, 0)
  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height)
  coatPixels(pixels.data, coat)
  ctx.putImageData(pixels, 0, 0)
  const t = new CanvasTexture(canvas)
  t.colorSpace = SRGBColorSpace
  t.flipY = false // glTF's uv origin is the top left
  t.anisotropy = 4
  return t
}

async function readPet(id: PetId): Promise<PetModel> {
  const gltf = await new GLTFLoader().loadAsync(URLS[id])
  let mesh: Mesh | undefined
  gltf.scene.traverse((o) => {
    if (!mesh && (o as Mesh).isMesh) mesh = o as Mesh
  })
  const image = (mesh?.material as MeshStandardMaterial | undefined)?.map?.image as
    | HTMLImageElement
    | ImageBitmap
    | undefined
  if (!mesh || !image) throw new Error(`${id}: no textured mesh`)
  mesh.updateWorldMatrix(true, false)
  const g = new BufferGeometry()
  for (const name of ['position', 'normal', 'uv'])
    g.setAttribute(name, mesh.geometry.getAttribute(name))
  g.setIndex(mesh.geometry.getIndex())
  g.applyMatrix4(mesh.matrixWorld)
  const texture = coatTexture(image, id === 'shorthair' ? 'black' : 'paint')
  mesh.geometry.dispose()
  ;(mesh.material as MeshStandardMaterial).map?.dispose()
  return { geometry: normalise(g, PET_LENGTH[id]), texture }
}

const loads = new Map<PetId, Promise<PetModel>>()

// One fetch per pet for the visit; a failed one stays failed, and its pets keep their draft.
export function loadPet(id: PetId, read: (id: PetId) => Promise<PetModel> = readPet) {
  let load = loads.get(id)
  if (!load) {
    load = read(id)
    loads.set(id, load)
  }
  return load
}
