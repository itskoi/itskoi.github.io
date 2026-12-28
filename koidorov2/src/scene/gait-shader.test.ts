import {
  MeshLambertMaterial,
  type WebGLProgramParametersWithUniforms,
  type WebGLRenderer,
} from 'three'
import { BODY, PET_LENGTH, STEP } from '../models/pets'
import { withGait } from './scene'

function patched() {
  const m = withGait(new MeshLambertMaterial(), BODY.corgi, PET_LENGTH.corgi)
  const shader = {
    vertexShader: 'void main() {\n#include <begin_vertex>\n}',
    fragmentShader: '',
    uniforms: {},
  } as unknown as WebGLProgramParametersWithUniforms
  m.onBeforeCompile(shader, {} as WebGLRenderer)
  return shader.vertexShader
}

describe('gait shader', () => {
  it('reads each instance gait from its own attribute', () => {
    expect(patched()).toContain('attribute vec4 gait;')
  })

  it('bends the corgi where its BODY says, in metres', () => {
    const glsl = patched()
    const L = PET_LENGTH.corgi
    const b = BODY.corgi
    for (const n of [
      b.legTop * L,
      (b.mid - 0.5) * L,
      (b.headX - 0.5) * L,
      b.headY * L,
      (b.tailX - 0.5) * L,
      b.tailY * L,
      STEP.swing,
      STEP.bob * L,
    ])
      expect(glsl).toContain(n.toFixed(4))
  })

  it('keeps the bend after the vertex is read', () => {
    const glsl = patched()
    expect(glsl.indexOf('#include <begin_vertex>')).toBeLessThan(glsl.indexOf('gait.y'))
  })
})
