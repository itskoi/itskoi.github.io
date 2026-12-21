import { useEffect, useReducer, useState } from 'react'
import { alertSessionEnd } from './alert'
import { nextKind, reducer } from './session'
import { loadSettings, parseSettings, SETTINGS_KEY, saveSettings } from './settings'
import { KEY, load, parseState, save } from './storage'
import { loadTodos, parseTodos, saveTodos, TODOS_KEY } from './todos'

// The saved timer, settings and to-dos, kept in sync with other tabs and ticking while a session runs.
export function useTimer() {
  const [loaded] = useState(() => load(Date.now()))
  const [state, dispatch] = useReducer(reducer, loaded.state)
  const [saveProblem, setSaveProblem] = useState<string | null>(null)
  const [settings, setSettings] = useState(loadSettings)
  const [settingsProblem, setSettingsProblem] = useState<string | null>(null)
  const [todos, setTodos] = useState(loadTodos)
  const [todosProblem, setTodosProblem] = useState<string | null>(null)
  const [, redraw] = useReducer((n: number) => n + 1, 0)
  const endsAt = state.session?.endsAt
  const { step } = state
  const { endSound } = settings

  useEffect(() => setSaveProblem(save(state)), [state])
  useEffect(() => setSettingsProblem(saveSettings(settings)), [settings])
  useEffect(() => setTodosProblem(saveTodos(todos)), [todos])

  useEffect(() => {
    // Writing an identical value fires no event, so saving this state back cannot make tabs loop.
    const onStorage = (ev: StorageEvent) => {
      if (ev.newValue === null) return
      if (ev.key === SETTINGS_KEY) setSettings(parseSettings(ev.newValue))
      if (ev.key === TODOS_KEY) setTodos(parseTodos(ev.newValue))
      const next = ev.key === KEY ? parseState(ev.newValue) : null
      if (next) dispatch({ type: 'replace', state: next })
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  useEffect(() => {
    if (endsAt === undefined) return
    const worker = new Worker(new URL('./ticker.worker.ts', import.meta.url), { type: 'module' })
    worker.onmessage = () => {
      const now = Date.now()
      redraw()
      if (now < endsAt) return
      worker.onmessage = null // Ticks queued behind a blocking dialog must not alert again.
      dispatch({ type: 'finish', now })
      alertSessionEnd(nextKind(step), endSound)
    }
    return () => worker.terminate()
  }, [endsAt, step, endSound])

  const problems = [
    ...new Set(
      [loaded.problem, saveProblem, settingsProblem, todosProblem].filter((p) => p !== null),
    ),
  ]
  return { state, dispatch, settings, setSettings, todos, setTodos, problems }
}
