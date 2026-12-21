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
  light: number
  onStroke: (points: Point[]) => void
  labels?: readonly Label[]
}

type Box = { x: number; y: number; w: number; h: number }

// Screen y for each label box (anchored at its bottom centre) so none overlap: the nearest
// label, lowest on screen, keeps its spot and the ones behind it move up just enough.
export function spreadLabels(boxes: readonly Box[]): number[] {
  const ys = boxes.map((b) => b.y)
  const placed: Box[] = []
  for (const i of boxes.map((_, i) => i).sort((a, b) => boxes[b].y - boxes[a].y)) {
    const b = boxes[i]
    let y = b.y
    // y only falls, and each placed box can push it at most once, so this ends.
    for (let moved = true; moved; ) {
      moved = false
      for (const p of placed)
        if (Math.abs(p.x - b.x) < (p.w + b.w) / 2 && y > p.y - p.h && y - b.h < p.y) {
          y = p.y - p.h
          moved = true
        }
    }
    ys[i] = y
    placed.push({ ...b, y })
  }
  return ys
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
      const shown: { tag: HTMLLIElement; x: number; y: number; w: number; h: number }[] = []
      labels.forEach((l, i) => {
        const tag = tags.current[i]
        const at = scene.current?.toScreen(l.x, l.y, l.z)
        if (!tag) return
        tag.style.visibility = at ? 'visible' : 'hidden'
        if (at) shown.push({ tag, ...at, w: tag.offsetWidth, h: tag.offsetHeight })
      })
      spreadLabels(shown).forEach((y, i) => {
        shown[i].tag.style.transform = `translate(${shown[i].x}px, ${y}px) translate(-50%, -100%)`
      })
    }
    place()
    return () => cancelAnimationFrame(frame)
  }, [labels])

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
