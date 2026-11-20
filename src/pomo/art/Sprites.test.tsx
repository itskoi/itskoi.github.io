import { render } from '@testing-library/react'
import { SPECIES_IDS } from '../session'
import { PLOT_KINDS } from './decor'
import { PET_IDS, partsOf, WALK_PARTS } from './pets'
import { Sprites } from './Sprites'

it('defines every sprite the garden and Work view refer to, only once', () => {
  const gradient = { addColorStop: () => {} }
  const ctx = new Proxy(
    {},
    {
      get: (_, key) => (key === 'createRadialGradient' ? () => gradient : () => {}),
      set: () => true,
    },
  )
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(ctx as never)
  const toDataURL = vi
    .spyOn(HTMLCanvasElement.prototype, 'toDataURL')
    .mockReturnValue('data:image/png;base64,AA')

  const { container, rerender } = render(<Sprites />)
  const ids = [
    ...SPECIES_IDS.flatMap((id) => [0, 1, 2, 3].map((st) => `tree-${id}-${st}`)),
    ...Array.from({ length: PLOT_KINDS }, (_, v) => `plot-${v}`),
    ...['pond-ground', 'egret', 'rocks', 'meadow', 'flowers', 'reeds', 'boulder', 'can'],
    ...['lamp-glow', 'firefly-glow', 'tower-beam', 'tower-wash'],
    ...PET_IDS.flatMap((id) => [
      `pet-${id}-base`,
      ...partsOf(id).map((k) => `pet-${id}-${k}`),
      ...WALK_PARTS.map((k) => `pet-${id}-walk-${k}`),
    ]),
  ]
  for (const id of ids) expect(container.querySelector(`[id="${id}"]`)).not.toBeNull()
  // A plot is hundreds of shapes, so it is drawn once as a picture rather than redrawn with the island.
  for (let v = 0; v < PLOT_KINDS; v++) {
    const plot = container.querySelector(`[id="plot-${v}"]`)
    expect(plot?.querySelector('image')?.getAttribute('href')).toMatch(/^data:image\/svg\+xml,/)
    expect(plot?.querySelector('path')).toBeNull()
  }

  const painted = toDataURL.mock.calls.length
  rerender(<Sprites />)
  expect(toDataURL.mock.calls.length).toBe(painted)
  vi.restoreAllMocks()
})
