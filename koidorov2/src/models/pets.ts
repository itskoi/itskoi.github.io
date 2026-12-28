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
