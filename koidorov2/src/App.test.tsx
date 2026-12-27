import { act, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { State, Tree } from '@/pomo/session'
import { KEY } from '@/pomo/storage'
import { App } from './App'
import { DEFAULT_DETAIL, DETAIL_KEY } from './detail'
import type { Point } from './garden'
import { BARE, blankGarden, MAX_ITEMS } from './garden'
import { GARDEN_KEY, loadGarden, saveGarden } from './garden-store'
import { LIGHT_KEY } from './light'

const T0 = 1_000_000_000
const MIN = 60_000

// The 3D scene needs WebGL, so tests stand in for it with a button that paints a fixed stroke.
let strokePoints: Point[] = []
vi.mock('./GardenView', () => ({
  GardenView: (props: {
    mode: string
    detail: number
    light: number
    onStroke: (points: Point[]) => void
  }) => (
    <div
      data-testid="garden"
      data-mode={props.mode}
      data-detail={props.detail}
      data-light={props.light}
    >
      <button type="button" onClick={() => props.onStroke(strokePoints)}>
        fake stroke
      </button>
    </div>
  ),
}))
vi.mock('./GrowingTree', () => ({
  GrowingTree: (props: { species: string; stage: number; detail: number; light: number }) => (
    <div data-testid="growing" data-detail={props.detail} data-light={props.light}>
      {`${props.species} ${props.stage}`}
    </div>
  ),
}))

class FakeWorker {
  static live: FakeWorker[] = []
  onmessage: ((ev: MessageEvent) => void) | null = null
  constructor() {
    FakeWorker.live.push(this)
  }
  terminate() {
    FakeWorker.live = FakeWorker.live.filter((w) => w !== this)
  }
}

function tickAt(time: number) {
  vi.setSystemTime(time)
  act(() => {
    for (const w of FakeWorker.live) w.onmessage?.(new MessageEvent('message'))
  })
}

const grown = (n: number): Tree[] =>
  Array.from({ length: n }, (_, i) => ({ plantedAt: i + 1, stage: 3, species: 'phuong' }))
function withSessions(n: number, lastSpecies: State['lastSpecies'] = 'phuong') {
  const state: State = { step: 0, session: null, trees: grown(n), lastSpecies }
  localStorage.setItem(KEY, JSON.stringify(state))
}
const setup = () => ({ user: userEvent.setup(), ...render(<App />) })
const picker = () => screen.getByRole('group', { name: /Choose your tree/ })
const saved = () => loadGarden().saved
type User = ReturnType<typeof userEvent.setup>
// Brushes sit under tabs: open the tab, then pick from its panel.
const openTab = (user: User, tab: string) =>
  user.click(screen.getByRole('tab', { name: new RegExp(`^${tab}`) }))
async function pickBrush(user: User, tab: string, name: string) {
  await openTab(user, tab)
  await user.click(within(screen.getByRole('tabpanel')).getByRole('button', { name }))
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(T0)
  FakeWorker.live = []
  vi.stubGlobal('Worker', FakeWorker)
  vi.stubGlobal('confirm', () => true)
  strokePoints = [
    { x: -3, z: 0 },
    { x: 3, z: 0 },
  ]
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  localStorage.clear()
})

describe('picking a tree', () => {
  it('offers only unlocked trees', () => {
    withSessions(5)
    setup()
    const names = within(picker())
      .getAllByRole('button')
      .map((b) => b.textContent)
    expect(names).toEqual(['Phượng', 'Mai'])
  })

  it('offers only the eight timer trees, never a garden tree', () => {
    withSessions(80)
    setup()
    const names = within(picker())
      .getAllByRole('button')
      .map((b) => b.textContent)
    expect(names).toEqual(['Phượng', 'Mai', 'Đào', 'Tre', 'Thông', 'Bằng lăng', 'Dừa', 'Đa'])
  })

  it('preselects Phượng when the last tree is locked', () => {
    withSessions(5, 'dao')
    setup()
    expect(within(picker()).getByRole('button', { pressed: true })).toHaveTextContent('Phượng')
  })

  it('starts Work with the picked tree', async () => {
    withSessions(5)
    const { user } = setup()
    await user.click(within(picker()).getByRole('button', { name: 'Mai' }))
    await user.click(screen.getByRole('button', { name: 'Start Work' }))
    expect((JSON.parse(localStorage.getItem(KEY) as string) as State).session?.species).toBe('mai')
  })

  it('offers Thông at 36 sessions, but not the trees after it, and grows it', async () => {
    withSessions(36)
    const { user } = setup()
    const names = within(picker())
      .getAllByRole('button')
      .map((b) => b.textContent)
    expect(names).toContain('Thông')
    for (const later of ['Bằng lăng', 'Dừa', 'Đa']) expect(names).not.toContain(later)
    await user.click(within(picker()).getByRole('button', { name: 'Thông' }))
    await user.click(screen.getByRole('button', { name: 'Start Work' }))
    expect(screen.getByTestId('growing')).toHaveTextContent('thong 0')
  })
})

