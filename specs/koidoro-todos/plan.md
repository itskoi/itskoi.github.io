# Plan: Koidoro todos

## Approach

`todos.ts` mirrors `settings.ts`: its own `koidoro.todos` key, a forgiving parser (bad items are dropped), load and save returning `SAVE_PROBLEM` on failure. `TodoList.tsx` is a `<details open>` section placed above Settings, reusing its styles. `App` owns the list, saves it on change and applies storage events for the key, like settings.

## Alternatives considered

- **Inside the session state.** Rejected: a bad todo would make the whole garden unreadable.

## File map

| Path                       | Action | Purpose                         |
|----------------------------|--------|---------------------------------|
| `src/pomo/todos.ts`        | new    | parse, load, save               |
| `src/pomo/todos.test.ts`   | new    | parser and storage              |
| `src/pomo/TodoList.tsx`    | new    | add, tick, delete               |
| `src/pomo/App.tsx`         | edit   | own the list, cross-tab sync    |
| `src/pomo/App.test.tsx`    | edit   | user flows                      |
| `src/pomo/styles.css`      | edit   | `.todos`                        |

## Test plan

- **Unit** (Vitest): round trip, bad data, failed save.
- **Component** (Vitest): add, blank, tick, delete, reload, storage event.
