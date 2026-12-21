import { render, screen, within } from '@testing-library/react'
import { brush } from './brushes'
import { GardenView, spreadLabels } from './GardenView'
import { blankGarden } from './garden'

vi.mock('./scene/scene', () => ({
  createGardenScene: () => ({
    update: vi.fn(),
    destroy: vi.fn(),
    toScreen: () => ({ x: 10, y: 20 }),
  }),
}))

const props = {
  garden: blankGarden(),
  mode: 'view' as const,
  brush: brush('soil'),
  brushSize: 1,
  selected: null,
  detail: 1,
  light: 100,
  onStroke: () => {},
}

describe('garden view labels', () => {
  it('lists every label by name for screen readers', () => {
    const labels = [
      { id: 'mai', name: 'Mai', x: 0, y: 4.5, z: 0 },
      { id: 'soil', name: 'Soil', x: 2, y: 0.2, z: 3 },
    ]
    render(<GardenView {...props} labels={labels} />)
    const list = screen.getByRole('list', { name: 'Brushes' })
    expect(
      within(list)
        .getAllByRole('listitem')
        .map((li) => li.textContent),
    ).toEqual(['Mai', 'Soil'])
  })

  it('shows no list without labels', () => {
    render(<GardenView {...props} />)
    expect(screen.queryByRole('list')).not.toBeInTheDocument()
  })

  it('lifts a label that would cover a nearer one, and leaves apart ones alone', () => {
    // Boxes anchor at their bottom centre; lower on screen is nearer the camera.
    const near = { x: 100, y: 200, w: 80, h: 20 }
    const behind = { x: 120, y: 190, w: 80, h: 20 }
    const apart = { x: 400, y: 195, w: 80, h: 20 }
    const ys = spreadLabels([behind, near, apart])
    expect(ys[1]).toBe(200)
    expect(ys[0]).toBeLessThanOrEqual(200 - 20)
    expect(ys[2]).toBe(195)
  })
})
