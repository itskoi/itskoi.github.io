import { useEffect, useRef } from 'react'
import { Color, Mesh, PerspectiveCamera, Scene, WebGLRenderer } from 'three'
import type { Species } from '@/pomo/session'
import { treeModel } from './models/models'
import { backdrop } from './palette'
import { studio } from './studio'

const SPIN = 0.25 // radians a second

export function GrowingTree({
  species,
  stage,
  detail,
  light,
}: {
  species: Species
  stage: number
  detail: number
  light: number
}) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const el = canvas.current
    if (!el) return
    const renderer = new WebGLRenderer({ canvas: el, antialias: true, alpha: true })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setSize(el.clientWidth, el.clientHeight, false)
    const scene = new Scene()
    const look = studio(renderer, scene, detail, light)
    const geometry = treeModel(species, stage, detail)
    geometry.computeBoundingBox()
    const top = Math.max(0.6, geometry.boundingBox?.max.y ?? 1)
    const tree = new Mesh(geometry, look.material)
    scene.add(tree)
    const camera = new PerspectiveCamera(35, el.clientWidth / el.clientHeight || 1, 0.05, 50)
    camera.position.set(top * 1.6, top * 0.9, top * 1.6)
    camera.lookAt(0, top * 0.45, 0)
    // Stands on the same paper as the garden, light or dark with the system theme.
    const darkQuery = window.matchMedia('(prefers-color-scheme: dark)')
    const paper = new Color()
    scene.background = paper
    const showBackdrop = () => paper.set(backdrop(darkQuery.matches).paper)
    showBackdrop()
    darkQuery.addEventListener('change', showBackdrop)
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0
    const start = performance.now()
    const tick = () => {
      frame = requestAnimationFrame(tick)
      if (!reduced.matches) tree.rotation.y = ((performance.now() - start) / 1000) * SPIN
      renderer.render(scene, camera)
    }
    tick()
    return () => {
      cancelAnimationFrame(frame)
      darkQuery.removeEventListener('change', showBackdrop)
      geometry.dispose()
      look.dispose()
      renderer.dispose()
    }
  }, [species, stage, detail, light])
  return <canvas ref={canvas} className="growing-tree" />
}
