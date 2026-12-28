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
      'Snowy mespilus': 54,
      'West Himalayan birch': 56,
      'Paperbark maple': 58,
      'Crab apple': 60,
      'Katsura tree': 62,
      'Persian ironwood': 64,
      Rowan: 66,
      'Scots pine': 68,
      'Cabbage tree': 70,
      'Canary Island date palm': 72,
      'Screw pine': 74,
      'Hardy geranium': 76,
      'Black-eyed Susan': 78,
      Heuchera: 80,
      Salvia: 82,
      Yarrow: 84,
      Sedum: 86,
      'Red hot poker': 88,
      Verbena: 90,
      Daisy: 92,
      'Dry meadow': 94,
      'Grass bank': 96,
      'Cottage border': 98,
      Monstera: 100,
      Anthurium: 102,
      Alocasia: 104,
      Caladium: 106,
      Calathea: 108,
      'Bird of paradise': 110,
      Banana: 112,
      'Tropical bed': 114,
      Songbird: 116,
      Butterfly: 118,
      'Golden retriever': 120,
      'British shorthair': 122,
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

  it('keeps going past Tre, one brush every two sessions up to British shorthair at 122', () => {
    expect(nextUnlock(30)).toEqual({ left: 2, brushes: [brush('gravel')] })
    const after = BRUSHES.filter((b) => b.at > 30).map((b) => b.at)
    expect(after).toEqual(Array.from({ length: 46 }, (_, i) => 32 + 2 * i))
  })

  it('unlocks the garden trees after Đa', () => {
    expect(nextUnlock(52)).toEqual({ left: 2, brushes: [brush('mespilus')] })
    const open = unlockedAt(60)
    for (const name of ['Snowy mespilus', 'West Himalayan birch', 'Paperbark maple', 'Crab apple'])
      expect(open).toContain(name)
    for (const b of BRUSHES.filter((b) => b.at >= 62)) expect(open).not.toContain(b.name)
    expect(nextUnlock(60)).toEqual({ left: 2, brushes: [brush('katsura')] })
  })

  it('unlocks the border plants after the garden trees', () => {
    expect(nextUnlock(74)).toEqual({ left: 2, brushes: [brush('geranium')] })
  })

  it('unlocks the mixes after the plants, Cottage border last', () => {
    const open = unlockedAt(96)
    for (const b of BRUSHES.filter((b) => b.kind === 'plant' && b.at <= 92))
      expect(open).toContain(b.name)
    expect(open).toEqual(expect.arrayContaining(['Dry meadow', 'Grass bank']))
    expect(open).not.toContain('Cottage border')
    expect(nextUnlock(96)).toEqual({ left: 2, brushes: [brush('cottage')] })
  })

  it('unlocks the tropical plants after the border mixes', () => {
    expect(nextUnlock(98)).toEqual({ left: 2, brushes: [brush('monstera')] })
  })

  it('unlocks Tropical bed last, after every tropical plant', () => {
    const open = unlockedAt(112)
    for (const name of [
      'Monstera',
      'Anthurium',
      'Alocasia',
      'Caladium',
      'Calathea',
      'Bird of paradise',
      'Banana',
    ])
      expect(open).toContain(name)
    expect(open).not.toContain('Tropical bed')
    expect(nextUnlock(112)).toEqual({ left: 2, brushes: [brush('tropical')] })
  })

  it('unlocks Songbird after the tropical bed', () => {
    expect(nextUnlock(114)).toEqual({ left: 2, brushes: [brush('songbird')] })
  })

  it('unlocks Butterfly after Songbird', () => {
    const open = unlockedAt(116)
    expect(open).toContain('Songbird')
    expect(open).not.toContain('Butterfly')
    expect(nextUnlock(116)).toEqual({ left: 2, brushes: [brush('butterfly')] })
  })

  it('unlocks Golden retriever after the butterfly', () => {
    expect(nextUnlock(118)).toEqual({ left: 2, brushes: [brush('retriever')] })
  })

  it('unlocks British shorthair last', () => {
    const open = unlockedAt(120)
    expect(open).toContain('Golden retriever')
    expect(open).not.toContain('British shorthair')
    expect(nextUnlock(120)).toEqual({ left: 2, brushes: [brush('shorthair')] })
  })

  it('unlocks every plant of a mix before the mix', () => {
    const mixes = BRUSHES.flatMap((b) => (b.kind === 'mix' ? [b] : []))
    expect(mixes.map((m) => m.name)).toEqual([
      'Dry meadow',
      'Grass bank',
      'Cottage border',
      'Tropical bed',
    ])
    for (const m of mixes)
      for (const id of [...m.low, ...m.mid, ...m.tall]) {
        expect(brush(id).kind).toBe('plant')
        expect(brush(id).at).toBeLessThan(m.at)
      }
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
    expect(nextUnlock(122)).toBeNull()
    expect(unlockedAt(122)).toHaveLength(BRUSHES.length)
  })

  it('lists what a session crossed', () => {
    expect(crossed(24, 25)).toEqual([brush('bench')])
    expect(crossed(22, 23)).toEqual([])
    expect(crossed(0, 2).map((b) => b.name)).toEqual(['Path', 'Allium'])
  })
})
