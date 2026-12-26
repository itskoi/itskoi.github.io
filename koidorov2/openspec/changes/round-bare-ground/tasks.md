# Tasks

## 1. Mockup gate

- [x] 1.1 Create an HTML artifact mockup of a new garden as a round plot drawn only as the 0.5 m cell grid and rim on the paper (light and dark theme), then the same plot with a painted grass patch, a curved path and a tree on bare cells, at Detail 1 and 3. Verify by **getting the user's approval before any later task starts**. Approved 2026-12-26 (https://claude.ai/artifact/2xkb58uxiczcSqvvciBVcM)

## 2. Round, bare garden model

- [x] 2.1 Append `'bare'` to `GROUNDS` in `brushes.ts`; make `blankGarden()` fill with it and the eraser write it in `garden.ts`. Verify in `garden.test.ts`: "blank start" (rewritten: every cell bare, no items) and "eraser" (cells return to bare); and in `palette.test.ts` / `BrushBar.test.tsx` that no brush is bare and the bar is unchanged
- [x] 2.2 Replace the square `inside` with a circle test (exported as `inGarden`), skip cells outside the circle in `setCells`, and clamp `move` to the circle. Verify in `garden.test.ts`: "Stroke past the rim" (a Path stroke out past the rim sets only cells whose centre is inside), "Old corner" (Lantern at (15, 15) places nothing), "Moving to the rim" (a tree dragged to (20, 20) ends with `hypot < HALF`), and "Planting on a new garden" (Feather grass on a blank garden adds plants and leaves the cells bare)
- [x] 2.3 Trim old saves in `parseGarden`: cells outside the circle become bare, items outside are dropped. Verify in `garden-store.test.ts`: "Square save" (all-grass save with a lantern at (15, 15) and a tree at (0, 0)), the existing "keeps the ground of a garden saved before grass became the default" updated to check only cells inside the circle, and a bare garden round-trips through `serialize`/`parseGarden`

## 3. Drawing the round, bare ground

- [x] 3.1 In `groundPixels`, write alpha 0 for bare at both texture paths, and let bare join the Detail 3+ blend with alpha taken from the winning ground. Verify in `scene/ground.test.ts`: "Bare is see-through" (a blank garden's pixels all have alpha 0 at Detail 1 and 3), "Painted patch is opaque" (a grass patch's pixels have alpha 255, its bare neighbours 0), "Curved edge on bare" (at Detail 3 a diagonal path's alpha edge does not step on cell borders), and "Square edge at level 1"
- [x] 3.2 In `scene.ts`, swap the ground `PlaneGeometry` for `CircleGeometry(HALF, 128)` with `alphaTest: 0.5`, delete the slab mesh, `SLAB` and `scene/slab.test.ts`, and use `inGarden` for the pointer hit test and the camera-target clamp. Verify `bun run check` passes and the e2e in 3.4 sees no slab
- [x] 3.3 Add the garden grid: one `LineSegments` of cell-border lines clipped to the circle plus the rim, at y = −0.01, recoloured in `showBackdrop()` from `backdrop(dark).grid[0]`. Put the segment maths in a pure `gardenGrid()` in `scene/` and verify in its test: "Clipped to the circle" (every endpoint has `hypot ≤ HALF + 1e-6`), "Every 0.5 m" (63 lines each way), and "Rim" (a closed loop at radius `HALF`)
- [x] 3.4 Update `../tests/e2e/koidorov2.spec.ts`: the fresh-garden fixture becomes bare (replacing the `AQEB` grass encoding), first-visit checks `data-grass` is 0, and a new test screenshots a blank garden from above and from the side and checks the canvas centre is paper-coloured with grid lines and no soil-tan slab edge shows. Verify the koidorov2 e2e suite passes

## 4. Gallery

- [x] 4.1 Nudge the gallery layout back so every ground patch lies whole on the round floor; trees that don't fit stand on the paper (user's choice, 2026-12-26: chord-fitting failed at every gap). Verify in `gallery/layout.test.ts`: "keeps every ground patch whole on the round floor", "never overlaps two footprints", and both "wraps the … trees into more than one row" cases

## 5. Checks and approval

- [x] 5.1 Run `bun run check`, `bun run test`, `bun run lint` and the koidorov2 e2e suite. All must pass, except for known failures unrelated to this change, which are named in the commit. Done 2026-12-26: check, lint (this change) and the 41 koidorov2 e2e tests pass; unrelated: `src/data/portfolio.test.ts` (uncommitted resume edits) and Biome errors in untracked `.agents/`
- [x] 5.2 Take screenshots of a new garden (light and dark), a painted patch with a path and a tree on bare cells at Detail 1, 3 and 5, an old square save after load, and the gallery. Verify by **the user's approval**, and verify `openspec validate round-bare-ground --strict` passes. Approved 2026-12-26

## Workflow follow-up

- Archive the change after the user approves the built look.
