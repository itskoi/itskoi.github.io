import { SAVE_PROBLEM } from './storage'
import { loadTodos, parseTodos, saveTodos, TODOS_KEY } from './todos'

afterEach(() => {
  vi.restoreAllMocks()
  localStorage.clear()
})

it('starts empty and round-trips todos', () => {
  expect(loadTodos()).toEqual([])
  const todos = [
    { id: 'a', text: 'Write tests', done: false },
    { id: 'b', text: 'Ship', done: true },
  ]
  expect(saveTodos(todos)).toBeNull()
  expect(loadTodos()).toEqual(todos)
})

it.each(['{not json', 'null', '{}', '"text"'])('gives an empty list for %s', (raw) => {
  expect(parseTodos(raw)).toEqual([])
})

it('drops bad items and keeps good ones', () => {
  const good = { id: 'a', text: 'ok', done: false }
  const raw = JSON.stringify([good, null, { id: 1, text: 'x', done: false }, { id: 'b' }])
  expect(parseTodos(raw)).toEqual([good])
})

it('reports a failed save and survives unreadable storage', () => {
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new Error('denied')
  })
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
    throw new Error('denied')
  })
  expect(saveTodos([])).toBe(SAVE_PROBLEM)
  expect(loadTodos()).toEqual([])
  expect(TODOS_KEY).not.toBe('koidoro.settings')
})
