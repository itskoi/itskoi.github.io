# Tasks

Each task starts with a failing test and ends green with a commit: `feat(koidorov2): … (spec: koidorov2/openspec/changes/paper-and-neutral-light)`. Test paths are under `koidorov2/src/` unless noted.

## 0. Before starting

- [x] 0.1 Confirm `reshape-trunks-and-calm-wind` is approved by the user and archived, so its "Pastel palette" change is in `openspec/specs/garden-look/spec.md`. Verify with `openspec list`: it is no longer shown as active. Then run `openspec validate paper-and-neutral-light --strict` and check it passes against the updated spec

## 1. Mockup (gate)

- [x] 1.1 Publish an HTML artifact mockup with before-and-after screenshots from a throwaway spike of design §2–4: the gallery at Detail 5, wide and close, and the lawn garden. Include swatches of today's pastel colours next to the `paint()` colours for each ground and for the Phượng, Mai, Đào, Allium and lantern colours, plus the soil before and after. Verify by **getting the user's approval before any later task starts**

## 2. Botanical palette

- [x] 2.1 Rename `pastel()` to `paint()` and replace its lift with the 20–92% clamp that keeps hue and saturation, and set `SHADE_FLOOR` to `BAND.min` (design §1). Update the five callers and the tests that import it. Verify in `palette.test.ts`: a colour at 30% lightness comes back at 30%; colours below 20% and above 92% clamp to those values with their hue within 10°; saturation is unchanged; greys stay grey; white passes through; `deepen(c, 0)` lands on 20%. Move the band checks in `models/models.test.ts` (every model and timer stage, except the existing exemptions) and `scene/ground.test.ts` to 20–92%. Check that `BrushBar.test.tsx` passes through `paint()` (Botanical palette: Authored colour kept, Extremes clamped, Every model; Colourful, hue kept: both scenarios; Growing tree matches: Timer tree; Round bark: Trunk at level 4)
- [x] 2.2 Change the level-3-and-up soil `RICH[0]` from `#8a6848` to `#c4a682` (design §4). Verify in `scene/ground.test.ts`: open Soil at Detail 3 and 5 has ≥ 55% HSL lightness and a hue of 20°–45° (Botanical palette: Open soil reads light)

## 3. Paper and white light

- [x] 3.1 Set `SKY #f5f1e7`, `SKY_LIGHT #ffffff`, `GROUND_LIGHT #f5f1e7` and `SUN_LIGHT #ffffff`, and keep the intensities (design §2). Verify in `palette.test.ts`: the sun and sky light are white, the ground light and `SKY` are the paper, and `HEMI_INTENSITY ≤ SUN_INTENSITY`. Verify in `../tests/e2e/koidorov2.spec.ts`: a canvas pixel above the garden on the v2 page is within 2 of `#f5f1e7` on each channel, and the existing soft-shadow and Light-slider tests pass unchanged (Paper backdrop: Background; Soft light: Shadow beside a tree, Default is softer)
- [x] 3.2 Check that the growing tree's background follows `SKY`. Verify in `../tests/e2e/koidorov2.spec.ts`: during a Work session, a corner pixel of the growing-tree canvas is within 2 of `#f5f1e7` on each channel (Paper backdrop: Timer tree; Growing tree matches: Light follows still passes)

## 4. Grid and slab

- [x] 4.1 Change the fog to `Fog(SKY, 60, 150)`, and add `GridHelper(240, 120, '#c9bfa8', '#d9d1bf')` at `y −0.22` (design §3). Verify in `../tests/e2e/koidorov2.spec.ts`: on the gallery zoomed fully out, the paper beside the garden has pixels darker than the paper by 2–15% brightness (grid lines). Along one line, a sample near the garden is darker than a sample at the canvas edge (Grid on the paper: Grid outside the garden, Grid fades)
- [x] 4.2 Export `SLAB = { height: 0.2, color: '#b89a72' }` from `scene/scene.ts`, and build the slab from it at `y = −(0.02 + height/2)` (design §4). Verify in a new `scene/slab.test.ts`: `SLAB.height ≤ 0.25`, `paint(SLAB.color)` has a hue of 20°–45°, and the slab's top sits 0.02 m under the ground plane (Thin soil slab: Slab edge)

## 5. Integration and approval

- [x] 5.1 Run `bun run check`, `bun run lint`, `bun run test` and `bun run test:e2e ../tests/e2e/koidorov2.spec.ts` from the repo root, and verify they all pass (2026-12-25: check and all koidorov2 unit and e2e tests pass; repo-wide lint fails only in the untracked `.agents/` folder and one unit test only in `src/data/portfolio.test.ts` against uncommitted resume edits, both outside this change)
- [x] 5.2 Show the user the gallery at Detail 1, 3 and 5 and a garden at the default level and at level 5, with screenshots. Re-author any level-1 or decoration colour they find dull, within the band. Verify by **the user's approval** (Look approval: Review)

## Workflow follow-up

- Archive the change once 5.2 is approved, and verify `openspec/specs/garden-look/spec.md` has "Botanical palette", "Paper backdrop", "Grid on the paper" and "Thin soil slab", and no "Pastel palette".
- Next changes: `tree-shapes` (crown shapes, clumps and a leaf per broadleaf species), then `baked-shade`, then `veined-leaves-and-paper-ui`.
