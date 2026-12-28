import type { Species } from '@/pomo/session'

// Bare comes last so saved codes keep their meaning; no brush paints it, it is the unpainted cell.
export const GROUNDS = ['soil', 'grass', 'path', 'water', 'gravel', 'stones', 'bare'] as const
export type Ground = (typeof GROUNDS)[number]
export type BrushKind = 'ground' | 'plant' | 'mix' | 'tree' | 'decoration' | 'animal' | 'tool'

type Base = { id: string; name: string; at: number; color: string }
export type Brush = Base &
  (
    | { kind: 'ground'; ground: Ground }
    | { kind: 'plant' }
    | { kind: 'mix'; low: string[]; mid: string[]; tall: string[] } // plant ids in three layers
    | { kind: 'tree'; species?: Species } // garden-only trees have no timer species
    | { kind: 'decoration' }
    | { kind: 'animal' }
    | { kind: 'tool' }
  )

// The order is the brush bar's order and, within a milestone, the order unlocks are named.
export const BRUSHES: readonly Brush[] = [
  { id: 'soil', name: 'Soil', kind: 'ground', ground: 'soil', at: 0, color: '#c4a57c' },
  { id: 'grass', name: 'Grass', kind: 'ground', ground: 'grass', at: 0, color: '#9cbf7a' },
  { id: 'feather', name: 'Feather grass', kind: 'plant', at: 0, color: '#c9a45e' },
  { id: 'phuong', name: 'Phượng', kind: 'tree', species: 'phuong', at: 0, color: '#d0503a' },
  { id: 'eraser', name: 'Eraser', kind: 'tool', at: 0, color: '#ffffff' },
  { id: 'select', name: 'Select', kind: 'tool', at: 0, color: '#1e2e26' },
  { id: 'move', name: 'Move', kind: 'tool', at: 0, color: '#5a6b78' },
  { id: 'path', name: 'Path', kind: 'ground', ground: 'path', at: 1, color: '#e6dcc2' },
  { id: 'allium', name: 'Allium', kind: 'plant', at: 2, color: '#6d5fbf' },
  { id: 'mai', name: 'Mai', kind: 'tree', species: 'mai', at: 3, color: '#eab93a' },
  { id: 'rocks', name: 'Rocks', kind: 'decoration', at: 5, color: '#a9aa9f' },
  { id: 'corgi', name: 'Corgi', kind: 'animal', at: 7, color: '#d98b45' },
  { id: 'water', name: 'Water', kind: 'ground', ground: 'water', at: 9, color: '#86b6c4' },
  { id: 'fescue', name: 'Blue fescue', kind: 'plant', at: 12, color: '#6f8e9e' },
  { id: 'dao', name: 'Đào', kind: 'tree', species: 'dao', at: 15, color: '#ec9fb3' },
  { id: 'lantern', name: 'Lantern', kind: 'decoration', at: 18, color: '#c6c7bc' },
  { id: 'cone', name: 'Coneflower', kind: 'plant', at: 21, color: '#d8684c' },
  { id: 'bench', name: 'Bench', kind: 'decoration', at: 25, color: '#9a7048' },
  { id: 'fountain', name: 'Fountain grass', kind: 'plant', at: 27, color: '#b9a27a' },
  { id: 'tre', name: 'Tre', kind: 'tree', species: 'tre', at: 30, color: '#7fa04e' },
  { id: 'gravel', name: 'Gravel', kind: 'ground', ground: 'gravel', at: 32, color: '#c9c4b6' },
  { id: 'fern', name: 'Fern', kind: 'plant', at: 34, color: '#7fae6a' },
  { id: 'thong', name: 'Thông', kind: 'tree', species: 'thong', at: 36, color: '#4a7544' },
  { id: 'boulder', name: 'Boulder', kind: 'decoration', at: 38, color: '#a9aa9f' },
  { id: 'lavender', name: 'Lavender', kind: 'plant', at: 40, color: '#9d86d6' },
  {
    id: 'banglang',
    name: 'Bằng lăng',
    kind: 'tree',
    species: 'banglang',
    at: 42,
    color: '#a874d6',
  },
  {
    id: 'stones',
    name: 'Stepping stones',
    kind: 'ground',
    ground: 'stones',
    at: 44,
    color: '#a9a48f',
  },
  { id: 'hydrangea', name: 'Hydrangea', kind: 'plant', at: 46, color: '#9db8e6' },
  { id: 'dua', name: 'Dừa', kind: 'tree', species: 'dua', at: 48, color: '#7fae5e' },
  { id: 'cairn', name: 'Cairn', kind: 'decoration', at: 50, color: '#b4b5aa' },
  { id: 'da', name: 'Đa', kind: 'tree', species: 'da', at: 52, color: '#4f7a35' },
  { id: 'mespilus', name: 'Snowy mespilus', kind: 'tree', at: 54, color: '#ece8dc' },
  { id: 'birch', name: 'West Himalayan birch', kind: 'tree', at: 56, color: '#d9d4c7' },
  { id: 'paperbark', name: 'Paperbark maple', kind: 'tree', at: 58, color: '#a5452a' },
  { id: 'crabapple', name: 'Crab apple', kind: 'tree', at: 60, color: '#f2a7bd' },
  { id: 'katsura', name: 'Katsura tree', kind: 'tree', at: 62, color: '#7a9450' },
  { id: 'ironwood', name: 'Persian ironwood', kind: 'tree', at: 64, color: '#5d7430' },
  { id: 'rowan', name: 'Rowan', kind: 'tree', at: 66, color: '#718b40' },
  { id: 'scotspine', name: 'Scots pine', kind: 'tree', at: 68, color: '#c0703a' },
  { id: 'cabbage', name: 'Cabbage tree', kind: 'tree', at: 70, color: '#7f9852' },
  { id: 'datepalm', name: 'Canary Island date palm', kind: 'tree', at: 72, color: '#5a8a42' },
  { id: 'screwpine', name: 'Screw pine', kind: 'tree', at: 74, color: '#628844' },
  { id: 'geranium', name: 'Hardy geranium', kind: 'plant', at: 76, color: '#7f86d6' },
  { id: 'rudbeckia', name: 'Black-eyed Susan', kind: 'plant', at: 78, color: '#e8b930' },
  { id: 'heuchera', name: 'Heuchera', kind: 'plant', at: 80, color: '#7a3f5c' },
  { id: 'salvia', name: 'Salvia', kind: 'plant', at: 82, color: '#5a4fc0' },
  { id: 'yarrow', name: 'Yarrow', kind: 'plant', at: 84, color: '#efe3b0' },
  { id: 'sedum', name: 'Sedum', kind: 'plant', at: 86, color: '#d58aa0' },
  { id: 'poker', name: 'Red hot poker', kind: 'plant', at: 88, color: '#e0582a' },
  { id: 'verbena', name: 'Verbena', kind: 'plant', at: 90, color: '#8a4fc0' },
  { id: 'daisy', name: 'Daisy', kind: 'plant', at: 92, color: '#f2efe6' },
  {
    id: 'meadow',
    name: 'Dry meadow',
    kind: 'mix',
    at: 94,
    color: '#c9a45e',
    low: ['fescue'],
    mid: ['feather', 'yarrow', 'daisy'],
    tall: ['cone', 'verbena'],
  },
  {
    id: 'bank',
    name: 'Grass bank',
    kind: 'mix',
    at: 96,
    color: '#b9a27a',
    low: ['fescue'],
    mid: ['fountain', 'rudbeckia'],
    tall: ['poker'],
  },
  {
    id: 'cottage',
    name: 'Cottage border',
    kind: 'mix',
    at: 98,
    color: '#7f86d6',
    low: ['geranium', 'heuchera'],
    mid: ['lavender', 'salvia', 'sedum'],
    tall: ['allium'],
  },
  { id: 'monstera', name: 'Monstera', kind: 'plant', at: 100, color: '#3f6e3a' },
  { id: 'anthurium', name: 'Anthurium', kind: 'plant', at: 102, color: '#c8283a' },
  { id: 'alocasia', name: 'Alocasia', kind: 'plant', at: 104, color: '#2f4a35' },
  { id: 'caladium', name: 'Caladium', kind: 'plant', at: 106, color: '#e58aa6' },
  { id: 'calathea', name: 'Calathea', kind: 'plant', at: 108, color: '#6b8f4e' },
  { id: 'strelitzia', name: 'Bird of paradise', kind: 'plant', at: 110, color: '#e8862a' },
  { id: 'banana', name: 'Banana', kind: 'plant', at: 112, color: '#8db04e' },
  {
    id: 'tropical',
    name: 'Tropical bed',
    kind: 'mix',
    at: 114,
    color: '#e58aa6',
    low: ['caladium', 'anthurium', 'calathea'],
    mid: ['alocasia', 'monstera', 'strelitzia'],
    tall: ['banana'],
  },
  { id: 'songbird', name: 'Songbird', kind: 'animal', at: 116, color: '#d8733a' },
  { id: 'butterfly', name: 'Butterfly', kind: 'animal', at: 118, color: '#e9822b' },
  { id: 'retriever', name: 'Golden retriever', kind: 'animal', at: 120, color: '#d9a55b' },
  { id: 'shorthair', name: 'British shorthair', kind: 'animal', at: 122, color: '#3b3a3c' },
]

const BY_ID = new Map(BRUSHES.map((b) => [b.id, b]))

export function brush(id: string): Brush {
  const found = BY_ID.get(id)
  if (!found) throw new Error(`Unknown brush ${id}`)
  return found
}

export const isBrushId = (id: unknown): id is string => typeof id === 'string' && BY_ID.has(id)

// Size and spacing sliders run 1..10; each kind turns them into metres that suit it.
export function strokeOptions(b: Brush, size: number, spacing: number) {
  switch (b.kind) {
    case 'plant':
    case 'mix':
      return { size: 0.2 + size * 0.15, spacing: 0.15 + spacing * 0.06 }
    case 'tree':
      return { size: 1, spacing: 1.5 + spacing * 0.5 }
    case 'decoration':
    case 'animal':
      return { size: 1, spacing: 0.5 + spacing * 0.4 }
    default:
      return { size: 0.25 + size * 0.25, spacing: 1 }
  }
}
