import { DEFAULT_DETAIL, DETAIL_KEY, loadDetail, saveDetail } from './detail'

afterEach(() => localStorage.clear())

describe('detail level', () => {
  it('comes back after a save', () => {
    saveDetail(4)
    expect(loadDetail()).toBe(4)
  })

  it.each([null, 'banana', '0', '6', '2.5', ''])('falls back to the default for %s', (raw) => {
    if (raw !== null) localStorage.setItem(DETAIL_KEY, raw)
    expect(loadDetail()).toBe(DEFAULT_DETAIL)
  })

  it('defaults to level 3, the measured level', () => {
    expect(DEFAULT_DETAIL).toBe(3)
  })
})
