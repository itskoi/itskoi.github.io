import { useEffect, useRef } from 'react'
import type { Brush } from './brushes'
import type { Label } from './gallery/layout'
import type { Garden, Point } from './garden'
import { createGardenScene } from './scene/scene'

export type GardenViewProps = {
  garden: Garden
  mode: 'view' | 'edit'
  brush: Brush
  brushSize: number
  selected: number | null
  detail: number
  onStroke: (points: Point[]) => void
  labels?: readonly Label[]
}

export function GardenView({ onStroke, labels, ...state }: GardenViewProps) {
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

  // Labels follow their models every frame through refs, without a React render per frame.
  const tags = useRef<(HTMLLIElement | null)[]>([])
  useEffect(() => {
    if (!labels) return
    let frame = 0
    const place = () => {
      frame = requestAnimationFrame(place)
      labels.forEach((l, i) => {
        const tag = tags.current[i]
        const at = scene.current?.toScreen(l.x, l.y, l.z)
        if (!tag) return
        tag.style.visibility = at ? 'visible' : 'hidden'
        if (at) tag.style.transform = `translate(${at.x}px, ${at.y}px) translate(-50%, -100%)`
      })
    }
    place()
    return () => cancelAnimationFrame(frame)
  }, [labels])

  const { garden, mode, brush, brushSize, selected, detail } = state
  useEffect(() => {
    scene.current?.update({ garden, mode, brush, brushSize, selected, detail })
  }, [garden, mode, brush, brushSize, selected, detail])

  return (
    <div className="garden-view">
      <canvas
        ref={canvas}
        aria-label={`Your garden: ${garden.items.length} things planted. ${
          mode === 'edit' ? 'Drag to paint.' : 'Drag to look around.'
        }`}
      />
      {labels && (
        <ul className="garden-labels" aria-label="Brushes">
          {labels.map((l, i) => (
            <li
              key={l.id}
              ref={(el) => {
                tags.current[i] = el
              }}
            >
              {l.name}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
