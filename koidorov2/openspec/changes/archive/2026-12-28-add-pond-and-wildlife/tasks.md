# Tasks

## 1. Mockup gate

- [x] 1.1 Build an HTML artifact mockup from a throwaway spike in `koidorov2/spike/`: the pond, the new animals in motion and at rest, at Detail 3 and 5. Verify by **getting the user's approval before any later task starts**. Approved 2026-12-28 (https://claude.ai/artifact/FqCR74muQbztkf6ZCkpsYq), on the second version:
  - The first version's flat, blocky look was rejected everywhere.
  - The user then kept the pond, the songbirds and the butterflies as shown (life-size), and dropped the worn path, the wooden decorations, the reworked corgi and the cat.

## 2. Brushes and milestones

- [x] 2.1 Add the Songbird (116) and Butterfly (118) brushes with colours, footprints and level-1 drafts. Verify:
  - in `unlocks.test.ts`: "Songbird after the tropical bed", "Butterfly last", and the updated "Everything unlocked" at 118 (`nextUnlock(118)` is null);
  - in `App.test.tsx`: "says when everything is unlocked" at 118;
  - in `models/models.test.ts`: the existing every-painted-brush checks (coloured, upright, inside its footprint) pass for both at level 1.

## 3. Songbird and butterfly models

- [x] 3.1 Add soft-shaded parts with position-based colours to `models.ts`, plus `rig(id, detail)` (named joints with pivots), and make `model(id, detail)` merge a rig's joints in their rest pose. Verify in `models/models.test.ts`:
  - a rig's joints merged equal `model()`;
  - solid parts point at the atlas's `white` cell from level 2;
  - existing models are unchanged: their triangle-count snapshot still passes.
- [x] 3.2 Build the songbird rig at levels 1 to 5. Verify in `models/models.test.ts`: "Robin size and colours", separate head, wing and leg joints, and the existing every-model and triangles-never-fall checks.
- [x] 3.3 Build the butterfly rig at levels 1 to 5, and the four painted wing textures with wing-space uvs. Verify in `models/models.test.ts`: "Wingspan" and the every-model checks. Verify in a new `models/wings.test.ts` that:
  - "Four kinds" appear over 200 seeds;
  - each kind's texture is opaque inside its wing outline and clear outside it, using a recording `ctx` proxy as the leaf tests do.

## 4. Movement and drawing

- [x] 4.1 Add `behave(id, seed, t, reduced)` for the songbird and butterfly, keeping `wander` for the corgi. Verify in `scene/motion.test.ts`:
  - "A long watch": within 1.6 m over ten minutes for 50 seeds of each, and for the corgi;
  - no jump between samples 1/60 s apart, including across the start and end of a flight;
  - different seeds out of step;
  - reduced motion returns the resting pose at the placed spot;
  - "Painting nearby": `behave` takes only seed and time.
- [x] 4.2 Add the songbird's hops, pecks and flights, and the butterfly's height, beats and glides. Verify in `scene/motion.test.ts`:
  - "On the ground": height at most 10 cm, wings folded, when not flying;
  - "A flight": at least one flight a minute, wings flapping, landing again, never above 1.5 m;
  - "In the air": 0.3 to 1.2 m, wing angle changes over a quarter second.
- [x] 4.3 Draw both as one instanced mesh per (brush, joint) in `scene.ts`, posed each frame from `behave`, with a painted-wing material per butterfly kind. Skip their ground shade in `groundPixels`. Verify:
  - in `scene/ground.test.ts`: "A placed songbird" (texture identical with and without it, at Detail 3), while a corgi still darkens the ground;
  - in `tests/e2e/koidorov2.spec.ts`: a placed songbird and butterfly show on the canvas; two screenshots 1 s apart differ near them; with reduced motion emulated they do not.

## 5. Pond

- [x] 5.1 Add the per-cell distance field to `ground.ts`, measured to the nearest painted cell of another ground, with bare cells not counted as sources. Verify in `scene/ground.test.ts`: distances for a 4 × 4 pond in grass (0.5 at its edge cells, 1.5 in the middle), and no source from bare cells.
- [x] 5.2 Paint the bank band and depth tone on Water from level 3. Verify in `scene/ground.test.ts`:
  - "Bank and depth": dark earth, then olive, then a darker teal middle;
  - no bank against bare cells;
  - "Level 2": flat blue;
  - the existing ground tests still pass.
- [x] 5.3 Add the pond overlay over Water cells from level 3, on the shared time uniform, faded at the bank. Verify in `tests/e2e/koidorov2.spec.ts`:
  - "Moving water": a patch of pond differs 1 s apart;
  - "Reduced motion": no difference;
  - at Detail 2 there is no overlay (`canvas.dataset.pond` is 0, set like `dataset.stones`).
- [x] 5.4 Add `scene/pond.ts` for pads, water lilies, pebbles and bank clumps, and draw them with the bank clumps swaying. Verify in `scene/pond.test.ts`:
  - "Open water": pads only on cells whose eight neighbours are water, some with flowers;
  - "A pond's edge": pebbles and clumps only on edge cells, with some edge left open;
  - "Stable pads": painting Water elsewhere keeps existing rows;
  - none below level 3.

## 6. Checks and approval

- [x] 6.1 Run `bun run check`, `bun run test`, `bun run lint` and the koidorov2 e2e suite. All must pass, except known failures unrelated to this change, which are named in the commit. Measure the demo garden with a pond and ten of each new animal on the M4 at levels 3 to 5, as in `add-tropical-plants`, and record it in `design.md` (garden-detail: Smooth at the default level).
- [x] 6.2 Take screenshots of the pond at Detail 3 and 5, a songbird hopping and in flight, each butterfly kind, and the Animals tab. Verify by **the user's approval**. Approved 2026-12-28 (https://claude.ai/artifact/NruRMhkizuTDmGnfKHGcHq).
- [x] 6.3 Delete the throwaway spike in `koidorov2/spike/`. Verify that no spike files remain (`git status`) and that `openspec validate add-pond-and-wildlife --strict` passes.

## Workflow follow-up

- Archive the change after the user approves the built look.
