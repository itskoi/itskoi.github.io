# Tasks

Each task starts with a failing test and ends green with a commit: `feat(koidorov2): … (spec: koidorov2/openspec/changes/add-light-and-garden-variety)`.

## 1. Mockup (gate)

- [x] 1.1 Publish an HTML artifact mockup: the Light slider beside Detail in the stage bar (with the % readout), flat vs round-shaded bark on a trunk-and-branch sketch, silhouettes of Thông, Bằng lăng, Dừa, Đa, Fern, Lavender, Hydrangea, Boulder and Cairn, and swatches of Gravel and Stepping stones. Verify by **getting the user's approval before any later task starts**

## 2. Light

- [x] 2.1 Lower `HEMI_INTENSITY`/`SUN_INTENSITY` in `palette.ts` to 1.2/1.25 (design §Light). Verify in `koidorov2/src/palette.test.ts`: `HEMI ≤ SUN`, and `HEMI + SUN·0.83` is less than the old `1.6 + 1.4·0.83` (Soft light: Default is softer)
- [x] 2.2 Add `koidorov2/src/light.ts` (`LIGHT_KEY`, `loadLight`, `saveLight`, default 100, whole numbers 50–150). Verify in `koidorov2/src/light.test.ts`: round-trip 80, `"banana"`, `""`, `49`, `151`, `85.5` and missing all load 100, and a throwing `localStorage` still returns 100 (Light is remembered)
- [x] 2.3 Add `SceneState.light`. `update()` scales the hemisphere light and the sun by `light/100` without rebuilding; `GardenView` passes it through. Add `koidorov2/src/LightSlider.tsx` (50–150, step 10, "Light" label, `NN%` readout, saves on change) beside `DetailSlider` in `App.tsx`. Verify in `koidorov2/src/App.test.tsx`: the slider shows, starts at the saved value, saves on change, and leaves the saved garden and Undo unchanged; and in `../tests/e2e/koidorov2.spec.ts`: an open-soil pixel is darker at Light 70 than at 100, the timer keeps running while Light moves, and Light 80 survives a reload (Light slider; Light is remembered: Reload)
- [x] 2.4 Give `GrowingTree` a `light` prop, used for its lights and in its effect deps; `App` passes it. Verify in `App.test.tsx` (GrowingTree mocked) that a running session's tree gets the current light, and that moving Light passes the new value (Growing tree matches: Light follows)
- [x] 2.5 Re-run the soft-shadow e2e at the new default. If the shadow/sun ratio is below 0.6, lower `SHADOW_INTENSITY` until it lands in 0.6–0.8. Add a case at Light 50 and 150 showing the same bounds. Verify by the shadow e2e passing at all three settings (Soft light: Shadow beside a tree)

## 3. Round bark

- [x] 3.1 Add `deepen(color, k)` to `palette.ts`: it moves HSL lightness toward a 50% shade floor (`k = 1` keeps the colour, `k = 0` lands on the floor) and keeps hue and saturation. The floor is 50%, not 45%, so the darkest per-item tint (×0.92) still stays at 45% or more. Verify in `palette.test.ts`: `deepen(pastel('#4a3a30'), 0)` has lightness 0.5 and the same hue, and stays at 45% or more after ×0.92; `k = 1` returns the colour unchanged
- [x] 3.2 Add `Sink.bark()` (smooth normals, per-vertex `shadeAt`, colour applied after pastel) and use it in `limb()`. Apply base occlusion and underside shading, and from level 3 add the groove colour and, on limbs of radius ≥ 6 cm, the groove relief. Raise `LIMB_SIDES` to `[6, 8, 10, 12, 14]`. Verify in `koidorov2/src/models/models.test.ts`:
  - a Phượng's trunk vertices at level 4 have more than one colour, and the darkest sit lower than the lightest;
  - one limb ring at level 2 has normals that differ by less than 70° between neighbours (smooth, not one per face);
  - every vertex colour of every model at levels 1–5 is still in 45–90% lightness;
  - the level-1 vertex-count snapshot is unchanged;
  - every level has at least as many triangles as the level below.
  (Round bark; Pastel palette: Every model; Level 1 is the low-poly draft)

