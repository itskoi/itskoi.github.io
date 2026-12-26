# Proposal

## Why

Third of the four look-only changes toward dreamscape.garden (after `paper-and-neutral-light` and `tree-shapes`). In dreamscape, plants and trees darken where light can't reach: the inside and underside of a crown, the bark under it, and the base of every plant where it meets the soil. Here, a crown is lit almost evenly, and plants look set on the ground rather than growing out of it. The mockup (https://claude.ai/artifact/LcFDPQd61MUkePJWMoZzn8) compared off, medium and strong shade, and the strong setting was picked.

## What Changes

- From level 2, every tree and plant model gets shade baked into its vertex colours when it is built:
  - **Inside each leaf clump:** cards on a clump's underside, in the creases where clumps meet, and under higher clumps are darker.
  - **Near the ground:** every model darkens over its lowest ~0.5 m (or its lowest 60%, for anything shorter).
  - **Bark under the crown:** bark is darker under the crown, most of all near the trunk's middle.
  - **Other crowns** (pines, palms, Tre, rosettes) and plants: leaves deep inside the model are darker than those on its outside.
- The bake uses the strong values: clump 0.15, ground 0.35, under-crown 0.45, depth 0.4.
- Shade never pushes a colour that must stay in the botanical band below 20% lightness. Those parts darken toward the floor, not past it. Exempt parts (broadleaf leaves, blossoms and bark, pine bark) may go darker, as their jx3d colours already do.
- Level 1 is unchanged. Rocks, water and grounds are unchanged. No new render pass and no per-frame cost. Card and triangle counts are unchanged.
- The fingerprint tests for timer broadleaf trees and Dừa are re-recorded: their colours change on purpose, but their positions must not.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `garden-look`: adds the "Baked shade" requirement and its approval review.

## Impact

- `koidorov2/src/models/detailed.ts`: the clump term in `tree()` and a new `bake()` step.
- `koidorov2/src/models/models.ts`: `model()` bakes trees and plants from level 2. The growing timer tree gets shade too, because it builds through `model()`.
- `koidorov2/src/models/models.test.ts`: new shade tests and re-recorded fingerprints.
- No change to `/pomo/`, to the scene, to saved state or to dependencies. The throwaway `koidorov2/spike/` page is removed at the end.
