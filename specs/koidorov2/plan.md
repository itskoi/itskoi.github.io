# Plan: Koidoro v2

## Approach

A third Vite entry, `koidorov2/index.html`, mounts `src/koidorov2/`. The timer is shared with v1: the session reducer, storage, alerts, settings and to-dos are imported from `src/pomo/` as they are. The timer's effects (the ticker worker, cross-tab sync, saving), which live inside v1's `App`, move into a `useTimer` hook in `src/pomo/` as a pure refactor. v1's tests guard it, and both apps call the hook.

The garden is plain data with pure functions over it, kept apart from rendering so all the rules are testable in jsdom. `garden.ts` holds a ground grid (one code per cell) and a list of items (`brush, x, z, turn, scale, seed`). `paint(garden, brush, points, {size, spacing}, rand)` returns a new garden; a stroke arrives as the list of ground points the pointer crossed. `history.ts` is an undo/redo stack of whole gardens, one per stroke (cheap: the grid is small and items are shared). `unlocks.ts` holds the milestone table and the count rules. `garden-store.ts` saves and loads `koidorov2.garden` with v1's backup rule.

Rendering is framework-free three.js in `scene/`: `createGardenScene(canvas)` returns `{ setGarden, setMode, setBrush, onStroke, onSelect, destroy }`, mirroring `createSmoothScroll`'s shape. Ground is one plane with a small texture written from the grid. Each model kind is one `InstancedMesh`, so thousands of plants are one draw call each. Models are built in code in `models/` from low-poly primitives, flat shaded, varied by seed. Wind is a vertex offset in the plant and tree materials (via `onBeforeCompile`), scaled by height. Animals wander on the CPU around their home point. Camera controls come from three's `OrbitControls` addon, with left button reserved for painting in Edit. `GardenView.tsx` owns the canvas and mounts the scene; component tests mock it, as v1 tests mock Lenis.

The UI follows the mockup: a sidebar (timer, growing tree, count and progress, to-dos) and a stage (mode toggle, canvas, brush bar with size, spacing, undo and redo in Edit). The growing tree is a second small canvas built from the same tree models. The unlock dialog is a native `<dialog>`.

## Alternatives considered

- **react-three-fiber.** Rejected: an extra layer and dependency; the scene is one imperative object with a small API, like the portfolio's canvas scenes.
- **Copying v1's timer into v2.** Rejected: two copies of the session logic would drift; the hook is a small refactor.
- **One mesh per plant.** Rejected: thousands of draw calls stutter; instancing is the anti-goal's answer.
- **Model files (glTF).** Rejected in the design (approach A).

## File map

| Path | Action | Purpose |
|---|---|---|
| `koidorov2/index.html` | new | page entry, fonts as v1 |
| `vite.config.ts` | edit | `koidorov2` input; trailing-slash redirect for both apps |
| `package.json` | edit | `three`, `@types/three` |
| `specs/constitution.md` | edit | Changes note: three.js for Koidoro v2 |
| `src/pomo/useTimer.ts` | new | timer effects moved out of v1 `App` |
| `src/pomo/App.tsx` | edit | use `useTimer` (no behaviour change) |
| `src/koidorov2/main.tsx` | new | mount `App` |
| `src/koidorov2/App.tsx` (+ test) | new | sidebar, stage, modes, dialog, undo wiring |
| `src/koidorov2/brushes.ts` | new | brush catalog: id, kind, name, unlock count, model |
| `src/koidorov2/unlocks.ts` (+ test) | new | count, milestones, high-water mark, next unlock |
| `src/koidorov2/garden.ts` (+ test) | new | grid + items, `paint`, `erase`, `select/move/turn/remove`, cap |
| `src/koidorov2/history.ts` (+ test) | new | undo/redo per stroke |
| `src/koidorov2/garden-store.ts` (+ test) | new | parse, load, save, backup |
| `src/koidorov2/BrushBar.tsx` (+ test) | new | groups, locked state, New marks, size/spacing |
| `src/koidorov2/UnlockDialog.tsx` | new | session-end unlock |
| `src/koidorov2/GardenView.tsx` | new | mounts the scene |
| `src/koidorov2/GrowingTree.tsx` | new | small 3D tree beside the timer |
| `src/koidorov2/models/*.ts` (+ `models.test.ts`) | new | ground, plants, trees, decorations, corgi |
| `src/koidorov2/scene/scene.ts` | new | renderer, camera, controls, instancing, raycast |
| `src/koidorov2/scene/motion.ts` (+ test) | new | wind and wander, reduced-motion gate |
| `src/koidorov2/styles.css` | new | v1 tokens, mockup layout |
| `tests/e2e/koidorov2.spec.ts` | new | load, redirect, modes, paint + save, select |

## Test plan

- **Unit** (Vitest): unlock table and count rules; `paint` per brush kind (cells covered, drift density, spacing, one per click, cap); eraser; select/move/turn/remove; undo/redo; store round trip, corrupt save backup; models fit footprint and vary by seed; wind and wander offsets are zero under reduced motion.
- **Component** (Vitest, scene mocked): mode toggle and default; brush bar locked and New states; picker limited to unlocked trees; count and next unlock; unlock dialog and "Paint with it"; undo/redo buttons; v1 `App` tests unchanged.
- **E2E** (Playwright, Chromium WebGL): page and redirect; a drag in View changes nothing saved; switch to Edit, drag with Grass and Feather grass, reload, garden kept; select an item and delete it.

## Risks

- WebGL in headless CI — mitigation: Chromium's software GL; e2e asserts on saved state, not pixels.
- Performance with a full garden — mitigation: instancing, an item cap in data, shadows off by default; measure with a seeded full garden before the cap is final.
- Bundle size from three — mitigation: it loads only on `/koidorov2/`; import addons by path.
- Two apps writing `koidoro.state` in two tabs — same as v1 across tabs today; storage events keep them in step.
