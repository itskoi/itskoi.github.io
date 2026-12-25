# Tasks

Each task starts with a failing test and ends green with a commit: `feat(koidorov2): … (spec: koidorov2/openspec/changes/add-garden-trees)`. Test paths are under `koidorov2/src/` unless noted.

## 1. Mockup (gate)

- [x] 1.1 Publish an HTML artifact mockup with real renders from a throwaway spike of design §3–7: the four new leaves on the leaf sheet, and all eleven garden trees at Detail 3 and 5, side by side, close up and from the side, with Thông and Dừa beside Scots pine and the date palm for comparison. Verify by **getting the user's approval before any later task starts**, with style values tuned there if asked. *Approved 2026-12-25: Thông design A, Scots pine design B; spike saved as a patch for reference, rebuilt test-first below*

## 2. Leaves

- [ ] 2.1 In `models/leaves.ts`, add `heart`, `trifoliate`, `toothed`, `pinnate` and `needles` as pure sprig layouts drawn through `outline()`, and grow `ATLAS` to 1024×1536 (design §4). Verify in `models/leaves.test.ts`:
  - every shape stays inside the atlas and no two overlap;
  - the heart outline is 0.85–1.2 times as long as wide, with a notch at its base;
  - each three-part leaf has three leaflets from one point;
  - the toothed outline is 1.3–1.9 times as long as wide, with at least 8 teeth per side;
  - each row leaf has at least 11 leaflets, in pairs plus one at the tip;
  - the needle twig has at least 20 needles along a stalk;
  - every blade is at least 6 px wide.

  (Garden tree leaves, bark and flowers: Leaf outlines)

## 3. Models

- [ ] 3.1 Add optional `stems`, `forkAt`, `tilt`, `straight` and `barkTop` to `TreeStyle`, and grow forked or several stems in `tree()` from their own random stream (design §3). Without them, `tree()` must take today's path. Verify in `models/models.test.ts`:
  - the five timer broadleaf trees' geometry is byte-identical to before for Detail 2–5, variants 0–3 (snapshot of position-array hashes taken before the change);
  - a style with `stems: [3, 3]` has at least three separate stems leaving the ground; with `forkAt` added, one trunk forks below that height;
  - a style with `straight: 0.2` has its trunk top within 0.35 m of straight above its foot.
- [ ] 3.2 Add the seven broadleaf garden styles to `TREE_STYLES` with the mockup's values (design §3), and route them in `model()`. Verify in `models/models.test.ts`, at Detail 2–5, variants 0–3:
  - the existing broadleaf checks (clumps, leafy edge, ball normals, twigs, roots, flutter, triangle growth) pass for all twelve styles;
  - trunk forms: Snowy mespilus and Persian ironwood have at least three stems; Paperbark maple and Crab apple fork into at least two limbs below 1 m; birch, Katsura tree and Rowan have a trunk top within 0.35 m of straight; the four many-stemmed trees' stem count or fork height differs across their four shapes;
  - birch bark is mostly lightness ≥ 0.75, and maple bark mostly hue 5–25° with saturation ≥ 0.4;
  - at Detail 5, white flower cards on Snowy mespilus and Rowan, and pink ones on Crab apple.

  (Garden broadleaf trees grow clump crowns: Clumps, On twigs, Trunk forms, Trunk forms vary; Garden tree leaves, bark and flowers: Bark, Flowers)
- [ ] 3.3 Add `conifer()` with Thông's and Scots pine's styles (design §5), route `thong` to it, and delete `pine()`. Rewrite Thông's tests that describe the old shape (its `narrow` leaf, its leaf-count snapshot) to the new spec. Verify in `models/models.test.ts`, at Detail 2–5, variants 0–3, for Thông and Scots pine:
  - the trunk top is within 0.2 m of straight above its foot;
  - no needle card lies below 20% of Thông's height or 40% of Scots pine's;
  - each shelf from `pad()` rises less than 0.4 times its spread;
  - Thông's needles reach furthest in its lower half, and in its top 25% at most 0.85 times as far;
  - Scots pine's needles in its top 25% reach at least 0.8 times as far as its furthest;
  - at Detail 3, Scots pine's bark above 60% of its height is mostly hue 15–35°, and darker below 30%;
  - Thông still varies across its four shapes and stays inside its footprint.

  (Pines grow layered needle shelves: all scenarios; Trees branch and leaf out: Species at level 5, New trees vary too)
