# Tasks

Each task starts with a failing test and ends green with a commit: `feat(koidorov2): … (spec: koidorov2/openspec/changes/add-garden-detail)`.

## 1. Look spike (gate)

- [x] 1.1 Add a level-1 snapshot test to `koidorov2/src/models/models.test.ts` before touching any builder. It records the vertex count of every `model(id)` and of `treeModel(species, stage)` for each species and stage, using today's code. Verify it passes on the unchanged code (Level 1 is the low-poly draft)
- [x] 1.2 Add the demo garden as a saved-garden fixture in `../tests/e2e/koidorov2-demo.ts`: about 40 trees of all four species, 2,000 plants in beds, a curving path, and grass. Add a helper that seeds it into localStorage. Verify a Playwright test loads `/koidorov2/` with it and the item count in the canvas label matches
- [x] 1.3 Add `koidorov2/src/models/leaves.ts`: the leaf, frond, blossom, floret, plume and narrow-leaf shapes plus a white patch on one canvas texture, with one rectangle per shape. Verify in `koidorov2/src/models/leaves.test.ts` that the rectangles don't overlap, all lie inside the texture, and the white patch is fully opaque (canvas mocked in jsdom)
- [x] 1.4 Spike the level-5 look in the real scene: one Phượng skeleton with frond and blossom cards using crown normals, the five plants as cards, the smooth ground with shade, filmic tone mapping, and soft shadows with leaf-cut depth. Verify by placing a screenshot of the demo garden at level 5 beside the reference image and **getting the user's approval before any later task starts** (Level 5 matches the reference: a first pass, final approval in 9.2)

## 2. Model detail

- [x] 2.1 Add the `at(detail, [l1..l5])` helper, a `detail` argument on `model` and `treeModel`, and segmented `blade(…, segments)`, where one segment is today's blade. Verify in `models.test.ts`: the level-1 snapshot still matches, Feather grass at 5 has more blades than at 1 and more than one segment a blade, and the footprint test runs over every model × levels 1–5 (Models gain detail with the level, Every model fits)
- [x] 2.2 Card plants: grass plumes, allium florets, and coneflower petals and leaves, with texture coordinates into the leaf texture. Verify in `models.test.ts`: from level 2 every plant model has texture coordinates and some point outside the white patch; an Allium at 4 has more separate floret cards than at 2 (Plants are built from leaves and petals)
- [x] 2.3 Tree skeletons for Phượng, Mai and Đào with clustered leaf and blossom cards and crown normals; Tre as jointed canes with narrow leaves; 4 variants per species chosen by `seed % 4`. The same code feeds `treeModel` for the growing tree. Verify in `models.test.ts`:
  - leaf cards rise with the level
  - branch count never falls with the level
  - the 4 variants of a species differ in vertex positions
  - Phượng at 5 uses both frond and blossom shapes
  - every leaf card's normal points away from its cluster centre
  - footprints still hold, and the growing tree's four stages still rise in height

  (Trees branch and leaf out)
- [x] 2.4 Detail for rocks, lantern, bench and corgi. Verify in `models.test.ts`: for every model, triangle counts never fall from one level to the next, level 5 is above level 1, and the level-1 snapshot still matches

## 3. Grass field

- [x] 3.1 Add `koidorov2/src/scene/grass-field.ts` with `grassBlades(ground, detail)`. Verify in `koidorov2/src/scene/grass-field.test.ts`:
  - level 1 gives no blades
  - blades only grow inside Grass cells
  - the count grows with each level
  - a cell's blades are unchanged when another cell turns to grass
  - level n's blades are a prefix of level n+1's

  (Grass field, Grass field is stable)
- [x] 3.2 Add the grass-field `InstancedMesh` to `scene.ts` with `withSway`, rebuilt when the ground or the level changes. Swap model geometries and materials, disposing the old ones, when `SceneState.detail` changes. Verify with an e2e test in `../tests/e2e/koidorov2.spec.ts`: painting Grass at Detail 3 changes canvas pixels above the painted cells compared with Detail 1. Also verify that under reduced motion two screenshots a second apart are identical (Painting grass, Reduced motion)

## 4. Ground

- [x] 4.1 Add `koidorov2/src/scene/ground.ts` with `groundPixels(ground, items, detail)`. Verify in `koidorov2/src/scene/ground.test.ts`:
  - levels 1–2 return today's 64×64 cell colours
  - from level 3 the output is 512×512
  - on a diagonal path the border pixels form a curve, not 8-pixel steps
  - pixels under an item are darker than the same pixels with no item, and the shade moves when the item moves

  (Smooth ground edges, Ground shade under plants)
