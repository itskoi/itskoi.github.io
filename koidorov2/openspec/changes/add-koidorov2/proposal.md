# Proposal

## Why

Koidoro's garden grows itself: each Work session adds a tree the app places for you, so the garden is something you watch, not something you make. Koidoro v2 lets you design a 3D garden yourself with brushes, and makes focus pay for the tools: completed Work sessions unlock new brushes. Approved design: `../docs/superpowers/specs/2026-12-21-koidorov2-design.md`; mockup: https://claude.ai/artifact/6DWuM6GpboNu3Mi7oeoyWi.

## What Changes

- A new page at `/koidorov2/`, beside v1's `/pomo/`, which stays exactly as it is.
- The v1 timer, settings, alerts and to-dos, reused and sharing v1's saved timer state. Before Work you pick an unlocked tree; it grows in 3D beside the timer and is not planted automatically.
- A session count (completed Work sessions) and a milestone table that unlocks brushes. Unlocks never re-lock. Crossing a milestone shows what unlocked.
- A blank 3D garden painted with brushes: ground, plants, trees, decorations and animals, plus eraser and select. Size and spacing, undo and redo. Saved on the device.
- An Edit / View switch: Edit shows the brush bar and paints; View only moves the camera. The page opens in View. Painting is allowed during Work.
- 3D models built in code for a starter set; wind and wandering animals, stopped by reduced motion.
- New dependency: three.js.

## Capabilities

### New Capabilities
- `focus-timer`: the v2 page, the shared timer, picking an unlocked tree and the tree that grows beside the timer.
- `brush-unlocks`: the session count, the milestone table, unlocks that never re-lock, the progress shown and the unlock moment.
- `garden-painting`: the garden's contents and how each brush, the eraser, select, undo and saving change them.
- `garden-view`: showing the garden in 3D, camera movement, Edit and View modes, and ambient motion.

### Modified Capabilities
<!-- None: v1 (/pomo/) keeps its behaviour. -->

## Impact

- New: `koidorov2/index.html`, `koidorov2/src/`.
- Edited outside this folder: `../vite.config.ts` (third entry, trailing-slash redirect), `../tsconfig.json` and `../vitest.config.ts` (include `koidorov2/`), `../package.json` (`three`, `@types/three`), `../tests/e2e/koidorov2.spec.ts`, `../specs/constitution.md` (Changes note), and `../src/pomo/App.tsx` with a new `../src/pomo/useTimer.ts` (timer effects moved into a hook, no behaviour change).
- Shared data: reads and writes v1's `koidoro.state`, `koidoro.settings`, `koidoro.todos`; adds `koidorov2.garden`.
