import {
  MeshDepthMaterial,
  MeshLambertMaterial,
  type WebGLProgramParametersWithUniforms,
  type WebGLRenderer,
} from 'three'
import { BREEZE } from './motion'
import { withSway } from './scene'

function patched(cutOut: boolean) {
  const m = withSway(
    cutOut ? new MeshLambertMaterial() : new MeshDepthMaterial(),
    0.01,
    { value: 0 },
    cutOut,
  )
  const shader = {
    vertexShader: 'void main() {\n#include <begin_vertex>\n}',
    fragmentShader: 'normal *= faceDirection;',
    uniforms: {},
  } as unknown as WebGLProgramParametersWithUniforms
  m.onBeforeCompile(shader, {} as WebGLRenderer)
  return shader.vertexShader
}

describe('sway shader', () => {
  it('draws the same breeze as sway()', () => {
    const glsl = patched(true)
    for (const n of Object.values(BREEZE)) expect(glsl).toContain(n.toFixed(2))
  })

  it('declares flutter only for cut-out materials', () => {
    expect(patched(true)).toContain('attribute float flutter')
    expect(patched(false)).not.toContain('flutter')
  })
})
