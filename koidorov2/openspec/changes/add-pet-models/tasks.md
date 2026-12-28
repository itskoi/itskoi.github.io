# Tasks

## 1. Assets

- [x] 1.1 Download the three static GLBs from `https://mint.gg/free-3d-models/download/{corgi-dog,golden-retriever-dog,british-shorthair-cat}.glb` into a scratch dir. Inspect each with `bunx @gltf-transform/cli inspect` (meshes, triangle count, textures, bounds, which axis the nose points along). Write the per-pet `turn` and the mesh count into this task's notes. Verify: inspect output recorded, one mesh each (or note otherwise).
  - Notes: each is one unrigged mesh, Y up, ~1.9 m along z with the nose at +z (from side-view silhouettes), so all share `turn` = rotateY(π/2). Height/length: corgi 0.88 (big ears), retriever 0.84, cat 0.76. Textures: 2048 px JPEG baseColor + metallicRoughness + normal. The cat's fur is pale blue-grey, its eyes copper, its nose and ear patches pink.
- [x] 1.2 Slim each file (drop the metallicRoughness and normal textures, resize the base colour to ≤ 1024 px, `prune`) and save as `src/models/pets/{corgi,retriever,shorthair}.glb`. Write `src/models/pets/SOURCE.md` with the source URLs, the download date, the CC0 1.0 dedication, the exact commands and the resulting sizes. Verify: each file opens in `gltf-transform inspect` with one texture, and the sizes are recorded.
  - Notes: gltf-transform has no command to drop chosen textures, and `unlit` strips NORMAL. So the slimming is `resize` followed by `src/models/pets/slim.py` (stdlib-only repack). The results are 723/689/675 KB, and `gltf-transform validate` reports no errors.

## 2. Pure helpers (`src/models/pets.ts`)

- [x] 2.1 Test first in `src/models/pets.test.ts`: `normalise` on a synthetic box 1.9 m long along −z returns geometry with its x extent equal to the target length, nose at +x, min y 0 and centred on x/z. Implement `normalise`. Verify: `bun run test src/models/pets.test.ts`.
- [x] 2.2 Test first: `coatPixels(data, 'paint')` clamps a near-black and a glare texel into L 0.2 to 0.92 with hue and saturation kept. `coatPixels(data, 'black')` maps blue-grey fur texels to s ≤ 0.15 and L 0.2 to 0.32, keeps the lightness order between two fur texels, and leaves a copper texel (hue ~30°, s 0.6) at hue 15° to 45°. Implement it next to `paint()`'s band rule, reusing `BAND`. Verify: `bun run test src/models/pets.test.ts`.
- [x] 2.3 Test first: a tiny GLB JSON-chunk reader in the test reads each committed asset's POSITION min/max and index count. With the task-1.1 `turn` and the target length applied, assert each pet's length is in its spec range, it fits its `FOOTPRINT`, and it has more triangles than its draft. Verify: `bun run test src/models/pets.test.ts`.

## 3. Brushes, drafts and unlocks

- [x] 3.1 Update `src/unlocks.test.ts` first: add `'Golden retriever': 120, 'British shorthair': 122` to the table, extend the "one brush every two sessions" run to 46 entries ending at 122, and add the spec's two scenarios (118 → "2 more unlock Golden retriever"; 120 → retriever open, cat locked). Add the two brushes to `src/brushes.ts`. Verify: `bun run test src/unlocks.test.ts`.
- [x] 3.2 Test first in `src/models/models.test.ts`: the retriever and shorthair drafts exist at every level, fit their new `FOOTPRINT`s, and are coloured (retriever golden, cat dark). The retriever's draft is longer than the corgi's and the cat's shorter. The corgi's level-1 triangle count is unchanged (396). Add the two box builders and the `FOOTPRINT` entries, and make `model()` return the draft for every pet id at every level. Update the inline triangle snapshot. Verify: `bun run test src/models/models.test.ts`.
- [x] 3.3 Extend `src/scene/motion.test.ts` "keeps the corgi within 1.6 m too" to run the retriever and shorthair through `wander` with their seeds: within 1.6 m over ten minutes, facing their velocity, not in step. Verify: `bun run test src/scene/motion.test.ts`.
- [x] 3.4 Add a case to `src/scene/ground.test.ts`: a placed `shorthair` darkens the ground at its spot ("A placed cat"). Verify: `bun run test src/scene/ground.test.ts`.

