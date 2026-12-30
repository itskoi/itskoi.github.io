import { detailTile, SURFACES } from './relief'

const N = 256
const tiles = Object.fromEntries(SURFACES.map((s) => [s, detailTile(s, N)]))
const TONE = 2
const at = (t: Uint8Array, x: number, y: number, ch: number) => t[(y * N + x) * 4 + ch]
const tones = (t: Uint8Array) => Array.from({ length: N * N }, (_, i) => t[i * 4 + TONE])
const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length
const spread = (v: number[]) => {
  const m = mean(v)
  return Math.sqrt(mean(v.map((x) => (x - m) ** 2)))
}

describe('surface tiles', () => {
  it.each(SURFACES)('keeps the overall colour under %s', (s) => {
    expect(Math.abs(mean(tones(tiles[s])) - 128) / 127).toBeLessThan(0.03)
  })

  it.each(SURFACES)('repeats %s without a seam', (s) => {
    const step = (x: number, across: boolean) =>
      mean(
        Array.from({ length: N }, (_, i) =>
          across
            ? Math.abs(at(tiles[s], x, i, TONE) - at(tiles[s], (x + 1) % N, i, TONE))
            : Math.abs(at(tiles[s], i, x, TONE) - at(tiles[s], i, (x + 1) % N, TONE)),
        ),
      )
    for (const across of [true, false]) {
      const inside = Array.from({ length: N - 1 }, (_, x) => step(x, across))
      expect(step(N - 1, across)).toBeLessThanOrEqual(Math.max(...inside))
    }
  })

  it('varies gravel more than path', () => {
    expect(spread(tones(tiles.gravel))).toBeGreaterThan(spread(tones(tiles.path)) * 1.5)
  })

  it('makes the same tile every time', () => {
    expect(detailTile('soil', 64)).toEqual(detailTile('soil', 64))
  })
})