- [ ] 3.4 Give `palm()` a style with Dừa's values as the default, and add the date palm's (design §6). Verify in `models/models.test.ts`:
  - Dừa's geometry is byte-identical to before at Detail 2–5;
  - at Detail 3, the date palm's trunk is at least 1.5 times as thick as Dừa's at the foot, and its top within 0.15 m of straight above its foot;
  - it has at least 24 green fronds, and every green leaflet card lies within 1.5 m above or below the trunk top.

  (Canary Island date palm: all scenarios)
- [ ] 3.5 Add `rosette()` with Cabbage tree's and Screw pine's styles (design §7). Verify in `models/models.test.ts`:
  - at Detail 3, each trunk forks into at least three branch tips, each tip carrying a tuft of leaves at least 0.5 m long that start within 0.1 m of it;
  - at Detail 3–5, Cabbage tree has brown leaves below each green tuft;
  - at Detail 2–5, Screw pine has at least four roots reaching the ground at least 0.3 m from the trunk's foot.

  (Rosette trees: all scenarios)

## 4. Brushes

- [ ] 4.1 Make `species` optional on tree brushes, and add the eleven garden-tree brushes after Đa with their unlock counts, level-1 drafts, footprints and four variants (design §1, §2, §8). Verify:
  - in `models/models.test.ts`, the generic checks now cover them: coloured, upright and inside the footprint at Detail 1–5, four different shapes, more leaves per level; every garden tree is 2.5–5 m tall at Detail 3, Scots pine the tallest and Snowy mespilus the shortest; the timer trees' level-1 snapshot is unchanged;
  - in `unlocks.test.ts`, at 60 the first four garden trees are unlocked and the next unlock is Katsura tree in 2; at 52 the next is Snowy mespilus in 2; at 74 every brush is unlocked;
  - in `BrushBar.test.tsx`, the garden trees sit in the Trees group after Đa.

  (Garden trees at every level: all scenarios; Garden tree milestones: all scenarios)

  Note: the spike's uncommitted edits to `models/leaves.ts`, `detailed.ts` and `models.ts` are reverted before 2.1 (kept as a patch for reference), and the throwaway `spike/` page is deleted once 5.2 is approved.
- [ ] 4.2 Make the timer's tree picker skip tree brushes without a species. Verify in `App.test.tsx`: with unlock-all, exactly the eight timer trees are offered; the timer's species list in `../src/pomo/session.ts` is unchanged (Picking a tree: Garden trees not offered, Locked trees not offered)
- [ ] 4.3 Lay out all nineteen trees in the gallery. Verify in `gallery/layout.test.ts` that no footprints overlap, every item lies inside the ground and trees keep brush-list order, and in `../tests/e2e/koidorov2.spec.ts` that the gallery labels all eleven garden trees (Grouped layout: Nineteen trees, No overlap)

## 5. Integration and approval

- [ ] 5.1 Run `bun run check`, `bun run lint`, `bun run test` and `bun run test:e2e ../tests/e2e/koidorov2.spec.ts` from the repo root, and verify they all pass
- [ ] 5.2 Show the user the gallery with all nineteen trees (Thông included) at the default level and at level 5, wide and close up, with screenshots. Tune style values within the spec's limits if asked. Verify by **the user's approval** (Garden trees approved: Review)

## Workflow follow-up

- Archive the change once 5.2 is approved, and verify `brush-unlocks`, `focus-timer`, `model-gallery` and `garden-detail` carry the new and modified requirements.
- Then `baked-shade` and `veined-leaves-and-paper-ui`.
