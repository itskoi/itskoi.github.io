# Tasks

Each task starts with a failing test and ends green with a commit: `feat(koidorov2): … (spec: koidorov2/openspec/changes/add-jx3d-grass-and-trees)`. Test paths are under `koidorov2/src/` unless noted.

## 1. Mockup (gate)

- [x] 1.1 Publish an HTML artifact mockup showing: the `tuft` and `spray` atlas shapes; a clump of 9 sprays leaning out from its centre, dark root to bright tip; a lawn patch in the jx3d olive/ochre palette over the deep olive ground, next to today's pastel blades; a broadleaf tree sketch with flared roots, twigs and hung sprays; and swatches of the leaf and bloom palettes for Phượng, Mai, Đào, Bằng lăng and Đa. Verify by **getting the user's approval before any later task starts**

## 2. Atlas and Sink

- [x] 2.1 Add `tuft` and `spray` to `SHAPES`, draw them in `drawLeaves()`, and grow `ATLAS` to 1024×768 (design §6). Verify in `models/leaves.test.ts`: the existing inside-texture and no-overlap checks cover the new shapes, `SHAPES` includes both, and `uv('white')` still lands on the white patch
- [x] 2.2 Give `Sink` a `flutter` attribute (0 for solids, bark and ribbons; `card({ flutter })` sets it on the top corners only). Add `card({ raw })`, which skips `pastel()`, and `card({ root })`, which multiplies the bottom corners (design §3). Verify in `models/models.test.ts`: a raw card keeps its exact colour; with `root: 0.52` its bottom vertices are darker than its top; flutter is 0 on its bottom corners and equals the given value on its top corners; every model at levels 2–5 has a `flutter` attribute with one value per vertex; the level-1 vertex-count snapshot is unchanged

## 3. Breeze

- [x] 3.1 Replace `SWAY_SPEED` with exported `BREEZE` constants and change `sway()` to `sway(height, x, z, t, reduced)` using the two-wave wind (design §2). Verify in `scene/motion.test.ts`: height 0 gives 0; two points 3 m apart at the same `t` differ; the peak grows with height; reduced gives 0 at every `t` (Grass field: Breeze travels, Reduced motion)
- [x] 3.2 Rewrite `withSway()`'s shader patch to build its string from `BREEZE`, evaluate wind at the vertex's world position, keep the `y^1.5` bend, and on cut-out materials add `(wind, 0.24·wind, −0.5·wind) · flutter`. Verify in a new `scene/sway-shader.test.ts` that the patched vertex shader string contains each `BREEZE` constant and declares `flutter` only for cut-out materials. Then verify in the dev server (`bun run dev`, `/koidorov2/` at Detail 4) that the lawn and leaves move and that they stand still with reduced motion emulated (Leaves flutter: Shimmer, Reduced motion)

## 4. Lawn

- [ ] 4.1 Change `grassBlades()` to stride 6 `[x, z, turn, scale, pick, gain]` with `CLUMPS` and `SPRAYS_PER_CELL` (design §1), keeping per-cell seeding and append-only levels. Verify in `scene/grass-field.test.ts`: the count per level grows; level 1 gives none; every spray in a cell faces away from its nearest clump centre (turn within 0.6 rad of the outward angle); neighbouring sprays' `gain` differ; the existing stability and append-only tests pass with the new stride (Grass field: Clumps; Grass field is stable)
- [ ] 4.2 Replace `fieldBlade()` with `fieldSpray(detail)`: one `tuft` card, outward lean, root ×0.52, normal `outward·0.51 + up·0.87`, flutter on the tip. Verify in `models/models.test.ts`: 2 triangles; root colour darker than tip; normal y between 0.8 and 0.95; flutter 0 at the root and > 0 at the tip; uv inside the `tuft` rect
- [ ] 4.3 In `scene.ts`, draw the lawn from `fieldSpray` with instance colours `LAWN[pick] × gain` (raw jx3d tones). Export `LAWN` from `palette.ts`. Verify in `palette.test.ts` that every `LAWN` hue lies between 45° and 90° (olive to yellow-green), and in `../tests/e2e/koidorov2.spec.ts` that the existing grass-field e2e passes with `data-grass` counting sprays (grows on painted grass, gone under a path, only from level 2) (jx3d colours: Olive lawn)
- [ ] 4.4 From level 2, colour Grass ground `#4f5e18` unlifted in `groundPixels()` (design §5). Verify in `scene/ground.test.ts`: a Grass pixel at level 2 and at level 3 is the deep olive, and at level 1 it is still the pastel green (Pastel palette: Level 1 stays pastel)

