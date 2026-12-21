# Tasks

Each task starts with a failing test and ends green with a commit: `feat(koidorov2): … (spec: koidorov2/openspec/changes/add-koidorov2)`.

## 1. Base

- [x] 1.1 Move v1's timer effects into `../src/pomo/useTimer.ts` and use it from v1's `App`; verify `../src/pomo/App.test.tsx` and `../tests/e2e/pomo.spec.ts` stay green unchanged
- [x] 1.2 Add `koidorov2/index.html` and `koidorov2/src/` (main, App showing the shared timer); add the Vite input, generalise the trailing-slash redirect, include `koidorov2/` in tsconfig and Vitest; verify `../tests/e2e/koidorov2.spec.ts` (page loads, `/koidorov2` redirects) and `bun run build`
- [x] 1.3 Add `three` and `@types/three`, and a Changes note in `../specs/constitution.md`; verify `bun install` and `bun run check`

## 2. Unlocks

- [x] 2.1 Brush catalog and unlock rules (count from mature trees, starter table, `max(best, live)`, next milestone, milestones crossed); verify `koidorov2/src/unlocks.test.ts` covers every brush-unlocks scenario except the dialog

## 3. Garden rules

- [ ] 3.1 Garden model: blank soil, ground brushes, size; verify `koidorov2/src/garden.test.ts` (Blank start, Ground brushes, Size and spacing)
- [ ] 3.2 Plant drifts by spacing with per-item variation; verify `garden.test.ts` (Plant brushes)
- [ ] 3.3 Trees and decorations by click and spaced drag, animals by click, locked brushes refused; verify `garden.test.ts` (Tree, decoration and animal brushes, Only unlocked brushes paint)
- [ ] 3.4 Eraser; Select with move, turn, remove; verify `garden.test.ts` (Eraser, Select)
- [ ] 3.5 Item cap; verify `garden.test.ts` (Item cap) with a placeholder cap
- [ ] 3.6 Undo and redo per step; verify `koidorov2/src/history.test.ts`
- [ ] 3.7 Save, load and backup under `koidorov2.garden`, including `best` and New marks; verify `koidorov2/src/garden-store.test.ts` (Saved on the device, Unlocks never re-lock)

## 4. Screen

- [ ] 4.1 Sidebar: picker limited to unlocked trees, count and next unlock; verify `koidorov2/src/App.test.tsx` (Picking a tree, Progress shown)
- [ ] 4.2 Edit/View toggle opening in View, and a brush bar with groups, locked and New states, size, spacing, undo, redo (scene mocked); verify `koidorov2/src/BrushBar.test.tsx` and `App.test.tsx` (Edit and View modes, Undo and redo)
- [ ] 4.3 Unlock dialog with "Start break" and "Paint with it"; verify `App.test.tsx` (Unlock moment, Session ends leaves the garden unchanged)

## 5. 3D

- [ ] 5.1 Models in code for every starter brush, within footprint; verify `koidorov2/src/models/models.test.ts`
- [ ] 5.2 Scene (ground texture, instanced items, camera controls, raycast strokes and selection) and `GardenView`; verify `../tests/e2e/koidorov2.spec.ts`: a drag in View saves nothing, a Grass and Feather grass drag in Edit survives a reload, and select then delete removes an item
- [ ] 5.3 Breeze and wander, off under reduced motion; verify `koidorov2/src/scene/motion.test.ts`
- [ ] 5.4 Growing tree beside the timer through four stages; verify `App.test.tsx` (Growing tree, mid-session stage label)
- [ ] 5.5 Measure a seeded full garden in Chromium and set the item cap; verify the cap value in `garden.test.ts` and note the measurement in `design.md`

## 6. Integration

- [ ] 6.1 Walk through the mockup's three boards against the running page; verify `bun run check`, `bun run test`, `bun run lint`, `bun run build` and `bun run test:e2e` are all green

## Workflow follow-up

- Show the 3D plants after 5.1–5.2 for a look review before tuning.
- Archive the change once reviewed: `openspec archive add-koidorov2`.
