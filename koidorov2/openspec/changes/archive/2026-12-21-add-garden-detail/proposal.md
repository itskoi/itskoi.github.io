# Proposal

## Why

The v2 garden works end to end, but its models are a first low-poly draft. Grass ground is a flat green colour, a tuft is a dozen two-triangle blades, and crowns and rocks are the coarsest solids three.js has. The target for top detail is the user's reference image: a lush garden with trees of branching trunks and thousands of small leaves, a phượng in feathery leaves and orange flowers, layered flower beds, soft shadows, and smooth curving edges where grounds meet. Machines differ a lot (the M4 holds 60 fps at 20,000 low-poly items, a GPU-less machine manages 13 fps at 2,000), so the user chooses how far toward that look the garden goes. Level 1 stays today's low-poly look. In Edit the camera can only be turned with a right-drag, which a trackpad or one-button mouse can't do easily, so the user wants a tool that makes the left button move the camera.

## What Changes

- A **Detail** slider, with levels 1 to 5, sits next to the Edit/View switch and works in both modes. It is saved on the device and comes back on the next visit. Level 1 keeps today's models and renderer exactly.
- **Trees** grow from a seeded skeleton: a trunk that splits into tapering branches, with thousands of small leaf cards clustered at the branch tips. A leaf card is a flat quad cut to a leaf shape. More detail means more splits and more leaves.
  - Phượng: feathery fern-like leaves and orange flower clusters.
  - Mai and Đào: yellow and pink blossom cards.
  - Tre: jointed canes with narrow leaves.
  - The growing tree beside the timer follows the same level.
- **Plants** use cards too: curved blades with plume cards for the grasses, allium heads made of florets, and coneflowers with petal rings and leaves. Rocks, the lantern, the bench and the corgi get rounder and finer.
- **Grass field:** from level 2 up, Grass ground grows real 3D blades that sway in the breeze. More detail means a denser field. Blades come from the ground cells and a fixed seed, so they don't move when you paint nearby.
- **Ground:** from level 3, borders between grounds are drawn as smooth curves instead of squares, and the ground darkens a little under plants and trees. Painting still works on whole cells.
- **Shadows:** from level 4, the sun casts soft shadows, with leaf-shaped gaps under trees.
- A **Move** tool in the brush bar's Tools group. While it is picked in Edit, a left-drag or one-finger drag moves the camera and nothing is painted. With any other brush, the left button paints as it does today, and right-drag and two fingers still turn the camera.
- The look is proven first: a level-5 spike is compared with the reference image and approved by the user before the rest is built.
- A performance check on a dense demo garden sets the default level and a floor of 30 fps for level 5 (changed 2026-12-21, see Changes).
- Out of scope, for later changes: a dark scene background, new flower species and brushes, and raised soil beds.

## Capabilities

### New Capabilities
- `garden-detail`: the user-chosen detail level and everything it changes: model detail, branching trees with leaves, card-built plants, the grass field, smooth ground edges, ground shade, shadows, and the level-5 look.

### Modified Capabilities
- `garden-painting`: a new garden starts as all grass, and the eraser returns ground to grass (added 2026-12-21, see Changes).
- `brush-unlocks`: Move joins the starter brushes at 0 (added 2026-12-21, see Changes).
- `garden-view`: the Camera requirement gains the Move tool. With it, a left-drag or one-finger drag in Edit moves the camera.

## Impact

- `src/models/models.ts`: every builder takes a detail level. `model(id, detail)` and `treeModel(species, stage, detail)` replace the fixed models. There are new tree skeleton and card builders.
- New `src/models/leaves.ts`: draws the leaf, frond, blossom, floret and plume shapes into one canvas texture at runtime. No image files.
- `src/scene/scene.ts`:
  - `SceneState` gains `detail`.
  - Geometries and materials are swapped when the level changes.
  - The ground becomes a smooth texture at 8 px per cell, drawn from the same 64×64 grid.
  - New grass-field mesh.
  - Shadows and tone mapping are switched by level.
  - Controls map the left button to rotate when the Move tool is picked, and the Move tool never starts a stroke.
- New pure modules with tests: `src/scene/grass-field.ts` (blade placement) and `src/scene/ground.ts` (smooth ground and shade).
- `src/brushes.ts` adds the `move` tool brush. `src/App.tsx` adds the detail state and the slider, saved under the new localStorage key `koidorov2.detail`, and updates the hint. `src/GardenView.tsx` and `src/GrowingTree.tsx` pass the level through.
- Tests: `models.test.ts`, the new `grass-field.test.ts`, `ground.test.ts`, `leaves.test.ts`, `detail.test.ts`, `App.test.tsx`, `BrushBar.test.tsx`, and `../tests/e2e/koidorov2.spec.ts`.
- No new dependencies. The saved garden format and v1 `/pomo/` are unchanged.

## Changes

### 2026-12-21: grass is the default ground

At the user's request during implementation, a new garden starts as all grass instead of bare soil, and the eraser returns ground to grass. Gardens already saved keep their ground as it is, so nothing anyone painted changes.

Because erased ground is now grass, the grass-field scenario "Erasing grass" became "Paving over grass": painting Path over Grass cells removes their blades.

The Move tool is a brush in the Tools group, so it joins the starter table in `brush-unlocks` and unlocks at 0.

Measurement showed that a full garden at the item cap holds 60 fps only at level 1, so the old rule would have made the low-poly draft the default. A real garden grows one session at a time and rarely nears the cap, so with the user's agreement the default is now judged on the demo garden. The full garden still has to run at 60 fps at level 1.
