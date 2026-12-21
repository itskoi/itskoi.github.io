import type { Tree } from '@/pomo/session'
import { BRUSHES, brush } from './brushes'
import { crossed, effectiveCount, isUnlocked, nextUnlock, sessionCount } from './unlocks'

const tree = (stage: number): Tree => ({ plantedAt: Math.random(), stage, species: 'phuong' })
const unlockedAt = (count: number) => BRUSHES.filter((b) => isUnlocked(b, count)).map((b) => b.name)

describe('session count', () => {
  it('counts only fully grown trees', () => {
    const trees = [...Array.from({ length: 40 }, () => tree(3)), tree(0), tree(1), tree(2)]
    expect(sessionCount(trees)).toBe(40)
  })
})

describe('milestones', () => {
  it('follows the starter table', () => {
    const table = Object.fromEntries(BRUSHES.map((b) => [b.name, b.at]))
    expect(table).toEqual({
      Soil: 0,
      Grass: 0,
      'Feather grass': 0,
      Phượng: 0,
      Eraser: 0,
      Select: 0,
      Move: 0,
      Path: 1,
      Allium: 2,
      Mai: 3,
      Rocks: 5,
      Corgi: 7,
      Water: 9,
      'Blue fescue': 12,
      Đào: 15,
      Lantern: 18,
      Coneflower: 21,
      Bench: 25,
      'Fountain grass': 27,
      Tre: 30,
      Gravel: 32,
      Fern: 34,
      Thông: 36,
      Boulder: 38,
      Lavender: 40,
      'Bằng lăng': 42,
      'Stepping stones': 44,
      Hydrangea: 46,
      Dừa: 48,
      Cairn: 50,
      Đa: 52,
    })
  })

  it('unlocks only the seven starters at 0', () => {
    expect(unlockedAt(0)).toEqual([
      'Soil',
      'Grass',
      'Feather grass',
      'Phượng',
      'Eraser',
      'Select',
      'Move',
    ])
  })

  it('unlocks everything up to Coneflower at 23', () => {
    const open = unlockedAt(23)
    expect(open).toContain('Coneflower')
    expect(open).not.toContain('Bench')
    expect(open).not.toContain('Fountain grass')
    expect(open).not.toContain('Tre')
    for (const b of BRUSHES.filter((b) => b.at > 30)) expect(open).not.toContain(b.name)
  })

  it('keeps going past Tre, one brush every two sessions up to Đa at 52', () => {
    expect(nextUnlock(30)).toEqual({ left: 2, brushes: [brush('gravel')] })
    const after = BRUSHES.filter((b) => b.at > 30).map((b) => b.at)
    expect(after).toEqual([32, 34, 36, 38, 40, 42, 44, 46, 48, 50, 52])
  })
})

describe('never re-lock', () => {
  it('uses the best count seen when the live count is lower', () => {
    expect(effectiveCount(23, 0)).toBe(23)
    expect(effectiveCount(23, 30)).toBe(30)
  })
})

describe('progress', () => {
  it('names the next unlock and how far it is', () => {
    expect(nextUnlock(23)).toEqual({ left: 2, brushes: [brush('bench')] })
  })

  it('has none once everything is unlocked', () => {
    expect(nextUnlock(52)).toBeNull()
  })

  it('lists what a session crossed', () => {
    expect(crossed(24, 25)).toEqual([brush('bench')])
    expect(crossed(22, 23)).toEqual([])
    expect(crossed(0, 2).map((b) => b.name)).toEqual(['Path', 'Allium'])
  })
})
