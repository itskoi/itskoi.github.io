import { useEffect, useRef, useState } from 'react'
import { prepareAlerts } from '@/pomo/alert'
import { STAGES } from '@/pomo/art/trees'
import { SettingsPanel } from '@/pomo/SettingsPanel'
import { KINDS, type Kind, kindAt, type Species, stageAt } from '@/pomo/session'
import { TodoList } from '@/pomo/TodoList'
import { useTimer } from '@/pomo/useTimer'
import { BrushBar } from './BrushBar'
import { BRUSHES, type Brush, brush, strokeOptions } from './brushes'
import { DetailSlider } from './DetailSlider'
import { loadDetail } from './detail'
import { unlocksAll } from './dev-unlock'
import { GardenView } from './GardenView'
import { GrowingTree } from './GrowingTree'
import { move, type Point, paint, pick, remove, turn } from './garden'
import { GARDEN_KEY, loadGarden, saveGarden } from './garden-store'
import { canRedo, canUndo, push, redo, start, undo } from './history'
import { LightSlider } from './LightSlider'
import { loadLight } from './light'
import { UnlockDialog } from './UnlockDialog'
import { crossed, effectiveCount, isUnlocked, nextUnlock, sessionCount } from './unlocks'

const MINUTE = 60_000
const treeName = (species: Species) =>
  BRUSHES.find((b) => b.kind === 'tree' && b.species === species)?.name ?? species
const PICK_RADIUS = 1.2 // metres

