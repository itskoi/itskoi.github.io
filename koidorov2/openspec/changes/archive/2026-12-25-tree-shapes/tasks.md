# Tasks

Each task starts with a failing test and ends green with a commit: `feat(koidorov2): … (spec: koidorov2/openspec/changes/tree-shapes)`. Test paths are under `koidorov2/src/` unless noted.

## 0. Before starting

- [x] 0.1 Confirm `paper-and-neutral-light` is approved and archived. Verify with `openspec list`: it no longer shows as active, and `openspec validate tree-shapes --strict` passes

## 1. Mockup (gate)

- [x] 1.1 Publish an HTML artifact mockup with two parts. First, the seven new sprigs (feather, oval, lance, oblong, ficus, bamboo, palmlet) drawn by the draft layout and outline functions, beside today's `spray` and `frond`. Second, before-and-after screenshots from a throwaway spike of design §1–4, 6 and 7: the five broadleaf trees, Tre and Dừa at Detail 3 and 5, wide, close up and from the side. Verify by **getting the user's approval before any later task starts**, with species values tuned there if asked

## 2. One leaf per species

- [x] 2.1 In `models/leaves.ts`, grow `ATLAS` to 1024×1024. Replace `spray` with `feather`, `oval`, `lance`, `oblong`, `ficus`, `bamboo` and `palmlet`, each a pure layout of blades drawn through a pure `outline()` (design §5). Verify in `models/leaves.test.ts`:
  - every shape stays inside the atlas and no two overlap;
  - `feather` lays out at least 80 leaflets;
  - the `oval` outline is 1.8–2.6 times as long as wide, with at least 12 teeth per side;
  - `lance` is at least 4 times as long as wide;
  - `oblong` is 2–2.8 times as long as wide, and its leaf is the largest share of its cell of the five;
  - `ficus` is 1.4–2 times as long as wide, with its width falling to under 30% of its maximum over its last tenth;
  - `bamboo` is a twig of at least 5 blades, each at least 7 times as long as wide and within 0.7 rad of the twig;
  - `palmlet` has at least 9 leaflets, each at least 8 times as long as wide, all at the same lean;
  - every blade is at least 6 px wide at its widest.

  (Each species has its own leaf: Leaf outlines; Tre grows as an arching clump: Bamboo leaf; Dừa has full, tiered fronds: Palm leaflets)
- [x] 2.2 Set `TREE_STYLES[*].leaf` to each species' shape, and make `tree()` use `style.leaf` at every level, removing the `spray` switch. Verify in `models/models.test.ts`:
  - at Detail 2 and 5, each broadleaf species' leaf cards all use its own shape, and the five shapes differ;
  - the per-species shape test lists the new shapes;
  - the fern still uses `frond` (Dừa uses `narrow` today, and `palmlet` after 3.5);
  - the level-1 vertex-count snapshot is unchanged.

  (Each species has its own leaf: Shapes differ)

## 3. Clumps and crowns

- [x] 3.1 Add `clump`, `squash` and an optional `peak` to `TreeStyle`, with the starting values from design §4. Shift the branch-length curve by `peak`, and add exported `crownClumps()` (design §1). At level 2, place cards on clump shells at depth 0.6–1, with the new normal blend (design §3). Verify in `models/models.test.ts`:
  - at Detail 2, every leaf and blossom card centre lies within 1.2 radii of its own clump's centre;
  - with `peak` 0.38, the branch lengths equal today's for the same seed.

  (Leaves gather in clumps: Cards stay in their clump)
- [x] 3.2 From level 3, aim each twig at a point on its branch's clump shell at depth 0.75–1, and have cards choose end nodes twice as often as mid nodes (design §2). Verify in `models/models.test.ts`, at Detail 3–5:
  - every card centre lies within 1.2 clump radii of its clump's centre;
  - at least 70% of leaf cards lie in the outer half of the radius;
  - at least 90% of leaf-card normals point away from their clump's centre;
  - the existing "Leaves on twigs", crown-normal, flutter and triangle-growth checks pass.

  (Leaves gather in clumps: all scenarios)
- [x] 3.3 Tune `clump`, `squash`, `peak`, `rise`, `spread` and `height` per species within the mockup's approved look. Verify in `models/models.test.ts`, at Detail 3, averaged over variants 0–3:
  - leaf-extent width over height is ≥ 2.0 for Phượng, ≥ 1.5 for Đa, ≤ 1.0 for Bằng lăng, and 1.0–1.6 for Mai and Đào;
  - Phượng's top-20% band spans ≥ 60% of its width;
  - Đào is wider in its upper half than in its lower half;
  - Mai's mean clump radius is the smallest of the five;
  - the footprint, upright, variety and "Species keep their shape" checks pass at levels 2–5, and the timer tree passes the footprint check.

  (Each species has its own crown shape: all scenarios)

## 3b. Tre and Dừa

- [x] 3.4 Rebuild `bamboo()` from level 2 as design §6, and grow `FOOTPRINT.tre` to radius 2.7 m. Verify in `models/models.test.ts`, at Detail 2–5, variants 0–3:
  - every cane's foot lies within 0.35 m of the centre and its tip at least 0.8 m further out;
  - at Detail 3, at least 90% of leaf cards have their base above a third of the height, within 0.05 m of bark;
  - every leaf card uses `bamboo`;
  - the footprint check passes, and the level-1 snapshot is unchanged.

  (Tre grows as an arching clump: all scenarios)
- [x] 3.5 Rebuild the fronds of `palm()` from level 2 as design §7. Verify in `models/models.test.ts`, at Detail 3:
  - at least 190 `palmlet` cards, as many on each side of every frond;
  - some green leaflet card reaching at least 0.3 m above the trunk top (the approved fronds reach 0.32–0.42 m; 0.5 m was never measured), and some centred at least 1 m below it;
  - at least two brown fronds, all their cards below the trunk top;
  - the existing Dừa trunk-curve check, the footprint check at levels 2–5 and the level-1 snapshot pass.

  (Dừa has full, tiered fronds: Leaflets on both sides, Tiers, Dead fronds)

## 4. Integration and approval

- [x] 4.1 Run `bun run check`, `bun run lint`, `bun run test` and `bun run test:e2e ../tests/e2e/koidorov2.spec.ts` from the repo root, and verify they all pass (2026-12-25: check, all 1233 koidorov2 unit tests and 29 e2e tests pass, and Biome is clean on koidorov2 and tests apart from one older warning in `styles.css`. Outside this change: repo-wide lint fails in the untracked `.agents/` folder, `src/data/portfolio.test.ts` fails against uncommitted resume edits, and `src/pomo/Garden.test.tsx` failed once in the full run but passes alone)
- [x] 4.2 Show the user the gallery and a garden with each broadleaf species, Tre and Dừa, at the default level and at level 5, wide and close up, with screenshots. Tune species values within the spec's limits if asked. Verify by **the user's approval** (Tree shapes approved: Review)

## Workflow follow-up

- Archive the change once 4.2 is approved, and verify `openspec/specs/garden-detail/spec.md` has the six new requirements.
- The next changes are `baked-shade` (now darkening per clump as well as per crown) and `veined-leaves-and-paper-ui` (veins and per-species greens for tree leaves too).