## 4. New trees

- [x] 4.1 Add Bằng lăng to `TREE_STYLES` (purple blooms) and its level-1 `TREES` entry, `FOOTPRINT` and `variants()` entry. Add `matureTree()`'s Phượng fallback for species with no model. Verify in `models.test.ts`: `banglang` passes the shared every-model checks (fits its footprint, stands on the ground, triangles grow with level, pastel band); at level 5 it has purple-hued bloom vertices; `treeModel('chuoi', 3, 1)` does not throw (Trees branch and leaf out)
- [x] 4.2 Add Đa: a `TREE_STYLES` entry with `roots: [0, 4, 8, 12, 16]`, hanging root limbs in `tree()`, a level-1 draft, `FOOTPRINT` and `variants()` entries. Verify in `models.test.ts`: the shared checks pass; at level 3 some bark vertices lie below 1 m at more than 1.5 m from the trunk axis (hanging roots); variants 0 and 1 differ (Trees branch and leaf out: Species at level 5, New trees vary too)
- [x] 4.3 Add `pine(detail, variant)` for Thông (tapering trunk, tiers of down-angled branches shortening upward, dark `narrow` needle cards), plus its level-1 stacked-cone draft, `FOOTPRINT` and `variants()` entries. Verify in `models.test.ts`: the shared checks pass; the crown's widest ring is in its lower half and is at least twice as wide as the ring at 85% height (narrow cone); variants 0 and 1 differ
- [x] 4.4 Add `palm(detail, variant)` for Dừa (curved trunk, rings from level 3, drooping fronds of `narrow` leaflets, coconuts from level 3), plus its level-1 draft, `FOOTPRINT` and `variants()` entries. Verify in `models.test.ts`: the shared checks pass; the trunk's top is offset at least 0.3 m sideways from its base (curved); some frond vertices sit lower than the crown's top by at least 0.5 m (drooping); variants 0 and 1 differ
- [x] 4.5 Add brushes Thông (36), Bằng lăng (42), Dừa (48) and Đa (52) to `BRUSHES` with their species and colours. Verify in `koidorov2/src/unlocks.test.ts` and `App.test.tsx`: at count 36 the tree picker offers Thông but not Bằng lăng, Dừa or Đa, and starting Work grows a `thong` tree (Milestones: New trees in the timer)

## 5. New plants and rocks

- [x] 5.1 Add Fern, Lavender and Hydrangea to `PLANTS` and level-1 `BUILDERS`, with `FOOTPRINT` entries and brushes at 34, 40 and 46. Verify in `models.test.ts`: the shared every-model checks pass for each; at level 4 a Fern has at least 5 separate `frond` cards, a Lavender has purple-hued vertices above its highest green vertex, and a Hydrangea has at least 30 `floret` cards (New plants and rocks: Plants at level 4)
- [x] 5.2 Add Boulder and Cairn to `BUILDERS` with `FOOTPRINT` entries and brushes at 38 and 50. Verify in `models.test.ts`: the shared checks pass; a Cairn at every level has at least three stacked stones, each narrower than the one below (test by grouping its vertices into height bands) (New plants and rocks: Cairn)

## 6. New grounds