## 4. Loading and drawing

- [x] 4.1 Implement `loadPet(id)` in `pets.ts`: `GLTFLoader` on the `?url` import, bake the mesh's world transform, keep position/normal/uv, `normalise`, run the base-colour image through `coatPixels` on a canvas (`black` for shorthair, `paint` otherwise) into an sRGB `CanvasTexture`, and memoise one promise per id. A unit test with a mocked loader asserts that two calls fetch once and that a failed fetch rejects without caching a resolved value. Verify: `bun run test src/models/pets.test.ts` and `bun run check`.
- [x] 4.2 In `src/scene/scene.ts`: at Detail ≥ 2, for each pet brush in the garden, call `loadPet`. On resolve, if the level is still ≥ 2 and the scene is not destroyed, swap that brush's mesh to the pet geometry and a `MeshLambertMaterial({ map, side: DoubleSide })`, then re-place the instances. On reject, keep the draft and warn once. Dispose the pet material on relevel and destroy. Verify: `bun run check`, `bun run test`, and the e2e in 5.1.
- [x] 4.3 In `src/avatars.ts`: for a pet at `DEFAULT_DETAIL ≥ 2`, await `loadPet` before queueing and draw with the pet's material. Fall back to the draft on failure. Extend `src/avatars.test.ts` so a pet request resolves to an avatar after its load promise settles, and so a pet whose load rejects still gets an avatar. Verify: `bun run test src/avatars.test.ts`.

## 5. Integration

- [x] 5.1 Add a "pets" describe to `../tests/e2e/koidorov2.spec.ts`, reusing the wild-garden setup. (a) A garden with no pets at Detail 3 makes no request for a `*.glb`. (b) A corgi, a retriever and a shorthair at Detail 3 each request their GLB with a 200, then show on the canvas and move. (c) With GLB requests aborted (`page.route`), the pets still show and move. (d) Under reduced motion the canvas is still. Verify: `bun run test:e2e tests/e2e/koidorov2.spec.ts`.
- [x] 5.2 Look at the result on the M4 in `bun run dev` at Detail 2 and 5, light and dark theme. Check the cat reads as black with copper eyes, the coats sit with the pastel garden, and each pet faces its walk. Record the frame rate with 10 pets placed in this task's notes. Verify: notes and screenshot paths recorded here.
  - Notes: checked with Playwright Chromium close-ups at Detail 1, 3 and 5, light and dark (job-scratch screenshots, not committed). All three face their heading and stand on the ground at their sizes. Detail 1 shows the drafts. The cat reads black with copper eyes. Its fur saturation cap was lowered from 0.1 to 0.04 after the first look showed a navy cast. On the M4 (ANGLE Metal), a full-grass Detail 5 garden runs at 60 fps with no pets and with 10. Dark theme looks the same on the garden itself, because only the backdrop changes.
- [x] 5.3 Run the full gate: `bun run check && bun run lint && bun run test && bun run build`. Confirm that the three GLBs appear as separate hashed files in `dist/assets` and are not inlined in the JS. Verify: commands pass and the asset listing is recorded.
  - Notes: `check` and `build` pass, and `biome check koidorov2 tests` is clean. Repo-wide `lint` fails only on the untracked `.agents/skills/brainstorming/scripts/helper.js`, which this change doesn't touch. `test`: koidorov2 passes 3035/3035. The one repo-wide failure is `src/data/portfolio.test.ts`, which checks the uncommitted `docs/resume.md` edits and isn't touched here. `dist/assets` holds `corgi-*.glb` (723 KB), `retriever-*.glb` (689 KB) and `shorthair-*.glb` (675 KB) as separate files. The JS bundle only holds their URLs.

## Workflow follow-up

- Archive the change after review (`openspec archive add-pet-models`), syncing the deltas into `garden-detail`, `garden-view` and `brush-unlocks`.