describe('growing tree', () => {
  it('grows beside the timer during Work', async () => {
    const { user } = setup()
    await user.click(screen.getByRole('button', { name: 'Start Work' }))
    tickAt(T0 + 17 * MIN)
    expect(screen.getByTestId('growing')).toHaveTextContent('phuong 2')
    expect(screen.getByRole('img', { name: 'Phượng at the Sapling stage' })).toBeInTheDocument()
  })
})

describe('progress', () => {
  it('shows the count and the next unlock', () => {
    withSessions(23)
    setup()
    expect(screen.getByText('23')).toBeInTheDocument()
    expect(screen.getByText(/2 more to unlock/)).toHaveTextContent('2 more to unlock Bench')
  })

  it('says when everything is unlocked', () => {
    withSessions(114)
    setup()
    expect(screen.getByText(/Every brush is unlocked/)).toBeInTheDocument()
  })

  it('keeps unlocks when the timer save is lost', async () => {
    saveGarden({ garden: blankGarden(), best: 23, fresh: [] })
    const { user } = setup()
    expect(screen.getByText('23')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Edit' }))
    await openTab(user, 'Plants')
    expect(screen.getByRole('button', { name: 'Coneflower' })).toBeEnabled()
  })

  it('remembers a new best count', () => {
    withSessions(9)
    setup()
    expect(saved().best).toBe(9)
  })
})

describe('edit and view', () => {
  it('opens in View with no brush bar', () => {
    setup()
    expect(screen.getByRole('button', { name: 'View' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.queryByRole('tablist', { name: 'Brushes' })).not.toBeInTheDocument()
    expect(screen.getByTestId('garden')).toHaveAttribute('data-mode', 'view')
  })

  it('paints in Edit and changes nothing in View', async () => {
    const { user } = setup()
    await user.click(screen.getByRole('button', { name: 'fake stroke' }))
    expect(localStorage.getItem(GARDEN_KEY) ?? '').not.toMatch(/"items":\[\[/)
    expect(saved().garden.ground.some((c) => c !== BARE)).toBe(false)

    await user.click(screen.getByRole('button', { name: 'Edit' }))
    expect(screen.getByRole('tablist', { name: 'Brushes' })).toBeInTheDocument()
    await pickBrush(user, 'Ground', 'Soil')
    await user.click(screen.getByRole('button', { name: 'fake stroke' }))
    expect(saved().garden.ground.some((c) => c === 0)).toBe(true)

    await user.click(screen.getByRole('button', { name: 'View' }))
    expect(screen.queryByRole('tablist', { name: 'Brushes' })).not.toBeInTheDocument()
  })

  it('says a drag turns the camera while Move is picked', async () => {
    const { user } = setup()
    await user.click(screen.getByRole('button', { name: 'Edit' }))
    expect(screen.getByText(/^Drag to paint/)).toBeInTheDocument()
    await pickBrush(user, 'Tools', 'Move')
    expect(screen.getByText(/^Drag to turn/)).toBeInTheDocument()
    await pickBrush(user, 'Ground', 'Grass')
    expect(screen.getByText(/^Drag to paint/)).toBeInTheDocument()
  })

  it('paints during Work while the timer runs', async () => {
    const { user } = setup()
    await user.click(screen.getByRole('button', { name: 'Start Work' }))
    await user.click(screen.getByRole('button', { name: 'Edit' }))
    await pickBrush(user, 'Plants', 'Feather grass')
    await user.click(screen.getByRole('button', { name: 'fake stroke' }))
    expect(saved().garden.items.length).toBeGreaterThan(0)
    expect(screen.getByRole('timer')).toBeInTheDocument()
  })

  it('undoes and redoes a stroke', async () => {
    const { user } = setup()
    await user.click(screen.getByRole('button', { name: 'Edit' }))
    await pickBrush(user, 'Plants', 'Feather grass')
    await user.click(screen.getByRole('button', { name: 'fake stroke' }))
    const n = saved().garden.items.length
    await user.click(screen.getByRole('button', { name: 'Undo' }))
    expect(saved().garden.items).toHaveLength(0)
    await user.click(screen.getByRole('button', { name: 'Redo' }))
    expect(saved().garden.items).toHaveLength(n)
  })

  it('says when the garden is full', async () => {
    const garden = blankGarden()
    const items = Array.from({ length: MAX_ITEMS }, (_, id) => ({
      id,
      brush: 'feather',
      x: 0,
      z: 0,
      turn: 0,
      scale: 1,
      seed: id,
    }))
    saveGarden({ garden: { ...garden, items }, best: 0, fresh: [] })
    const { user } = setup()
    await user.click(screen.getByRole('button', { name: 'Edit' }))
    await pickBrush(user, 'Plants', 'Feather grass')
    await user.click(screen.getByRole('button', { name: 'fake stroke' }))
    expect(screen.getByRole('status')).toHaveTextContent(/garden is full/)
  })
})

describe('detail', () => {
  const slider = () => screen.getByRole('slider', { name: 'Detail' })
  const setDetail = (n: number) => fireEvent.change(slider(), { target: { value: String(n) } })

  it('shows the slider in View and in Edit, at the default level', async () => {
    const { user } = setup()
    expect(slider()).toHaveValue(String(DEFAULT_DETAIL))
    expect(screen.getByTestId('garden')).toHaveAttribute('data-detail', String(DEFAULT_DETAIL))
    await user.click(screen.getByRole('button', { name: 'Edit' }))
    expect(slider()).toBeInTheDocument()
  })

  it('redraws at the new level and leaves the garden and Undo alone', async () => {
    const { user } = setup()
    await user.click(screen.getByRole('button', { name: 'Edit' }))
    const before = localStorage.getItem(GARDEN_KEY)
    setDetail(5)
    expect(screen.getByTestId('garden')).toHaveAttribute('data-detail', '5')
    expect(localStorage.getItem(GARDEN_KEY)).toBe(before)
    expect(screen.getByRole('button', { name: 'Undo' })).toBeDisabled()
  })

  it('comes back after a reload', () => {
    const { unmount } = setup()
    setDetail(4)
    expect(localStorage.getItem(DETAIL_KEY)).toBe('4')
    unmount()
    setup()
    expect(slider()).toHaveValue('4')
  })

  it('changes during Work while the timer runs, and the growing tree follows', async () => {
    const { user } = setup()
    await user.click(screen.getByRole('button', { name: 'Start Work' }))
    setDetail(2)
    expect(screen.getByRole('timer')).toBeInTheDocument()
    expect(screen.getByTestId('growing')).toHaveAttribute('data-detail', '2')
  })
})

describe('dev unlock-all', () => {
  afterEach(() => window.history.replaceState(null, '', '/'))

  it('opens every brush for the visit without saving a count, dialog or New mark', async () => {
    window.history.replaceState(null, '', '/?unlock=all')
    const { user } = setup()
    await user.click(screen.getByRole('button', { name: 'Edit' }))
    await openTab(user, 'Trees')
    const trees = screen.getByRole('tabpanel')
    expect(within(trees).getByRole('button', { name: 'Đa' })).toBeEnabled()
    expect(within(picker()).getByRole('button', { name: 'Đa' })).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.queryByText('New')).not.toBeInTheDocument()
    expect(screen.getByText('0')).toBeInTheDocument()
    expect(saved().best).toBe(0)
    expect(saved().fresh).toEqual([])
  })

  it('opens only the starters without the parameter', async () => {
    const { user } = setup()
    await user.click(screen.getByRole('button', { name: 'Edit' }))
    await openTab(user, 'Trees')
    expect(screen.getByRole('button', { name: 'Đa, unlocks at 52 sessions' })).toBeDisabled()
  })
})

describe('light', () => {
  const slider = () => screen.getByRole('slider', { name: 'Light' })
  const setLight = (n: number) => fireEvent.change(slider(), { target: { value: String(n) } })

  it('shows the slider at 100% in View and in Edit', async () => {
    const { user } = setup()
    expect(slider()).toHaveValue('100')
    expect(screen.getByTestId('garden')).toHaveAttribute('data-light', '100')
    await user.click(screen.getByRole('button', { name: 'Edit' }))
    expect(slider()).toBeInTheDocument()
  })

  it('relights the garden and leaves the garden and Undo alone', async () => {
    const { user } = setup()
    await user.click(screen.getByRole('button', { name: 'Edit' }))
    const before = localStorage.getItem(GARDEN_KEY)
    setLight(70)
    expect(screen.getByTestId('garden')).toHaveAttribute('data-light', '70')
    expect(localStorage.getItem(GARDEN_KEY)).toBe(before)
    expect(screen.getByRole('button', { name: 'Undo' })).toBeDisabled()
  })

  it('starts at the saved value and saves a change', () => {
    localStorage.setItem(LIGHT_KEY, '120')
    setup()
    expect(slider()).toHaveValue('120')
    setLight(80)
    expect(localStorage.getItem(LIGHT_KEY)).toBe('80')
  })

  it('changes during Work while the timer runs, and the growing tree follows', async () => {
    const { user } = setup()
    await user.click(screen.getByRole('button', { name: 'Start Work' }))
    expect(screen.getByTestId('growing')).toHaveAttribute('data-light', '100')
    setLight(60)
    expect(screen.getByRole('timer')).toBeInTheDocument()
    expect(screen.getByTestId('growing')).toHaveAttribute('data-light', '60')
  })
})

describe('select', () => {
  it('picks a tree, turns it and deletes it', async () => {
    const { user } = setup()
    await user.click(screen.getByRole('button', { name: 'Edit' }))
    await pickBrush(user, 'Trees', 'Phượng')
    strokePoints = [{ x: 1, z: 1 }]
    await user.click(screen.getByRole('button', { name: 'fake stroke' }))
    expect(saved().garden.items).toHaveLength(1)

    await pickBrush(user, 'Tools', 'Select')
    strokePoints = [{ x: 1.2, z: 1.1 }]
    await user.click(screen.getByRole('button', { name: 'fake stroke' }))
    await user.click(screen.getByRole('button', { name: 'Turn' }))
    expect(saved().garden.items[0].turn).not.toBe(0)

    strokePoints = [
      { x: 1, z: 1 },
      { x: 4, z: -2 },
    ]
    await user.click(screen.getByRole('button', { name: 'fake stroke' }))
    expect(saved().garden.items[0]).toMatchObject({ x: 4, z: -2 })

    await user.click(screen.getByRole('button', { name: 'Delete' }))
    expect(saved().garden.items).toHaveLength(0)
  })
})

describe('unlock moment', () => {
  it('names what unlocked and paints with it', async () => {
    withSessions(24)
    const { user } = setup()
    await user.click(screen.getByRole('button', { name: 'Start Work' }))
    tickAt(T0 + 25 * MIN)
    const dialog = screen.getByRole('dialog')
    expect(dialog).toHaveTextContent('Bench')
    expect(within(dialog).getByRole('button', { name: 'Start break' })).toBeInTheDocument()
    await user.click(within(dialog).getByRole('button', { name: 'Paint with it' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Bench, new' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(saved().garden.items).toHaveLength(0)

    await user.click(screen.getByRole('button', { name: 'fake stroke' }))
    expect(screen.getByRole('button', { name: 'Bench' })).toBeInTheDocument()
    expect(saved().fresh).toEqual([])
  })

  it('starts the break from the dialog', async () => {
    withSessions(24)
    const { user } = setup()
    await user.click(screen.getByRole('button', { name: 'Start Work' }))
    tickAt(T0 + 25 * MIN)
    await user.click(screen.getByRole('button', { name: 'Start break' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Break' })).toBeInTheDocument()
  })

  it('shows what a session finished while away unlocked', () => {
    saveGarden({ garden: blankGarden(), best: 24, fresh: [] })
    withSessions(25)
    setup()
    expect(screen.getByRole('dialog')).toHaveTextContent('Bench')
  })

  it('shows no dialog on a first visit, however much is unlocked', () => {
    withSessions(40)
    setup()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('shows nothing when no milestone is crossed', async () => {
    withSessions(22)
    const { user } = setup()
    await user.click(screen.getByRole('button', { name: 'Start Work' }))
    tickAt(T0 + 25 * MIN)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})