function clock(ms: number) {
  const seconds = Math.ceil(Math.max(0, ms) / 1000)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${pad(Math.floor(seconds / 60))}:${pad(seconds % 60)}`
}

export function App() {
  const { state, dispatch, settings, setSettings, todos, setTodos, problems } = useTimer()
  const [loaded] = useState(() => ({
    ...loadGarden(),
    firstVisit: !localStorage.getItem(GARDEN_KEY),
  }))
  const [history, setHistory] = useState(() => start(loaded.saved.garden))
  const [best, setBest] = useState(loaded.saved.best)
  const [fresh, setFresh] = useState(loaded.saved.fresh)
  const [gardenProblem, setGardenProblem] = useState<string | null>(null)
  const [pickedKind, setPickedKind] = useState<Kind | null>(null)
  const [pickedTree, setPickedTree] = useState<Species | null>(null)
  const [mode, setMode] = useState<'view' | 'edit'>('view')
  const [brushId, setBrushId] = useState('grass')
  const [size, setSize] = useState(5)
  const [spacing, setSpacing] = useState(5)
  const [selected, setSelected] = useState<number | null>(null)
  const [detail, setDetail] = useState(loadDetail)
  const [light, setLight] = useState(loadLight)
  const [full, setFull] = useState(false)
  const [unlocked, setUnlocked] = useState<Brush[]>([])
  const { session, step } = state
  const garden = history.present

  const live = sessionCount(state.trees)
  const count = effectiveCount(best, live)
  // The count v2 last showed, so sessions finished while it was closed still get their moment.
  const seen = useRef(loaded.firstVisit ? count : loaded.saved.best)
  useEffect(() => {
    if (live > best) setBest(live)
  }, [live, best])
  useEffect(() => {
    if (count <= seen.current) return
    const got = crossed(seen.current, count)
    seen.current = count
    if (got.length === 0) return
    setUnlocked(got)
    setFresh((f) => [...new Set([...f, ...got.map((b) => b.id)])])
  }, [count])
  useEffect(() => setGardenProblem(saveGarden({ garden, best, fresh })), [garden, best, fresh])

  // What the brush bar and tree picker open; the real count still drives progress and saves.
  const [usable] = useState(() =>
    unlocksAll(window.location.search) ? Number.POSITIVE_INFINITY : 0,
  )
  const open = Math.max(usable, count)
  // The timer grows only its own trees; garden-only trees have no species.
  const trees = BRUSHES.flatMap((b) =>
    b.kind === 'tree' && b.species && isUnlocked(b, open) ? [{ ...b, species: b.species }] : [],
  )
  const treeIds = trees.map((b) => b.species)
  const species: Species =
    pickedTree ?? (treeIds.includes(state.lastSpecies) ? state.lastSpecies : 'phuong')
  const kind = session ? kindAt(step) : (pickedKind ?? kindAt(step))
  const now = Date.now()
  const time = clock(session ? session.endsAt - now : settings.minutes[kind] * MINUTE)
  const title = session ? `${time} ${kind} · Koidoro v2` : 'Koidoro v2'
  const next = nextUnlock(count)

  useEffect(() => {
    document.title = title
  }, [title])

  function startSession(k: Kind = kind) {
    prepareAlerts()
    dispatch({
      type: 'start',
      species,
      now: Date.now(),
      kind: k,
      duration: settings.minutes[k] * MINUTE,
    })
    setPickedKind(null)
  }

  function abandonSession() {
    if (window.confirm('Give up this session? It will not count toward your next brush.')) {
      dispatch({ type: 'abandon', now: Date.now() })
    }
  }

  const commit = (g: typeof garden) => setHistory((h) => push(h, g))

  function select(points: Point[]) {
    const first = points[0]
    const last = points[points.length - 1]
    const item = garden.items.find((i) => i.id === selected)
    if (
      item &&
      points.length > 1 &&
      Math.hypot(item.x - first.x, item.z - first.z) <= PICK_RADIUS
    ) {
      commit(move(garden, item.id, last.x, last.z))
      return
    }
    setSelected(pick(garden, first, PICK_RADIUS))
  }

  function onStroke(points: Point[]) {
    if (mode !== 'edit' || points.length === 0) return
    if (brushId === 'select') return select(points)
    const b = brush(brushId)
    const result = paint(garden, brushId, points, strokeOptions(b, size, spacing), Math.random)
    setFull(result.full)
    if (result.garden === garden) return
    commit(result.garden)
    setFresh((f) => f.filter((id) => id !== brushId))
  }

  function pickBrush(id: string) {
    setBrushId(id)
    setSelected(null)
  }

  const selectedItem = garden.items.find((i) => i.id === selected)

  return (
    <main className="v2" data-scheme={settings.scheme}>
      <aside className="v2-side">
        <h1>
          Koidoro <span className="v2-tag">v2</span>
        </h1>
        {[
          ...problems,
          ...(gardenProblem ? [gardenProblem] : []),
          ...(loaded.problem ? [loaded.problem] : []),
        ].map((problem) => (
          <p key={problem} className="notice" role="alert">
            {problem}
          </p>
        ))}
        {session ? (
          <h2>{kind}</h2>
        ) : (
          // biome-ignore lint/a11y/useSemanticElements: a <fieldset> would need its own reset styles for no benefit here
          <div className="chips" role="group" aria-label="Session type">
            {KINDS.map((k) => (
              <button
                key={k}
                type="button"
                aria-pressed={k === kind}
                onClick={() => setPickedKind(k)}
              >
                {k}
              </button>
            ))}
          </div>
        )}
        <div className="v2-clock" role={session ? 'timer' : undefined}>
          {time}
        </div>
        {!session && kind === 'Work' && (
          <div className="picker">
            <span className="label" id="pick">
              Choose your tree, then start
            </span>
            {/* biome-ignore lint/a11y/useSemanticElements: a <fieldset> would need its own reset styles for no benefit here */}
            <div className="chips" role="group" aria-labelledby="pick">
              {trees.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  aria-pressed={b.species === species}
                  onClick={() => setPickedTree(b.species)}
                >
                  {b.name}
                </button>
              ))}
            </div>
          </div>
        )}
        {!session && (
          <button type="button" className="primary" onClick={() => startSession()}>
            Start {kind}
          </button>
        )}
        {session?.species && (
          <>
            <div className="growing">
              <div
                role="img"
                aria-label={`${treeName(session.species)} at the ${STAGES[stageAt(session, now)]} stage`}
              >
                <GrowingTree
                  species={session.species}
                  stage={stageAt(session, now)}
                  detail={detail}
                  light={light}
                />
              </div>
              <p className="hint">Growing beside the timer. It doesn't plant itself.</p>
            </div>
            <button type="button" onClick={abandonSession}>
              Give up
            </button>
          </>
        )}
        {session && !session.species && (
          <button type="button" onClick={() => dispatch({ type: 'endBreak' })}>
            End break
          </button>
        )}
        <section className="progress">
          <p className="progress-count">
            <strong>{count}</strong> completed sessions
          </p>
          {next ? (
            <p className="hint">
              {next.left} more to unlock{' '}
              <strong>{next.brushes.map((b) => b.name).join(' and ')}</strong>
            </p>
          ) : (
            <p className="hint">Every brush is unlocked.</p>
          )}
        </section>
        <TodoList todos={todos} onChange={setTodos} />
        <SettingsPanel settings={settings} onChange={setSettings} />
      </aside>

      <section className="v2-stage" aria-label="Garden">
        <div className="stage-top">
          <span className="hint">
            {mode === 'edit' && brushId !== 'move'
              ? 'Drag to paint · right-drag or two fingers to turn · scroll or pinch to zoom'
              : 'Drag to turn · scroll or pinch to zoom'}
          </span>
          <a className="gallery-link" href="gallery/">
            Gallery
          </a>
          <DetailSlider detail={detail} onChange={setDetail} />
          <LightSlider light={light} onChange={setLight} />
          {/* biome-ignore lint/a11y/useSemanticElements: a <fieldset> would need its own reset styles for no benefit here */}
          <div className="mode" role="group" aria-label="Garden mode">
            <button type="button" aria-pressed={mode === 'edit'} onClick={() => setMode('edit')}>
              Edit
            </button>
            <button
              type="button"
              aria-pressed={mode === 'view'}
              onClick={() => {
                setMode('view')
                setSelected(null)
              }}
            >
              View
            </button>
          </div>
        </div>
        <GardenView
          garden={garden}
          mode={mode}
          brush={brush(brushId)}
          brushSize={strokeOptions(brush(brushId), size, spacing).size}
          selected={selected}
          detail={detail}
          light={light}
          onStroke={onStroke}
        />
        {full && (
          <p className="notice" role="status">
            The garden is full. Erase something to make room.
          </p>
        )}
        {mode === 'edit' && selectedItem && (
          <div className="selection">
            <span>{brush(selectedItem.brush).name} selected. Drag it to move.</span>
            <button
              type="button"
              onClick={() => commit(turn(garden, selectedItem.id, Math.PI / 4))}
            >
              Turn
            </button>
            <button
              type="button"
              className="danger"
              onClick={() => {
                commit(remove(garden, selectedItem.id))
                setSelected(null)
              }}
            >
              Delete
            </button>
          </div>
        )}
        {mode === 'edit' && (
          <BrushBar
            count={open}
            picked={brushId}
            fresh={fresh}
            size={size}
            spacing={spacing}
            canUndo={canUndo(history)}
            canRedo={canRedo(history)}
            onPick={pickBrush}
            onSize={setSize}
            onSpacing={setSpacing}
            onUndo={() => setHistory(undo)}
            onRedo={() => setHistory(redo)}
          />
        )}
      </section>

      {unlocked.length > 0 && (
        <UnlockDialog
          brushes={unlocked}
          count={count}
          onBreak={() => {
            setUnlocked([])
            startSession(kindAt(step))
          }}
          onPaint={() => {
            setUnlocked([])
            setMode('edit')
            pickBrush(unlocked[0].id)
          }}
        />
      )}
    </main>
  )
}
