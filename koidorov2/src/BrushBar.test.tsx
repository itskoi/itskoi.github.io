import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { BrushBar } from './BrushBar'
import { paint } from './palette'

const avatarUrls: Record<string, string> = {}
vi.mock('./avatars', async (load) => ({
  ...(await load<typeof import('./avatars')>()),
  useAvatar: (id: string) => avatarUrls[id] ?? null,
}))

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

const panel = () => screen.getByRole('tabpanel')
const brushNames = () =>
  within(panel())
    .getAllByRole('button')
    .map((b) => b.getAttribute('aria-label'))
const openTab = (name: string | RegExp) => userEvent.click(screen.getByRole('tab', { name }))

describe('brush panel tabs', () => {
  afterEach(() => {
    for (const id of Object.keys(avatarUrls)) delete avatarUrls[id]
  })

  it('Screen reader: reads seven tabs in order, the open one selected, then its panel', () => {
    render(<BrushBar {...props} fresh={[]} />)
    const tabs = within(screen.getByRole('tablist', { name: 'Brushes' })).getAllByRole('tab')
    expect(tabs.map((t) => t.textContent)).toEqual([
      'Ground',
      'Plants',
      'Mixes',
      'Trees',
      'Decorations',
      'Animals',
      'Tools',
    ])
    expect(screen.getByRole('tab', { selected: true })).toHaveTextContent('Ground')
    expect(panel()).toHaveAccessibleName('Ground')
  })

  it('Switching tabs: shows only the open tab, in brush-list order', async () => {
    render(<BrushBar {...props} />)
    await openTab('Trees')
    const trees = brushNames()
    expect(trees).toHaveLength(19)
    expect(trees.slice(0, 3)).toEqual(['Phượng', 'Mai', 'Đào'])
    expect(within(panel()).queryByRole('button', { name: /^Soil/ })).not.toBeInTheDocument()
  })

  it('Keyboard: arrow keys, Home and End move focus and the open tab', async () => {
    render(<BrushBar {...props} fresh={[]} />)
    screen.getByRole('tab', { name: 'Plants' }).focus()
    await userEvent.keyboard('{ArrowRight}')
    expect(screen.getByRole('tab', { name: 'Mixes' })).toHaveFocus()
    expect(screen.getByRole('tab', { selected: true })).toHaveTextContent('Mixes')
    await userEvent.keyboard('{End}')
    expect(screen.getByRole('tab', { name: 'Tools' })).toHaveFocus()
    await userEvent.keyboard('{ArrowRight}')
    expect(screen.getByRole('tab', { name: 'Ground' })).toHaveFocus()
    await userEvent.keyboard('{ArrowLeft}{Home}')
    expect(screen.getByRole('tab', { selected: true })).toHaveTextContent('Ground')
  })

  it('Picked tree: opens on the Trees tab with Mai picked, and picking keeps the tab', async () => {
    const onPick = vi.fn()
    render(<BrushBar {...props} picked="mai" onPick={onPick} />)
    expect(screen.getByRole('tab', { selected: true })).toHaveTextContent('Trees')
    expect(screen.getByRole('button', { name: 'Mai' })).toHaveAttribute('aria-pressed', 'true')
    await userEvent.click(screen.getByRole('button', { name: 'Phượng' }))
    expect(onPick).toHaveBeenCalledWith('phuong')
    expect(screen.getByRole('tab', { selected: true })).toHaveTextContent('Trees')
  })

  it('New on a closed tab: the Plants tab carries a New mark', async () => {
    render(<BrushBar {...props} />)
    expect(screen.getByRole('tab', { name: 'Plants, new' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'Trees' })).toBeInTheDocument()
    await openTab('Plants, new')
    expect(screen.getByRole('button', { name: 'Coneflower, new' })).toBeEnabled()
  })

  it('Locked bench: labelled with its count and cannot be picked', async () => {
    const onPick = vi.fn()
    render(<BrushBar {...props} onPick={onPick} />)
    await openTab('Decorations')
    const bench = screen.getByRole('button', { name: 'Bench, unlocks at 25 sessions' })
    expect(bench).toBeDisabled()
    expect(bench).toHaveTextContent('at 25')
    await userEvent.click(bench)
    expect(onPick).not.toHaveBeenCalled()
  })

  it('puts the garden trees after Đa in the Trees tab', async () => {
    render(<BrushBar {...props} count={80} />)
    await openTab('Trees')
    expect(brushNames().slice(7)).toEqual([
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

  it('offers Move in the Tools tab from the start', async () => {
    const onPick = vi.fn()
    render(<BrushBar {...props} count={0} onPick={onPick} />)
    await openTab('Tools')
    await userEvent.click(within(panel()).getByRole('button', { name: 'Move' }))
    expect(onPick).toHaveBeenCalledWith('move')
  })

  it('Mixes group: a Mixes tab after Plants holds the four mixes in order', async () => {
    render(<BrushBar {...props} count={114} fresh={[]} />)
    const tabs = screen.getAllByRole('tab').map((t) => t.textContent)
    expect(tabs.indexOf('Mixes')).toBe(tabs.indexOf('Plants') + 1)
    await openTab('Mixes')
    expect(brushNames()).toEqual(['Dry meadow', 'Grass bank', 'Cottage border', 'Tropical bed'])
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
})

describe('brush pictures', () => {
  afterEach(() => {
    for (const id of Object.keys(avatarUrls)) delete avatarUrls[id]
  })

  it('shows a model brush as its avatar once drawn', async () => {
    avatarUrls.phuong = 'data:image/png;base64,phuong'
    render(<BrushBar {...props} picked="phuong" />)
    const img = screen.getByRole('button', { name: 'Phượng' }).querySelector('img')
    expect(img).toHaveAttribute('src', avatarUrls.phuong)
    expect(screen.getByRole('button', { name: 'Mai' }).querySelector('img')).toBeNull()
  })

  it('Tools tab: three different line icons and no colour dot', async () => {
    render(<BrushBar {...props} />)
    await openTab('Tools')
    const icons = within(panel())
      .getAllByRole('button')
      .map((b) => {
        expect(b.querySelector('.brush-swatch')).toBeNull()
        return b.querySelector('svg')?.innerHTML
      })
    expect(new Set(icons).size).toBe(3)
  })

  it('No 3D: plants show their colour dot and can still be picked', async () => {
    const onPick = vi.fn()
    render(<BrushBar {...props} onPick={onPick} />)
    await openTab('Plants, new')
    const feather = screen.getByRole('button', { name: 'Feather grass' })
    expect(feather.querySelector('.brush-swatch')).toHaveStyle({
      background: `#${paint('#c9a45e').getHexString()}`,
    })
    await userEvent.click(feather)
    expect(onPick).toHaveBeenCalledWith('feather')
  })

  it('falls back to a mix dot split by layer', async () => {
    render(<BrushBar {...props} count={114} fresh={[]} />)
    await openTab('Mixes')
    const style =
      screen
        .getByRole('button', { name: 'Dry meadow' })
        .querySelector('.brush-swatch')
        ?.getAttribute('style') ?? ''
    expect(style).toContain('conic-gradient')
    for (const hex of ['#6f8e9e', '#c9a45e', '#d8684c']) // fescue, feather, coneflower
      expect(style).toContain(`#${paint(hex).getHexString()}`)
  })

  it('Soil swatch: ground tiles keep the garden palette', () => {
    render(<BrushBar {...props} />)
    const swatch = screen.getByRole('button', { name: /^Soil/ }).querySelector('.brush-swatch')
    expect(swatch).toHaveStyle({ background: `#${paint('#c4a57c').getHexString()}` })
  })
})
