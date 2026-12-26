import type { Page } from '@playwright/test'

// The fixed garden the level-5 look and its frame-rate floor are judged on:
// about 40 trees, 2,000 plants in beds, a curving path, a pond and grass.
const GRID = 64
const CELL = 0.5
const HALF = (GRID * CELL) / 2
const [SOIL, GRASS, PATH, WATER] = [0, 1, 2, 3]

function mulberry32(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

type Row = [string, number, number, number, number, number]
type Bed = { x: number; z: number; rx: number; rz: number }

const BEDS: Bed[] = [
  { x: -7, z: 6, rx: 5, rz: 3 },
  { x: 6, z: -5, rx: 5, rz: 3 },
  { x: -1, z: 11, rx: 4, rz: 2.5 },
]
const pathZ = (x: number) => 4 * Math.sin(x / 6)
const inBed = (b: Bed, x: number, z: number) =>
  ((x - b.x) / b.rx) ** 2 + ((z - b.z) / b.rz) ** 2 < 1
const onPath = (x: number, z: number) => Math.abs(z - pathZ(x)) < 0.9
// The pond and its rocks sit well inside the round garden's 16 m rim.
const inPond = (x: number, z: number) => Math.hypot(x - 9, z - 9) < 3

export const DEMO_TREES = 40
export const DEMO_PLANTS = 2000

export function demoGarden() {
  const rand = mulberry32(2026)
  const ground = new Uint8Array(GRID * GRID)
  for (let iz = 0; iz < GRID; iz++) {
    for (let ix = 0; ix < GRID; ix++) {
      const x = -HALF + (ix + 0.5) * CELL
      const z = -HALF + (iz + 0.5) * CELL
      ground[iz * GRID + ix] = inPond(x, z)
        ? WATER
        : onPath(x, z)
          ? PATH
          : BEDS.some((b) => inBed(b, x, z))
            ? SOIL
            : GRASS
    }
  }
  const r3 = (n: number) => Math.round(n * 1000) / 1000
  const row = (brush: string, x: number, z: number, scale = 1): Row => [
    brush,
    r3(x),
    r3(z),
    r3(rand() * Math.PI * 2),
    r3(scale),
    Math.floor(rand() * 2 ** 31),
  ]
  const items: Row[] = []
  const species = ['phuong', 'mai', 'dao', 'tre']
  while (items.length < DEMO_TREES) {
    const a = rand() * Math.PI * 2
    const r = 9 + rand() * 6
    const [x, z] = [Math.cos(a) * r, Math.sin(a) * r]
    if (Math.abs(x) > HALF - 1.5 || Math.abs(z) > HALF - 1.5) continue
    if (onPath(x, z) || inPond(x, z) || BEDS.some((b) => inBed(b, x, z))) continue
    items.push(row(species[items.length % 4], x, z, 0.85 + rand() * 0.3))
  }
  const plants = ['feather', 'fescue', 'fountain', 'allium', 'cone']
  let n = 0
  while (n < DEMO_PLANTS) {
    const b = BEDS[n % BEDS.length]
    const [x, z] = [b.x + (rand() * 2 - 1) * b.rx, b.z + (rand() * 2 - 1) * b.rz]
    if (!inBed(b, x, z)) continue
    // Drifts: the plant changes with the angle around the bed, so like sits with like.
    const drift = Math.floor(((Math.atan2(z - b.z, x - b.x) + Math.PI) / (Math.PI * 2)) * 5)
    items.push(row(plants[(drift + Math.floor(rand() * 1.3)) % 5], x, z, 0.8 + rand() * 0.4))
    n++
  }
  items.push(row('lantern', -3, pathZ(-3) + 1.4), row('lantern', 4, pathZ(4) - 1.4))
  items.push(row('bench', 1, pathZ(1) + 2), row('corgi', 2, pathZ(2)))
  items.push(row('rocks', 6.5, 6.5), row('rocks', 11, 6), row('rocks', 7, 11.5))
  return {
    v: 1,
    best: 30,
    fresh: [],
    ground: Buffer.from(ground).toString('base64'),
    items,
  }
}

export async function seedDemo(page: Page) {
  await page.goto('/favicon.svg')
  const saved = JSON.stringify(demoGarden())
  await page.evaluate((text) => {
    localStorage.clear()
    localStorage.setItem('koidorov2.garden', text)
  }, saved)
  await page.goto('/koidorov2/')
}
