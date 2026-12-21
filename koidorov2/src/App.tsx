import { useEffect, useState } from 'react'
import { prepareAlerts } from '@/pomo/alert'
import { SettingsPanel } from '@/pomo/SettingsPanel'
import { KINDS, type Kind, kindAt } from '@/pomo/session'
import { TodoList } from '@/pomo/TodoList'
import { useTimer } from '@/pomo/useTimer'

const MINUTE = 60_000

function clock(ms: number) {
  const seconds = Math.ceil(Math.max(0, ms) / 1000)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${pad(Math.floor(seconds / 60))}:${pad(seconds % 60)}`
}

export function App() {
  const { state, dispatch, settings, setSettings, todos, setTodos, problems } = useTimer()
  const [pickedKind, setPickedKind] = useState<Kind | null>(null)
  const { session, step } = state
  const kind = session ? kindAt(step) : (pickedKind ?? kindAt(step))
  const time = clock(session ? session.endsAt - Date.now() : settings.minutes[kind] * MINUTE)
  const title = session ? `${time} ${kind} · Koidoro v2` : 'Koidoro v2'

  useEffect(() => {
    document.title = title
  }, [title])

  function startSession() {
    prepareAlerts()
    dispatch({
      type: 'start',
      species: state.lastSpecies,
      now: Date.now(),
      kind,
      duration: settings.minutes[kind] * MINUTE,
    })
    setPickedKind(null)
  }

  function abandonSession() {
    if (window.confirm('Give up this session? It will not count toward your next brush.')) {
      dispatch({ type: 'abandon', now: Date.now() })
    }
  }

  return (
    <main className="v2" data-scheme={settings.scheme}>
      <aside className="v2-side">
        <h1>
          Koidoro <span className="v2-tag">v2</span>
        </h1>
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
        <div className="v2-clock" role={session ? 'timer' : undefined}>
          {time}
        </div>
        {!session && (
          <button type="button" className="primary" onClick={startSession}>
            Start {kind}
          </button>
        )}
        {session?.species && (
          <button type="button" onClick={abandonSession}>
            Give up
          </button>
        )}
        {session && !session.species && (
          <button type="button" onClick={() => dispatch({ type: 'endBreak' })}>
            End break
          </button>
        )}
        <TodoList todos={todos} onChange={setTodos} />
        <SettingsPanel settings={settings} onChange={setSettings} />
      </aside>
      <section className="v2-stage" aria-label="Garden" />
    </main>
  )
}
