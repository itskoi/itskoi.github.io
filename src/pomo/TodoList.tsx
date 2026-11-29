import { useState } from 'react'
import type { Todo } from './todos'

type Props = { todos: Todo[]; onChange: (todos: Todo[]) => void }

export function TodoList({ todos, onChange }: Props) {
  const [draft, setDraft] = useState('')
  const left = todos.filter((t) => !t.done).length
  return (
    <details className="todos" open>
      <summary>Todo{left > 0 && ` · ${left} left`}</summary>
      <div className="todo-body">
        <form
          className="todo-add"
          onSubmit={(ev) => {
            ev.preventDefault()
            const text = draft.trim()
            if (!text) return
            onChange([...todos, { id: crypto.randomUUID(), text, done: false }])
            setDraft('')
          }}
        >
          <input
            aria-label="New todo"
            placeholder="What will you focus on?"
            value={draft}
            onChange={(ev) => setDraft(ev.target.value)}
          />
          <button type="submit">Add</button>
        </form>
        {todos.length > 0 && (
          <ul>
            {todos.map((todo) => (
              <li key={todo.id} data-done={todo.done}>
                <label>
                  <input
                    type="checkbox"
                    checked={todo.done}
                    onChange={() =>
                      onChange(todos.map((t) => (t === todo ? { ...t, done: !t.done } : t)))
                    }
                  />
                  <span>{todo.text}</span>
                </label>
                <button
                  type="button"
                  aria-label={`Delete ${todo.text}`}
                  onClick={() => onChange(todos.filter((t) => t !== todo))}
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </details>
  )
}
