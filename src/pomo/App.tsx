import { useEffect, useState } from 'react'
import { prepareAlerts } from './alert'
import { Sprites } from './art/Sprites'
import { SPECIES, STAGES } from './art/trees'
import { Garden } from './Garden'
import { SettingsPanel } from './SettingsPanel'
import { Sky } from './Sky'
import { KINDS, type Kind, kindAt, SPECIES_IDS, type Species, stageAt } from './session'
import { TodoList } from './TodoList'
import { useTimer } from './useTimer'

const MINUTE = 60_000

function clock(ms: number) {
  const seconds = Math.ceil(Math.max(0, ms) / 1000)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${pad(Math.floor(seconds / 60))}:${pad(seconds % 60)}`
}

function TreeScene({ species, stage }: { species: Species; stage: number }) {
  return (
    <svg
      className="tree-scene"
      viewBox="-78 -118 156 170"
      role="img"
      aria-label={`${SPECIES[species].name} tree at the ${STAGES[stage]} stage`}
    >
      <g className="island-shadow">
        <path d="M0 12L32 28L0 44L-32 28Z" style={{ fill: 'var(--cast)' }} opacity=".55" />
      </g>
      <g className="tree-float">
        <use href="#plot-1" />
        <g key={`${species}-${stage}`} className="life grow">
          <g className="breeze">
            <use href={`#tree-${species}-${stage}`} />
          </g>
        </g>
      </g>
    </svg>
  )
}

export function App() {
  const { state, dispatch, settings, setSettings, todos, setTodos, problems } = useTimer()
  const [picked, setPicked] = useState<Species | null>(null)
  const [pickedKind, setPickedKind] = useState<Kind | null>(null)
  const [viewGarden, setViewGarden] = useState(false)
  const [panelOpen, setPanelOpen] = useState(true)
  const { session, step } = state
  const endsAt = session?.endsAt

  // Every session opens on the garden (started here, resumed or from another tab), so a break can water it.
  useEffect(() => {
    if (endsAt !== undefined) setViewGarden(true)
  }, [endsAt])

  const species = picked ?? state.lastSpecies
  const kind = session ? kindAt(step) : (pickedKind ?? kindAt(step))
  const now = Date.now()
  const duration = settings.minutes[kind] * MINUTE
  const time = clock(session ? session.endsAt - now : duration)
  const title = session ? `${time} ${kind} · Koidoro` : 'Koidoro'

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
    setPicked(null)
    setPickedKind(null)
  }

  function abandonSession() {
    const sure = window.confirm(
      'Abandon this session? Its tree stays in the garden but will never mature.',
    )
    if (sure) dispatch({ type: 'abandon', now: Date.now() })
  }

  return (
    <main className="app" data-scheme={settings.scheme} data-panel={panelOpen ? 'open' : 'closed'}>
      <Sprites />
      <aside id="panel" className="sidebar" hidden={!panelOpen}>
        <h1>Koidoro</h1>
        {problems.map((problem) => (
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
        <hr />

        {!session && kind === 'Work' && (
          <div className="picker">
            <span className="label" id="pick">
              Choose your tree, then start
            </span>
            {/* biome-ignore lint/a11y/useSemanticElements: a <fieldset> would need its own reset styles for no benefit here */}
            <div className="chips" role="group" aria-labelledby="pick">
              {SPECIES_IDS.map((id) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={id === species}
                  onClick={() => setPicked(id)}
                >
                  {SPECIES[id].name} · {SPECIES[id].en}
                </button>
              ))}
            </div>
            <p className="hint">{SPECIES[species].note}</p>
          </div>
        )}

        {!session && (
          <button type="button" className="primary" onClick={() => startSession()}>
            Start {kind}
          </button>
        )}

        {session?.species && (
          <>
            <div className="tree-card">
              <TreeScene species={session.species} stage={stageAt(session, now)} />
            </div>
            <p className="hint">
              A tree only matures if the session runs to 00:00. Abandon it earlier and it stays at
              its current stage.
            </p>
            <button type="button" onClick={abandonSession}>
              Abandon
            </button>
          </>
        )}

        {session && !session.species && (
          <button type="button" onClick={() => dispatch({ type: 'endBreak' })}>
            End break
          </button>
        )}

        {session && !session.species && state.trees.length > 0 && (
          <p className="hint">
            Select a tree to water it. On a keyboard, tab into the garden, use the arrow keys to
            move between trees, and press Enter to water.
          </p>
        )}

        <button type="button" className="view-toggle" onClick={() => setViewGarden((v) => !v)}>
          {viewGarden ? 'View tree' : 'View garden'}
        </button>

        <SettingsPanel settings={settings} onChange={setSettings} />
      </aside>

      <div className="stage">
        <Sky />
        <button
          type="button"
          className="panel-toggle"
          aria-controls="panel"
          aria-expanded={panelOpen}
          onClick={() => setPanelOpen((open) => !open)}
        >
          {panelOpen ? 'Hide panel' : 'Show panel'}
        </button>
        <div className="top">
          <div className="count" role={session ? 'timer' : undefined}>
            {time}
          </div>
          {!panelOpen && (
            <div className="quick">
              {session ? (
                <button
                  type="button"
                  onClick={session.species ? abandonSession : () => dispatch({ type: 'endBreak' })}
                >
                  {session.species ? 'Abandon' : 'End break'}
                </button>
              ) : (
                KINDS.map((k) => (
                  <button
                    key={k}
                    type="button"
                    className={k === kind ? 'primary' : undefined}
                    onClick={() => startSession(k)}
                  >
                    Start {k}
                  </button>
                ))
              )}
            </div>
          )}
        </div>
        {viewGarden ? (
          <Garden trees={state.trees} canWater={!!session && !session.species} />
        ) : session?.species ? (
          <TreeScene species={session.species} stage={stageAt(session, now)} />
        ) : kind === 'Work' ? (
          <div className="stages">
            {STAGES.map((name, i) => (
              <figure key={name}>
                <TreeScene species={species} stage={i} />
                <figcaption>{name}</figcaption>
              </figure>
            ))}
          </div>
        ) : (
          <p className="stage-note">Time for a {kind.toLowerCase()}. Your garden is waiting.</p>
        )}
      </div>
      <TodoList todos={todos} onChange={setTodos} />
    </main>
  )
}
