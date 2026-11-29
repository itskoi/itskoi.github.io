# Spec: Koidoro todos

> A short todo list in the Koidoro sidebar, so the tasks for this session sit next to the timer.

## User stories

- As a **Koidoro user**, I want **a todo list beside the timer** so that I know what each Work session is for.

## Acceptance criteria

- [x] A "Todo" section in the sidebar adds an item from a text field (Enter or Add); blank text adds nothing — `src/pomo/App.test.tsx`.
- [x] Each item can be ticked done (and unticked) and deleted — `src/pomo/App.test.tsx`.
- [x] Items survive a reload and follow other tabs — `src/pomo/todos.test.ts`, `src/pomo/App.test.tsx`.
- [x] Unreadable saved todos give an empty list; a failed save shows the usual save notice — `src/pomo/todos.test.ts`.

## Out of scope

- Editing an item's text, reordering, linking todos to sessions or trees.

## Changes

### 2026-11-29

- The list moves out of the sidebar to the top right of the stage: a "Todo" button styled like the garden tools (showing how many are left), which opens and closes a card holding the list. It starts closed so it never covers the garden — `src/pomo/App.test.tsx`.
- Later the same day: the toggle button is gone and the card is always shown at the top right of the stage, headed "Todo · N left" — `src/pomo/App.test.tsx`.
- Later the same day: the card is a `<details>` that starts open; clicking "Todo · N left" collapses it to that one line — `src/pomo/App.test.tsx`.