## 5. Trees

- [ ] 5.1 Switch the broadleaf `TREE_STYLES` leaf and bloom colours to the jx3d palettes from design §4 and draw tree cards with `raw: true`, `root: 0.52` and `flutter: 0.048 · height`. Make the pastel-band test skip tree leaf-card vertices from level 2. Verify in `models/models.test.ts`: a Phượng at level 4 has some leaf colours below 45% lightness and all leaf hues green; at level 5 Phượng, Mai, Đào and Bằng lăng bloom hues are red-orange, gold, pink and purple; every other vertex of every model, and every level-1 tree vertex, stays in 45–90%; the growing tree at levels 2–5 passes the same check (Pastel palette; jx3d colours: Deep leaves, Blossoms keep their hue)
- [ ] 5.2 Add `ROOTS` flared roots to `tree()` (design §4). Verify in `models/models.test.ts`: at levels 2–5 each broadleaf tree has bark vertices below y = 0.06 at four or more distinct bearings (≥ 45° apart) more than 1.5 trunk radii from the axis; the shared footprint, upright and triangle-growth checks pass (Broadleaf roots and twigs: Root flare)
- [ ] 5.3 Add `TWIGS` with mid nodes and anchor every leaf card's base at a twig or branch node, using the `spray` shape from level 3 (Phượng keeps `frond`), with the outward/droop orientation and the 1.3× card size (design §4). Verify in `models/models.test.ts`: at levels 3–5 every leaf card's base midpoint is within 8 cm of a bark vertex; the leaf count still grows with level; the existing variety test (neighbouring Phượng differ) and the triangle-growth and footprint checks pass (Broadleaf roots and twigs: Leaves on twigs; Trees branch and leaf out: Variety)
- [ ] 5.4 Verify flutter per tree. In `models/models.test.ts`: a Phượng at level 4 has leaf-card top vertices with more than one distinct flutter value and every leaf-card bottom vertex at 0. Then, in the dev server, a crown visibly shimmers rather than bending as one (Leaves flutter: Shimmer)

## 6. Integration

- [ ] 6.1 Run `bun run check`, `bun run lint`, `bun run test` and `bun run test:e2e tests/e2e/koidorov2.spec.ts`. Verify all pass
- [ ] 6.2 With a throwaway Playwright script (not committed), read the fps in Chromium on the M4 (1400×900, 2× pixels) for the demo garden at each level and for the full garden (12,000 items, every cell Grass) at level 1. If the demo garden is under 60 fps at `DEFAULT_DETAIL` or under 30 fps at level 5, lower `SPRAYS_PER_CELL` (or `DEFAULT_DETAIL`) and re-read. Record the numbers under a Measurement heading in `design.md`. Verify that `detail.test.ts` still asserts the chosen default (garden-detail: Smooth at the default level)
- [ ] 6.3 Show the user a level-5 screenshot of a demo garden (a lawn with Phượng, Mai, Đào and Đa) beside jx3d's grass and trees. Tune counts, gains and flutter amounts (constants only) until approved. Verify by **the user's approval**, recorded as a `chore(koidorov2): grass and trees approved` commit (Grass and trees match jx3d)

## Workflow follow-up

- Archive the change after look approval, and sync the garden-detail and garden-look specs.
