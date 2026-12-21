import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { BrushBar } from './BrushBar'
import { pastel } from './palette'

const props = {
  count: 23,
  picked: 'grass',
  fresh: ['cone'],
  size: 5,
  spacing: 5,
  canUndo: true,
  canRedo: false,
  onPick: vi.fn(),
  onSize: vi.fn(),
  onSpacing: vi.fn(),
  onUndo: vi.fn(),
  onRedo: vi.fn(),
}

describe('brush bar', () => {
  it('groups brushes by kind', () => {
    render(<BrushBar {...props} />)
    for (const name of ['Ground', 'Plants', 'Trees', 'Decorations', 'Animals', 'Tools'])
      expect(screen.getByRole('group', { name })).toBeInTheDocument()
    const trees = screen.getByRole('group', { name: 'Trees' })
    expect(within(trees).getAllByRole('button')).toHaveLength(4)
  })

  it('disables locked brushes and says when they unlock', async () => {
    const onPick = vi.fn()
    render(<BrushBar {...props} onPick={onPick} />)
    const bench = screen.getByRole('button', { name: 'Bench, unlocks at 25 sessions' })
    expect(bench).toBeDisabled()
    await userEvent.click(bench)
    expect(onPick).not.toHaveBeenCalled()
  })

  it('marks the picked brush and new brushes', async () => {
    const onPick = vi.fn()
    render(<BrushBar {...props} onPick={onPick} />)
    expect(screen.getByRole('button', { name: 'Grass' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Coneflower, new' })).toBeEnabled()
    await userEvent.click(screen.getByRole('button', { name: 'Lantern' }))
    expect(onPick).toHaveBeenCalledWith('lantern')
  })

  it('offers Move in Tools from the start', async () => {
    const onPick = vi.fn()
    render(<BrushBar {...props} count={0} onPick={onPick} />)
    const tools = screen.getByRole('group', { name: 'Tools' })
    await userEvent.click(within(tools).getByRole('button', { name: 'Move' }))
    expect(onPick).toHaveBeenCalledWith('move')
  })

  it('has size, spacing, undo and redo', async () => {
    const onUndo = vi.fn()
    render(<BrushBar {...props} onUndo={onUndo} />)
    expect(screen.getByRole('slider', { name: 'Size' })).toHaveValue('5')
    expect(screen.getByRole('slider', { name: 'Spacing' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Undo' }))
    expect(onUndo).toHaveBeenCalled()
    expect(screen.getByRole('button', { name: 'Redo' })).toBeDisabled()
  })

  it('shows each swatch in the garden palette', () => {
    render(<BrushBar {...props} />)
    const swatch = screen.getByRole('button', { name: /^Soil/ }).querySelector('.brush-swatch')
    expect(swatch).toHaveStyle({ background: `#${pastel('#c4a57c').getHexString()}` })
    expect(swatch).not.toHaveStyle({ background: '#c4a57c' })
  })
})
