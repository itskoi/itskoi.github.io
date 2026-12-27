import { useEffect, useRef } from 'react'
import type { Brush } from './brushes'
import type { Garden, Point } from './garden'
import { createGardenScene } from './scene/scene'

export type GardenViewProps = {
  garden: Garden
  mode: 'view' | 'edit'
  brush: Brush
  brushSize: number
  selected: number | null
  detail: number
  light: number
  onStroke: (points: Point[]) => void
}

export function GardenView({ onStroke, ...state }: GardenViewProps) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const scene = useRef<ReturnType<typeof createGardenScene> | null>(null)
  const latest = useRef(onStroke)
  latest.current = onStroke

  useEffect(() => {
    if (!canvas.current) return
    const s = createGardenScene(canvas.current, (points) => latest.current(points))
    scene.current = s
    return () => {
      s.destroy()
      scene.current = null
    }
  }, [])

  const { garden, mode, brush, brushSize, selected, detail, light } = state
  useEffect(() => {
    scene.current?.update({ garden, mode, brush, brushSize, selected, detail, light })
  }, [garden, mode, brush, brushSize, selected, detail, light])

  return (
    <div className="garden-view">
      <canvas
        ref={canvas}
        aria-label={`Your garden: ${garden.items.length} things planted. ${
          mode === 'edit' ? 'Drag to paint.' : 'Drag to look around.'
        }`}
      />
    </div>
  )
}
