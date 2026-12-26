# Proposal

## Why

A new garden opens as a square of grass on a tan soil slab, so the user starts from a finished lawn instead of an empty plot. A round plot drawn only as grid lines reads as a blank page: the user lays down grass, soil, paths and water where they want them, and nothing else is there until they do.

## What Changes

- The garden becomes a circle (radius 16 m, the old square's half-width, centred where the square was). Only cells whose centre lies inside the circle belong to the garden; strokes, placing, moving and picking outside it do nothing.
- A new kind of cell, **bare**, shows no ground: the user sees the garden's cell grid on the paper through it. A new garden is all bare cells with nothing on it. **BREAKING** for the first-visit look: it is no longer all grass.
- Painted ground (soil, grass, path, water, gravel, stepping stones) shows only on the cells painted. At Detail 3 and up its edge against bare cells is a smooth curve, like any other ground border.
- The garden's cell grid (one line every 0.5 m) and the circle's rim are drawn on the paper, clipped to the circle, in the paper grid's colours, and follow light/dark theme. Painted ground covers the lines under it.
- The eraser returns cells to bare instead of grass.
- Plants, trees, decorations and animals can go on any cell inside the circle, bare or painted.
- The thin soil-tan slab under the garden is removed.
- Gardens already saved keep their ground inside the circle; on load, cells outside it become bare and items standing outside it are dropped.
- The gallery keeps its layout, nudged back so every ground patch lies whole on the round floor; the biggest trees at the back stand on the paper beyond the rim.

## Capabilities

### New Capabilities

_None._

### Modified Capabilities

- `garden-painting`: Blank start becomes an empty round plot of bare cells; the garden's area is a circle; the eraser returns cells to bare; older saves lose their corners on load.
- `garden-look`: the thin soil slab is removed; bare cells show the garden's cell grid on the paper.
- `garden-detail`: level 1's "ground borders follow the square cells" and level 3's smooth edges also cover the border between painted ground and bare cells.
- `model-gallery`: every ground patch lies whole on the round floor; models that don't fit stand on the paper.

## Impact

- `src/brushes.ts` (a `bare` ground code after the six painted ones, so saved codes keep their meaning), `src/garden.ts` (circle test, blank garden, eraser, move clamp), `src/garden-store.ts` (cut corners on load).
- `src/scene/ground.ts` (bare pixels see-through), `src/scene/scene.ts` (round ground plane, garden grid lines, slab removed, picking and camera target kept to the circle).
- `src/gallery/layout.ts` (ground patches nudged onto the round floor).
- Tests: `garden.test.ts`, `garden-store.test.ts`, `scene/ground.test.ts`, `scene/slab.test.ts` (deleted), `gallery/layout.test.ts`, `App.test.tsx`, and `../tests/e2e/koidorov2.spec.ts` (fresh garden is no longer all grass).
- No new dependencies. Saved data format unchanged (`v: 1`).
