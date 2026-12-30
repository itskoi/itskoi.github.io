import { type InstancedMesh, Matrix4, Scene, Vector3 } from 'three'
import { glowAt, lanternGlow } from './glow'

describe('lantern light', () => {
  it('glows more in a dimmer garden, and still a little in the brightest', () => {
    expect(glowAt(50, 0)).toBeGreaterThan(glowAt(100, 0) * 1.2)
    expect(glowAt(150, 0)).toBeGreaterThan(0.2)
  })

  it('wavers slightly with time, and holds still when time does', () => {
    const over = Array.from({ length: 100 }, (_, i) => glowAt(100, i / 10))
    expect(Math.max(...over)).toBeGreaterThan(Math.min(...over))
    expect(Math.max(...over) / Math.min(...over)).toBeLessThan(1.25)
    expect(glowAt(100, 3)).toBe(glowAt(100, 3))
  })

  it('moves and goes with its lantern', () => {
    const scene = new Scene()
    const glow = lanternGlow(scene)
    const lit = () =>
      scene.children.map((c) => {
        const mesh = c as InstancedMesh
        return Array.from({ length: mesh.count }, (_, i) => {
          const m = new Matrix4()
          mesh.getMatrixAt(i, m)
          return new Vector3().setFromMatrixPosition(m)
        })
      })
    const eye = new Vector3(0, 10, 0)
    glow.place([
      { x: 1, z: 2 },
      { x: 5, z: 5 },
    ])
    glow.update(eye, 1)
    expect(lit().map((l) => l.length)).toEqual([2, 2])
    glow.place([{ x: 3, z: -4 }])
    glow.update(eye, 1)
    for (const [p, ...rest] of lit()) {
      expect(rest).toHaveLength(0)
      expect(Math.hypot(p.x - 3, p.z + 4)).toBeLessThan(1)
    }
    glow.place([])
    glow.update(eye, 1)
    expect(lit().flat()).toHaveLength(0)
    glow.dispose()
    expect(scene.children).toHaveLength(0)
  })
})
