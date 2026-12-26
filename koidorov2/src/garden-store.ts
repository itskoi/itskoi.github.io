import { SAVE_PROBLEM } from '@/pomo/storage'
import { GROUNDS, isBrushId } from './brushes'
import { BARE, blankGarden, CELL, type Garden, GRID, HALF, type Item, inGarden } from './garden'

export const GARDEN_KEY = 'koidorov2.garden'
export const CORRUPT_KEY = 'koidorov2.garden.corrupt'
const READ_PROBLEM = 'Your painted garden could not be read, so it starts blank. A copy was kept.'
const COPY_PROBLEM =
  'Your painted garden could not be read or backed up, so nothing will be saved over it.'

export type Saved = { garden: Garden; best: number; fresh: string[] }
type Row = [string, number, number, number, number, number]

// Set when unreadable data has no backup, so saving must not overwrite the only copy.
let holdSaves = false

const round = (n: number) => Math.round(n * 1000) / 1000

export function serialize({ garden, best, fresh }: Saved): string {
  const items: Row[] = garden.items.map((i) => [
    i.brush,
    round(i.x),
    round(i.z),
    round(i.turn),
    round(i.scale),
    i.seed,
  ])
  return JSON.stringify({
    v: 1,
    best,
    fresh,
    ground: btoa(String.fromCharCode(...garden.ground)),
    items,
  })
}

const isRow = (r: unknown): r is Row =>
  Array.isArray(r) &&
  r.length === 6 &&
  isBrushId(r[0]) &&
  r.slice(1).every((n) => typeof n === 'number' && Number.isFinite(n))

function decodeGround(text: unknown): Uint8Array | null {
  if (typeof text !== 'string') return null
  let bytes: string
  try {
    bytes = atob(text)
  } catch {
    return null
  }
  if (bytes.length !== GRID * GRID) return null
  const ground = Uint8Array.from(bytes, (c) => c.charCodeAt(0))
  return ground.every((c) => c < GROUNDS.length) ? ground : null
}

// Returns null unless the text is a valid saved garden.
export function parseGarden(text: string): Saved | null {
  let v: unknown
  try {
    v = JSON.parse(text)
  } catch {
    return null
  }
  if (typeof v !== 'object' || v === null) return null
  const o = v as Record<string, unknown>
  const ground = decodeGround(o.ground)
  if (
    o.v !== 1 ||
    !Number.isInteger(o.best) ||
    (o.best as number) < 0 ||
    !Array.isArray(o.fresh) ||
    !o.fresh.every(isBrushId) ||
    !Array.isArray(o.items) ||
    !o.items.every(isRow) ||
    !ground
  ) {
    return null
  }
  // Gardens saved when the plot was square lose what lies outside the circle.
  ground.forEach((_, i) => {
    const x = -HALF + ((i % GRID) + 0.5) * CELL
    const z = -HALF + (Math.floor(i / GRID) + 0.5) * CELL
    if (!inGarden({ x, z })) ground[i] = BARE
  })
  const rows = (o.items as Row[]).filter(([, x, z]) => inGarden({ x, z }))
  const items: Item[] = rows.map(([brush, x, z, turn, scale, seed], n) => ({
    id: n + 1,
    brush,
    x,
    z,
    turn,
    scale,
    seed,
  }))
  return {
    garden: { ground, items, nextId: items.length + 1 },
    best: o.best as number,
    fresh: o.fresh as string[],
  }
}

const blank = (): Saved => ({ garden: blankGarden(), best: 0, fresh: [] })

export function loadGarden(): { saved: Saved; problem: string | null } {
  holdSaves = false
  let raw: string | null
  try {
    raw = localStorage.getItem(GARDEN_KEY)
  } catch {
    return { saved: blank(), problem: SAVE_PROBLEM }
  }
  if (raw === null) return { saved: blank(), problem: null }
  const saved = parseGarden(raw)
  if (saved) return { saved, problem: null }
  try {
    localStorage.setItem(CORRUPT_KEY, raw)
  } catch {
    holdSaves = true
    return { saved: blank(), problem: COPY_PROBLEM }
  }
  return { saved: blank(), problem: READ_PROBLEM }
}

// Returns a message for the page if saving failed.
export function saveGarden(saved: Saved): string | null {
  if (holdSaves) return SAVE_PROBLEM
  try {
    localStorage.setItem(GARDEN_KEY, serialize(saved))
    return null
  } catch {
    return SAVE_PROBLEM
  }
}
