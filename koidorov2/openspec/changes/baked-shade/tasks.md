# Tasks

Each task starts with a failing test and ends green with a commit: `feat(koidorov2): … (spec: koidorov2/openspec/changes/baked-shade)`. Test paths are under `koidorov2/src/` unless noted. Shade scenarios are tested at Detail 3, variant 0, against the same model built with `shade` off.

## 1. Mockup (gate)

- [x] 1.1 Create an HTML artifact mockup from a throwaway spike, showing off, medium and strong shade on broadleaf trees, on the other crowns and on a plant bed, at Detail 5, plus broadleaf trees at Detail 3. Verify by the user picking a strength: **strong** (https://claude.ai/artifact/LcFDPQd61MUkePJWMoZzn8)

## 2. Build the shade

- [x] 2.1 Revert the spike edits in `models/detailed.ts` and `models/models.ts`; the patch stays in the scratchpad. Add a `shade` flag, default on, to `model()` and `tree()`, and a `bake()` step that `model()` runs on every tree and plant from level 2. Write the ground term first: the lowest `min(0.5 m, 0.6 × height)`, strength 0.35, multiplied for ids exempt from the band (`TREE_STYLES`, Thông, Scots pine) and through `deepen` for the rest. Verify in `models/models.test.ts`:
  - "Dark at the ground": every tree and plant that touches the ground;
  - "Shape unchanged": positions and index count equal with `shade` off, every tree and plant at levels 2–5;
  - the existing botanical-band tests pass, which covers "Floor kept";
  - the existing level-1 snapshot is unchanged, which covers "Level 1 untouched".
  - Done: the bake lives in `models/shade.ts`. `tree()` gets its `shade` flag in 2.4, where it is first used. The Katsura twig test reads the leaf's foot-to-tip gradient with shade off.
- [x] 2.2 Add the depth term (strength 0.4) for every tree outside `TREE_STYLES`, and for plants. Verify "Deep inside other crowns" for Thông, Scots pine, Tre, Dừa, date palm, Cabbage tree and Screw pine
- [x] 2.3 Add the bark-in-crown term (strength 0.45): bark above the lowest leaf, easing out from 30% to 90% of the crown's reach. Verify "Bark inside the crown" for every tree. Done: the birch and maple bark test moved to `shade` off here, because this term is what greys the birch
- [x] 2.4 Add the clump term in `tree()`, when `shade` is on: clump underside, creases within 1.4 clump radii, and cover under higher clumps, with strength 0.15. Verify "Clump undersides" for the twelve broadleaf trees
- [x] 2.5 Make the birch and maple bark test build with `shade` off (garden-detail MODIFIED). Keep the timer-broadleaf and Dừa fingerprint snapshots unchanged by building them with `shade` off: they guard the unshaded build, while the shade tests guard the shade. Verify the whole `models` suite passes

## 3. Checks and review

- [x] 3.1 Run `bun run check`, `bun run test`, `bun run lint` and the koidorov2 e2e suite. All must pass, except for known failures unrelated to this change, which are named in the commit
- [ ] 3.2 Take before and after screenshots of the gallery at the default level and at level 5, and of a plant bed, and add them to the mockup artifact. Verify by **the user's approval** (garden-look "Baked shade approval")
- [ ] 3.3 Delete the throwaway `koidorov2/spike/` folder. Verify that `openspec validate baked-shade --strict` passes

## Workflow follow-up

- Archive `baked-shade` and sync specs into `garden-look` and `garden-detail`.
- Next change: `veined-leaves-and-paper-ui`.
