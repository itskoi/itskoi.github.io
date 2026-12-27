import {
  DirectionalLight,
  DoubleSide,
  HemisphereLight,
  MeshLambertMaterial,
  NeutralToneMapping,
  NoToneMapping,
  type Scene,
  type WebGLRenderer,
} from 'three'
import { leafTexture } from './models/leaves'
import { GROUND_LIGHT, HEMI_INTENSITY, SKY_LIGHT, SUN_INTENSITY, SUN_LIGHT } from './palette'
import { withSway } from './scene/scene'

// The garden's lights, tone mapping and model material, for one model drawn outside the garden
// (the growing tree, the brush avatars), so they always look as the garden draws them.
export function studio(renderer: WebGLRenderer, scene: Scene, detail: number, light: number) {
  renderer.toneMapping = detail > 1 ? NeutralToneMapping : NoToneMapping
  scene.add(new HemisphereLight(SKY_LIGHT, GROUND_LIGHT, (HEMI_INTENSITY * light) / 100))
  const sun = new DirectionalLight(SUN_LIGHT, (SUN_INTENSITY * light) / 100)
  sun.position.set(12, 20, 6)
  scene.add(sun)
  const leaves = detail > 1 ? leafTexture() : null
  const material = leaves
    ? withSway(
        new MeshLambertMaterial({
          vertexColors: true,
          map: leaves,
          alphaTest: 0.35,
          side: DoubleSide,
        }),
        0,
        { value: 0 },
        true,
      )
    : new MeshLambertMaterial({ vertexColors: true, side: DoubleSide })
  return {
    material,
    dispose() {
      material.dispose()
      leaves?.dispose()
    },
  }
}
