# Design

## Context

v1 lives in `../src/pomo/`, mounted by `../pomo/index.html` as a second Vite entry. Its session rules, saved state (`koidoro.state`), alerts, settings and to-dos are separate modules, but the timer's effects (ticker worker, cross-tab storage sync, saving) sit inside v1's `App`. The repo's portfolio canvases are framework-free scene objects mounted from a React hook. There is no 3D library yet. Product decisions are in the approved design (`../docs/superpowers/specs/2026-12-21-koidorov2-design.md`) and the specs in this change.

## Goals / Non-Goals

**Goals:**
- All garden rules testable in jsdom, with no WebGL.
- A full garden stays smooth on a laptop.
- v1 keeps working, with only the timer effects moved into a shared hook.

**Non-Goals:**
- Shadows, post-processing or photoreal materials.
- A general scene editor: only the brush kinds in the specs.

## Decisions

**Layout.** The page is `koidorov2/index.html`; code is in `koidorov2/src/`, with unit tests beside the code and e2e in `../tests/e2e/koidorov2.spec.ts`. Vite gets a third input, and its trailing-slash redirect is generalised to both apps. `../tsconfig.json` and `../vitest.config.ts` include `koidorov2/`. v2 imports v1 modules through `@/pomo/...`. *Alternative:* code under `../src/koidorov2/`, rejected so the version lives in its own folder with its OpenSpec root.

**Shared timer.** v1's timer effects move into `../src/pomo/useTimer.ts`, returning state, dispatch and problems. v1's `App` calls it, guarded by v1's existing tests, and v2's `App` calls it too. *Alternative:* copy the timer into v2, rejected because two copies of the session logic would drift.

**Garden data.** `garden.ts` holds `{ size, ground: Uint8Array of cell codes, items: { id, brush, x, z, turn, scale, seed }[] }` and pure functions: `paint(garden, brush, points, { size, spacing }, rand)`, `erase`, `move`, `turn`, `remove`, `pick`. A stroke arrives as the ground points the pointer crossed, so every rule is testable without rendering. Plant variation comes from each item's seed. `history.ts` keeps whole gardens per step, capped at 50; the grid is small and items are shared between steps. `garden-store.ts` saves `{ v, best, ground (base64), items (arrays) }` under `koidorov2.garden` with v1's backup rule. `best` is the high-water count. Grid 64×64 cells; the item cap is set after the performance check.

**Brushes and unlocks.** `brushes.ts` is the catalog (id, kind, name, unlock count, model). `unlocks.ts` derives the count from mature trees, the effective count as `max(best, live)`, the unlocked set, the next milestone, and the milestones crossed between two counts (for the dialog). New marks are the unlocked brushes not yet used, saved with the garden.

**Rendering.** `scene/scene.ts` exports `createGardenScene(canvas)` → `{ setGarden, setMode, setBrush, onStroke, onSelect, destroy }`, the same shape as the portfolio's scene objects. Ground is one plane with a data texture written from the grid. Each model is one `InstancedMesh`, rebuilt from `items` when the garden changes, so each kind is one draw call. Strokes come from raycasting pointer moves onto the ground plane. Camera controls use three's `OrbitControls` addon. In Edit, the left button is mapped to painting and controls take right-drag and wheel. In View, the left button orbits. `GardenView.tsx` owns the canvas, mounts the scene in an effect and destroys it on unmount. Component tests mock it, as tests mock Lenis today. *Alternative:* react-three-fiber, rejected as an extra layer for one imperative scene.

**Models.** `models/` builds each starter model from low-poly primitives with flat shading and vertex colours: grass tufts from thin bent planes, flowers as stem plus head, trees as trunk plus faceted crown, and the lantern, rocks, bench and corgi from boxes and cones. Each returns a geometry within its footprint. Variation is applied per instance (scale, turn, tint), not per geometry.

**Motion.** Wind is a vertex offset added to plant and tree materials through `onBeforeCompile`, weighted by height and driven by a time uniform. Animals wander on the CPU within a radius of their home point. `scene/motion.ts` holds the pure offset and wander functions and returns zero motion when `prefersReducedMotion()` is true, listening for changes.

**Growing tree.** `GrowingTree.tsx` renders the picked tree's model at the current stage in a small second canvas, using the tree models scaled by stage.

**UI.** It follows the mockup: a sidebar (timer, growing tree, count and next unlock, to-dos) and a stage (Edit/View toggle, canvas, brush bar with size, spacing, undo and redo in Edit). The unlock dialog is a native `<dialog>`. Styles reuse v1's tokens.

## Risks / Trade-offs

- [WebGL in headless e2e] → Chromium's software GL; e2e asserts on the saved garden and the DOM, not pixels.
- [Performance with a full garden] → instancing, no shadows, an item cap; a seeded full-garden check sets the cap.
- [Bundle size from three] → loaded only by `/koidorov2/`; addons imported by path.
- [Two tabs or both apps writing `koidoro.state`] → same as v1 across tabs today; storage events keep them in step.
- [Stylized plants may not look good enough] → review on screen after the models land, before tuning.

## Measurement (task 5.5)

A seeded garden of mixed plants with a tree or decoration every 40 items, 1400×900 page, 2× pixels, Chromium on an Apple M4 (Metal): 60 fps at 2,000–20,000 items, 50 fps at 40,000, and at 80,000 the save no longer fits in localStorage (about 40 bytes an item). Chromium's software renderer (no GPU) manages 13 fps at 2,000, so a machine without a GPU will struggle at any size. The cap is 12,000: a third of where the M4 slows, leaving room for weaker integrated GPUs, and about 500 KB saved.

## Migration Plan

None. v2 is a new page with its own garden key. Rollback is removing the Vite entry.
