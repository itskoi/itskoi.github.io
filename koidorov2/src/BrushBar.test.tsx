import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { BrushBar } from './BrushBar'
import { paint } from './palette'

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
    expect(within(trees).getAllByRole('button')).toHaveLength(19)
  })

  it('puts the garden trees after Đa in the Trees group', () => {
    render(<BrushBar {...props} count={80} />)
    const names = within(screen.getByRole('group', { name: 'Trees' }))
      .getAllByRole('button')
      .map((b) => b.getAttribute('aria-label') ?? b.textContent)
    expect(names.slice(7)).toEqual([
      'Đa',
      'Snowy mespilus',
      'West Himalayan birch',
      'Paperbark maple',
      'Crab apple',
      'Katsura tree',
      'Persian ironwood',
      'Rowan',
      'Scots pine',
      'Cabbage tree',
      'Canary Island date palm',
      'Screw pine',
    ])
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

  it('puts the mixes in their own group after Plants, each swatch split by layer', () => {
    render(<BrushBar {...props} count={114} />)
    const names = screen.getAllByRole('group').map((g) => g.getAttribute('aria-label'))
    expect(names.indexOf('Mixes')).toBe(names.indexOf('Plants') + 1)
    const mixes = within(screen.getByRole('group', { name: 'Mixes' })).getAllByRole('button')
    expect(mixes.map((b) => b.getAttribute('aria-label'))).toEqual([
      'Dry meadow',
      'Grass bank',
      'Cottage border',
      'Tropical bed',
    ])
    const style = mixes[0].querySelector('.brush-swatch')?.getAttribute('style') ?? ''
    expect(style).toContain('conic-gradient')
    for (const hex of ['#6f8e9e', '#c9a45e', '#d8684c']) // fescue, feather, coneflower
      expect(style).toContain(`#${paint(hex).getHexString()}`)
  })

  it('shows each swatch in the garden palette', () => {
    render(<BrushBar {...props} />)
    const swatch = screen.getByRole('button', { name: /^Soil/ }).querySelector('.brush-swatch')
    expect(swatch).toHaveStyle({ background: `#${paint('#c4a57c').getHexString()}` })
  })
})