- [ ] 6.1 Append `gravel` and `stones` to `GROUNDS`, add their brushes at 32 and 44, and add `COLORS`/`RICH` entries in `ground.ts`. Verify in `koidorov2/src/garden-store.test.ts` that a garden saved with only grounds 0–3 loads unchanged and one with ground 5 loads; in `garden.test.ts` that the Gravel brush paints only cells under the stroke; and in `ground.test.ts` that each new ground's plain patch is in the pastel band at levels 1 and 3 (Ground brushes; Pastel palette)
- [ ] 6.2 Speckle gravel in the smooth ground texture. Verify in `ground.test.ts`: at level 3 the standard deviation of lightness over a Gravel patch is greater than over a Path patch of the same size; at level 2 a Gravel cell is flat colour (Gravel ground)
- [ ] 6.3 Add `koidorov2/src/scene/stones.ts` (`steppingStones(ground, detail)`, one stone per Stones cell, seeded by the cell) and `stone(detail)` in `detailed.ts`. Verify in `koidorov2/src/scene/stones.test.ts`: none at level 1; one per Stones cell from level 2 and none on other grounds; painting a neighbouring cell leaves existing stones' `[x, z, turn, scale]` unchanged; every stone lies inside its cell with a gap to the cell edge (Stepping stones: Stable stones, Level 1)
- [ ] 6.4 Add `paintStones()` to `scene.ts` (an InstancedMesh using the Rocks material, shadows on, `canvas.dataset.stones` set to the count), called wherever `paintField()` runs. Verify in `../tests/e2e/koidorov2.spec.ts` (dev unlock-all on): painting Stepping stones over grass at Detail 3 raises `data-stones` and lowers `data-grass`, and at Detail 1 `data-stones` is 0 (Stepping stones: Painting stones, Level 1)

## 7. Unlocks

- [ ] 7.1 Check the milestone table and progress past 30. Verify in `unlocks.test.ts`: the full `at` table matches the spec; `nextUnlock(30)` is `{ left: 2, brushes: [Gravel] }`; at 23 every brush after Tre is locked (Milestones)
- [ ] 7.2 Add `koidorov2/src/dev-unlock.ts` (`unlocksAll(search, dev = import.meta.env.DEV)`) and use it in `App.tsx` only for the unlocked checks (brush bar and picker), never for `best`, `seen`, `crossed` or the progress line. Verify in `koidorov2/src/dev-unlock.test.ts` (`?unlock=all` with dev true is true; with dev false, or another value, it is false), and in `App.test.tsx` with `?unlock=all` at count 0: Đa can be picked, no unlock dialog shows, no New marks, and the saved best count stays 0. Manually: on `bun run preview`, `?unlock=all` unlocks nothing (Dev unlock-all)

## 8. Gallery

- [ ] 8.1 Wrap over-wide kind rows in `galleryLayout`, and add `LightSlider` to `Gallery.tsx` (passing `light` to `GardenView`). Verify in `koidorov2/src/gallery/layout.test.ts`: with all brushes, nothing overlaps, everything lies inside `±HALF`, and the eight trees keep brush order row by row. In `../tests/e2e/koidorov2.spec.ts`: with saved Light 120 it starts at 120, and set to 80 the garden opens at 80 (Grouped layout: Eight trees; Gallery light)
- [ ] 8.2 Check the gallery shows this change's brushes. Verify in `../tests/e2e/koidorov2.spec.ts` on a fresh device: `/koidorov2/gallery/` lists Thông, Bằng lăng, Dừa, Đa, Fern, Lavender, Hydrangea, Boulder, Cairn, Gravel and Stepping stones; at Detail 3 the canvas's `data-stones` is above 0, and at Detail 1 it is 0 (Gallery page: Opening the gallery, This change's brushes, Stepping stones in the gallery)

## 9. Integration and approval

- [ ] 9.1 Run `bun run check`, `bun run lint`, `bun run test` and `bun run test:e2e`, and re-take the fps reading of the demo garden at the default level and at level 5 on the reference machine (design §Risks). Verify all pass and fps meets garden-detail §Smooth at the default level
- [ ] 9.2 Take screenshots of the demo garden at the default level and at level 5 at Light 100%, of level 5 at 50% and 150%, and of the gallery with every new brush. Verify by **the user's approval** of the softer light and the round bark (Light and bark approval)

## Workflow follow-up

- Archive the change after the user approves the look, and sync its delta specs into `openspec/specs/`.
