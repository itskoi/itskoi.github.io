import { unlocksAll } from './dev-unlock'

describe('dev unlock-all', () => {
  it('unlocks everything on the dev server with ?unlock=all', () => {
    expect(unlocksAll('?unlock=all', true)).toBe(true)
  })

  it('does nothing in a production build, or with another value', () => {
    expect(unlocksAll('?unlock=all', false)).toBe(false)
    expect(unlocksAll('?unlock=yes', true)).toBe(false)
    expect(unlocksAll('', true)).toBe(false)
  })
})
