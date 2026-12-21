import type { Brush } from './brushes'
import type { Garden, Point } from './garden'

export type GardenViewProps = {
  garden: Garden
  mode: 'view' | 'edit'
  brush: Brush
  brushSize: number
  selected: number | null
  onStroke: (points: Point[]) => void
}

export function GardenView(_: GardenViewProps) {
  return <div className="garden-view" />
}
