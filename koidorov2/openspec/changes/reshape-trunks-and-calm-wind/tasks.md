# Tasks

Each task starts with a failing test and ends green with a commit: `feat(koidorov2): … (spec: koidorov2/openspec/changes/reshape-trunks-and-calm-wind)`. Test paths are under `koidorov2/src/` unless noted.

## 1. Mockup (gate)

- [x] 1.1 Publish an HTML artifact mockup with: side views of today's Phượng, Mai, Đào, Bằng lăng and Đa next to the jx3d-structured ones at level 3 (trunk up the middle, spiralling branches, splayed roots, streaky raw bark, leaf positions), plus four Phượng variants; swatches of today's lifted bark next to the raw streaky barks, shaded light to dark; and two animated grass-and-leaf strips, today's breeze next to the calm one. Verify by **getting the user's approval before any later task starts**

## 2. Calm breeze

- [x] 2.1 Set `BREEZE.speed 1.1`, `tremorSpeed 2.2`, `tremor 0.25` and `SWAY_AMOUNT 0.03`, halve `LEAF_FLUTTER` and `LAWN_FLUTTER`, and export `SWAY` from `scene.ts` (design §4). Verify in `scene/motion.test.ts`: `2π / BREEZE.speed ≥ 5` and `2π / BREEZE.tremorSpeed ≥ 2.5`; the peak lawn tip (`LAWN_FLUTTER · peak wind · 1.14`) is ≤ 0.04 m; the largest `flutter` attribute across broadleaf models at levels 2–5, times peak wind and 1.14, is ≤ 0.04 m; the 1 m plant top and 5 m tree top bends from `SWAY` are ≤ 0.07 m; the existing travel, root-still and reduced-motion tests still pass; `scene/sway-shader.test.ts` still finds every `BREEZE` constant in the shader (Calm breeze: Slow wave, Small movement, Gusts still travel)

## 3. Tree structure

- [x] 3.1 Add exported `trunkSpine(style, detail, rand)` with `TRUNK_STEPS`, the `sin(πt)` bow plus per-point jitter, radii `R·(1 − t)^1.42` and `firstBranch` (design §1). Change `TreeStyle` to `height`, `spread` (m), `trunkRadius`, `start`, `rise`, `arch`, with the starting values from design §2 or the ones tuned in the mockup. Verify in `models/models.test.ts`: for every broadleaf style at levels 2–5, `radii[0] / radii[firstBranch] ≥ 1.6` and `radii.at(-2) / radii[0] < 0.2`; at least 7 pieces; the largest distance of a spine point from the base→top line is 2–15% of the height; the first and last points are the base and `base + lean · height`; across variants 0–3 the bend directions are not all within 30° of each other (Broadleaf structure: Taper, Wobble and bend, Bends vary)
- [x] 3.2 Add exported `branches(style, spine, rand)` (design §2), and rebuild `tree()`: draw the trunk pieces with the 1.17/0.95 joint bulge, draw the branches, push pieces 2–3 to `tips` and their ends to `forks`, and remove `grow()`, `SPLITS`, `TWIG_REACH` and `first`. Verify in `models/models.test.ts`: at levels 2–5, at least 4 branches, none starting below 30% of the height, consecutive angles ≥ 90° apart, 3 pieces each; at level 3, the leaf-card width-over-height averaged over variants 0–3 is larger for Phượng and Đa than for Mai, Đào and Bằng lăng; the footprint, upright, leaves-on-twigs, flutter, crown-normal, Đa aerial-root, variety and triangle-growth checks all pass; the level-1 vertex-count snapshot is unchanged; the timer tree at stages 2–3 passes the footprint check (Broadleaf structure: Spiral branches, Species keep their shape, Still fits; Trees branch and leaf out: all scenarios)
- [ ] 3.3 Replace the flared roots with jx3d-style roots from `(0, 2.5·R, 0)` out to `R·(1.9–3.6)` at 0.05 m height, radius `0.76·R → 0.022` (design §3). Verify in `models/models.test.ts`: the root-flare check (≥ 4 bearings ≥ 45° apart, bark under 0.06 m beyond 1.5·R) and the footprint and upright checks pass at levels 2–5 (Broadleaf roots and twigs: Root flare)

## 4. Bark colour

- [ ] 4.1 Give `Sink.bark()` a `raw` flag and `limb()` a trailing `streak?: Rand` that makes the bark raw with a per-column gain of 0.82–1.4 times `(0.5 + 0.5·k)`, and pass `rand` for every limb `tree()` draws (design §3). Make the pastel-band tests skip broadleaf trees from level 2 entirely (model and timer-tree variants). Verify in `models/models.test.ts`: at levels 2–5, more than half of each broadleaf tree's white-uv colours are below 45% HSL lightness, and all have hue 15°–45°; the round-wood shading and smooth-girth checks still pass; Thông, Dừa, Tre and every level-1 model stay in the 45–90% band (Pastel palette: Dark bark, Dark broadleaf bark, Every model, Level 1 stays pastel)

## 5. Integration and approval

- [ ] 5.1 Run `bun run check`, `bun run lint`, `bun run test` and `bun run test:e2e ../tests/e2e/koidorov2.spec.ts` from the repo root. Verify all pass
- [ ] 5.2 Show the user the gallery and a demo garden (Phượng, Mai, Đào, Bằng lăng, Đa over a lawn) at level 3 in the dev server, with screenshots, and tune species values, bark hexes or breeze constants within the spec's limits if asked. Verify by **the user's approval** (Trunks and breeze approved: Look approval)

## Workflow follow-up

- Archive `add-jx3d-grass-and-trees` before archiving this change, since this change's `Pastel palette` and `Broadleaf roots and twigs` build on its text.