- [x] 4.2 Use it in `scene.ts`, rebuilt when the ground changes and, from level 3, when the items change. Verify the e2e Grass and Feather grass test still passes at Detail 3, and the level-1 e2e screenshot of a fixed garden matches one taken before this change (Level 1 is the low-poly draft)

## 5. Shadows and light

- [x] 5.1 In `scene.ts`, switch tone mapping (from level 2) and soft shadows (from level 4, map 2048/4096) by level. Add a leaf-cut `customDepthMaterial` with the breeze. Verify with an e2e test: with one tree in an open spot, the ground on the side away from the sun is darker at Detail 4 than at Detail 3, and unchanged between Detail 1 and 3 (Shadows)

## 6. Detail setting

- [x] 6.1 Add `koidorov2/src/detail.ts` (`DEFAULT_DETAIL`, `loadDetail`, `saveDetail` under `koidorov2.detail`). Verify in `koidorov2/src/detail.test.ts`: a saved value survives a load; missing, `"banana"`, `0`, `6` and `2.5` all load as the default (Detail is remembered)
- [x] 6.2 Add the Detail slider in `.stage-top` beside the mode switch, in both modes, and pass the level to `GardenView` and `GrowingTree`. Verify in `koidorov2/src/App.test.tsx` (scene mocked):
  - the slider labelled Detail is shown in View and in Edit
  - changing it calls the scene's `update` with the new level and leaves the saved garden and Undo unchanged
  - it is restored from `koidorov2.detail` after a remount
  - the timer keeps running while it changes

  (Detail slider)

## 7. Move tool

- [x] 7.1 Add the `move` tool brush to `koidorov2/src/brushes.ts`. Verify in `koidorov2/src/BrushBar.test.tsx` that Move is in the Tools group and can be picked from the start
- [x] 7.2 In `scene.ts`, map the left button and one finger to rotate when `mode === 'view' || brush.id === 'move'`, never start a stroke then, and hide the cursor. In `App.tsx`, show the "Drag to turn" hint while Move is picked. Verify:
  - in `App.test.tsx`: the hint changes
  - with an e2e test in `koidorov2.spec.ts`: in Edit with Move picked, a left-drag leaves the saved garden unchanged and Undo disabled, and picking Grass then left-dragging paints

  (Move tool in Edit, Back to a brush)

## 8. Measurement

- [x] 8.1 With a throwaway Playwright script (not committed), read the fps in Chromium on the M4 (1400×900, 2× pixels) for:
  - the full garden (12,000 items in the cap-measurement mix, every cell Grass) at each level
  - the demo garden at level 5
  - the time to rebuild the ground and field after one stroke

  Set `DEFAULT_DETAIL` to the highest level at 60 fps on the full garden. Trim the leaf and blade lists, or add distance LOD as a `shortcut:`, if the demo garden is under 30 fps at level 5. Record the numbers under a Measurement heading in `design.md`. Verify that `detail.test.ts` asserts the chosen default (Smooth at the default level)

## 10. Grass by default

- [x] 10.1 A new garden is all grass, and the eraser returns cells to grass; saved gardens keep their ground. Verify in `koidorov2/src/garden.test.ts` (Blank start, Eraser), `koidorov2/src/garden-store.test.ts` (an all-soil saved garden still loads as soil), and the e2e "a drag in View changes nothing" check, which now expects untouched grass (garden-painting: Blank start, Eraser)

## 9. Integration

- [x] 9.1 From the repo root, run `bun run check`, `bun run lint`, `bun run test`, `bun run test:e2e tests/e2e/koidorov2.spec.ts` and `bun run build`. Verify all pass, and that `../tests/e2e/pomo.spec.ts` stays green (v1 unchanged)
  - 2026-12-21: all pass for koidorov2 and pomo. Outside this change: `bun run lint` flags the untracked `.agents/` scripts, one portfolio unit test checks resume wording, and some portfolio e2e tests (binaryStar, experience-scenes) fail, a different set each run. No commit on this branch touches those files.
- [ ] 9.2 Place screenshots of the demo garden at levels 1, 3 and 5 beside the reference image. Verify by getting the user's final approval of level 5, and by a manual check in both modes with the Move tool, under reduced motion, and of the growing tree at each level (Level 5 matches the reference)

## Workflow follow-up

- Archive the change and sync the garden-detail and garden-view specs once implemented and approved.
- Later changes named in the proposal: dark scene background, new flower species and brushes, raised soil beds.
