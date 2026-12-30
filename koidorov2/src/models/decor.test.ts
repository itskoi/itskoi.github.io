import { DECOR, GRAIN } from './decor'
import { model } from './models'

const grains = (id: string) =>
  [...new Set(Array.from(model(id, 3).getAttribute('grain').array))].sort()

describe('decorations from level 3', () => {
  it('makes each of its own material', () => {
    for (const id of ['rocks', 'boulder', 'cairn']) expect(grains(id)).toEqual([GRAIN.stone])
    expect(grains('lantern')).toEqual([GRAIN.lit, GRAIN.plain])
    expect(grains('bench')).toEqual([GRAIN.woodX, GRAIN.woodY])
  })

  it('leaves the low levels as they were', () => {
    for (const id of DECOR)
      for (const d of [1, 2]) expect(model(id, d).hasAttribute('grain')).toBe(false)
  })

  it('rounds the Boulder: every corner has one normal, whichever face it is read from', () => {
    const g = model('boulder', 3)
    const [pos, nor] = [g.getAttribute('position'), g.getAttribute('normal')]
    const key = (a: typeof pos, i: number) =>
      [a.getX(i), a.getY(i), a.getZ(i)].map((v) => v.toFixed(3)).join()
    const seen = new Map<string, string>()
    for (let i = 0; i < pos.count; i++) {
      const p = key(pos, i)
      expect(seen.get(p) ?? key(nor, i)).toBe(key(nor, i))
      seen.set(p, key(nor, i))
    }
    expect(seen.size).toBeLessThan(pos.count / 3)
  })
})
