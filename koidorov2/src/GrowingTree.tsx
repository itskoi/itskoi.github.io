import { useEffect, useRef } from 'react'
import {
  Color,
  DirectionalLight,
  DoubleSide,
  FrontSide,
  HemisphereLight,
  Mesh,
  MeshLambertMaterial,
  NeutralToneMapping,
  NoToneMapping,
  PerspectiveCamera,
  Scene,
  WebGLRenderer,
} from 'three'
import type { Species } from '@/pomo/session'
import { leafTexture } from './models/leaves'
import { treeModel } from './models/models'
import {
  backdrop,
  GROUND_LIGHT,
  HEMI_INTENSITY,
  SKY_LIGHT,
  SUN_INTENSITY,
  SUN_LIGHT,
} from './palette'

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
    renderer.toneMapping = detail > 1 ? NeutralToneMapping : NoToneMapping // as the garden does
    scene.add(new HemisphereLight(SKY_LIGHT, GROUND_LIGHT, (HEMI_INTENSITY * light) / 100))
    const sun = new DirectionalLight(SUN_LIGHT, (SUN_INTENSITY * light) / 100)
    sun.position.set(3, 6, 2)
    scene.add(sun)
    const geometry = treeModel(species, stage, detail)
    geometry.computeBoundingBox()
    const top = Math.max(0.6, geometry.boundingBox?.max.y ?? 1)
    const leaves = detail > 1 ? leafTexture() : null
    const material = new MeshLambertMaterial({
      vertexColors: true,
      map: leaves,
      alphaTest: leaves ? 0.35 : 0,
      side: leaves ? DoubleSide : FrontSide,
    })
    const tree = new Mesh(geometry, material)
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
      material.dispose()
      leaves?.dispose()
      renderer.dispose()
    }
  }, [species, stage, detail, light])
  return <canvas ref={canvas} className="growing-tree" />
}
