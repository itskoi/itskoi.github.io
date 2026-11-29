import { SAVE_PROBLEM } from './storage'

export const TODOS_KEY = 'koidoro.todos'

export type Todo = { id: string; text: string; done: boolean }

const isTodo = (v: unknown): v is Todo =>
  typeof v === 'object' &&
  v !== null &&
  typeof (v as Todo).id === 'string' &&
  typeof (v as Todo).text === 'string' &&
  typeof (v as Todo).done === 'boolean'

// Like settings, nothing here is worth a backup: unreadable items are simply dropped.
export function parseTodos(text: string): Todo[] {
  try {
    const v: unknown = JSON.parse(text)
    return Array.isArray(v) ? v.filter(isTodo) : []
  } catch {
    return []
  }
}

export function loadTodos(): Todo[] {
  try {
    const raw = localStorage.getItem(TODOS_KEY)
    return raw === null ? [] : parseTodos(raw)
  } catch {
    return []
  }
}

// Returns a message for the page if saving failed.
export function saveTodos(todos: Todo[]): string | null {
  try {
    localStorage.setItem(TODOS_KEY, JSON.stringify(todos))
    return null
  } catch {
    return SAVE_PROBLEM
  }
}
