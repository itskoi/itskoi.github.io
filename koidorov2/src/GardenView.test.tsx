import { render, screen, within } from '@testing-library/react'
import { brush } from './brushes'
import { GardenView } from './GardenView'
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
})
