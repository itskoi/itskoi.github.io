# Tasks: Koidoro v2

> Each task starts with a failing test and ends green with a commit, `feat(koidorov2): … (spec: specs/koidorov2)`.

## 1. Base

- [ ] Move v1's timer effects into `src/pomo/useTimer.ts`; v1 `App` uses it. Test: `src/pomo/App.test.tsx` stays green. Commit: `refactor(pomo): timer effects in a hook`.
- [ ] Create the `koidorov2/` page and `src/koidorov2/` with an App showing the v1 timer; add the Vite input and generalise the trailing-slash redirect. Test: `tests/e2e/koidorov2.spec.ts` (page, redirect), `tests/e2e/pomo.spec.ts`.
- [ ] Add `three` and `@types/three`; constitution Changes note.

## 2. Rules (no 3D yet)

- [ ] Brush catalog and unlocks: count, milestones, high-water mark, next unlock. Test: `src/koidorov2/unlocks.test.ts`.
- [ ] Garden model: blank soil; ground and eraser strokes; size. Test: `src/koidorov2/garden.test.ts`.
- [ ] Plant drifts by density; trees, decorations and animals by click and spaced drag; cap. Test: `src/koidorov2/garden.test.ts`.
- [ ] Select, move, turn, remove. Test: `src/koidorov2/garden.test.ts`.
- [ ] Undo/redo per stroke. Test: `src/koidorov2/history.test.ts`.
- [ ] Save, load, backup under `koidorov2.garden`. Test: `src/koidorov2/garden-store.test.ts`.

## 3. UI

- [ ] Sidebar: count, next unlock, picker limited to unlocked trees, to-dos. Test: `src/koidorov2/App.test.tsx`.
- [ ] Edit / View toggle, View by default; brush bar with locked and New states, size, spacing, undo, redo. Test: `src/koidorov2/BrushBar.test.tsx`, `src/koidorov2/App.test.tsx`.
- [ ] Unlock dialog with "Start break" and "Paint with it". Test: `src/koidorov2/App.test.tsx`.

## 4. 3D

- [ ] Models in code for the starter set, seeded, within footprint. Test: `src/koidorov2/models/models.test.ts`.
- [ ] Scene: ground from grid, instanced items, camera controls, raycast strokes and selection; `GardenView` wiring. Test: `tests/e2e/koidorov2.spec.ts` (paint, reload, select, delete; View drag saves nothing).
- [ ] Wind and wander, off under reduced motion. Test: `src/koidorov2/scene/motion.test.ts`.
- [ ] Growing tree beside the timer through four stages. Test: `src/koidorov2/App.test.tsx` (stage label).
- [ ] Measure a seeded full garden; set the item cap. Test: cap value in `src/koidorov2/garden.test.ts`.

## Done

- [ ] All acceptance criteria from `spec.md` verified.
- [ ] `bun run check`, `bun run test`, `bun run lint`, `bun run build`, `bun run test:e2e` all green.
