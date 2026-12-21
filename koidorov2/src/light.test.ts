import { DEFAULT_LIGHT, LIGHT_KEY, loadLight, saveLight } from './light'

afterEach(() => {
  localStorage.clear()
  vi.restoreAllMocks()
})

describe('light setting', () => {
  it('comes back after a save', () => {
    saveLight(80)
    expect(loadLight()).toBe(80)
  })

  it.each([null, 'banana', '', '49', '151', '85.5'])('falls back to 100 for %s', (raw) => {
    if (raw !== null) localStorage.setItem(LIGHT_KEY, raw)
    expect(loadLight()).toBe(DEFAULT_LIGHT)
    expect(DEFAULT_LIGHT).toBe(100)
  })

  it('falls back to 100 when storage throws', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    expect(loadLight()).toBe(100)
  })
})
