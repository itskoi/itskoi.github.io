# Design

## Context

- Every model today is built in code. `model(id, detail)` is synchronous and returns one `BufferGeometry` coloured with vertex colours, and the scene, the avatars and the tests all call it.
- Animals that are not rigs (only `corgi` today) are drawn as an `InstancedMesh` per brush. `tick()` moves each instance with `wander(seed, t, reduced)`. Songbird and butterfly are rigs (`animals.ts`) and are not touched here.
- At Detail 1 the scene uses a vertex-colour `MeshLambertMaterial`. From Detail 2 it uses the leaf-atlas material with `alphaTest`. A textured GLB fits neither, so pets need their own material.
- Every drawn colour goes through `paint()` (palette band, HSL L 0.2 to 0.92). A GLB texture skips that path unless it is processed.
- The Mint.gg downloads are static (unrigged) GLBs of about 20k triangles, one mesh, one material, with baseColor, metallicRoughness and normal textures. Each is 2 to 2.5 MB and normalised to about 1.9 m on its longest side. The rigged versions are limited to one free file per visitor, so they are out of scope.
- `openspec` allows edits only under `koidorov2/`, so the assets cannot go in `../public/`.

## Goals / Non-Goals

**Goals:**
- Three pets drawn from the source GLBs from Detail 2. The level-1 drafts stay synchronous, so every current caller of `model()` keeps working.
- Keep pet textures inside the palette band, with the cat recoloured to black at load.
- Fetch the models lazily, and fall back to the draft so a pet is never invisible.

**Non-Goals:**
- Walk cycles, skeletal animation and the rigged GLBs.
- Per-level LOD of the GLB (the same mesh at levels 2 to 5). The spec's "at least as many triangles" rule holds because the counts are equal.
- Shadows cast by pets (animals do not cast today).
- Compression that needs a runtime decoder (Draco, meshopt, KTX2).

## Decisions

### 1. Assets live in `src/models/pets/` and are imported with `?url`
`corgi.glb`, `retriever.glb` and `shorthair.glb` sit next to `pets.ts`, with a `SOURCE.md` that gives each file's Mint.gg URL, the download date and the CC0 1.0 dedication. `import url from './pets/corgi.glb?url'` gives Vite a hashed asset that is fetched on demand.
*Alternatives:* `../public/` is outside the allowed edit root and would not be hashed. Inlining as base64 would add about 7 MB to the main bundle.

### 2. Slim once at download, with no new dependency
Each file goes through `bunx @gltf-transform/cli` once. The steps drop the metallicRoughness and normal textures (Lambert with the pastel look uses neither), resize the base colour to at most 1024 px, and `prune`. The commands are recorded in `SOURCE.md` so the step can be repeated. Geometry stays at about 20k triangles.
*Alternatives:* Decimating the mesh was considered, but 20k × a handful of pets is small next to the lawn's instanced blades, so it is deferred until it is measured. Adding gltf-transform to `package.json` was rejected because a one-off step needs no dependency.

### 3. `pets.ts`: load, normalise and recolour, then cache one promise per pet
```
PET_IDS = ['corgi', 'retriever', 'shorthair']
loadPet(id): Promise<{ geometry: BufferGeometry; texture: Texture }>   // memoised
normalise(geometry, { length, turn }): BufferGeometry                  // pure
coatPixels(data: Uint8ClampedArray, coat: 'paint' | 'black'): void      // pure
```
- **normalise:** rotate by a per-pet `turn` so the nose points at +x (found once from the file and kept as a constant), scale uniformly so the x extent equals the pet's target length (corgi 0.75, retriever 1.1, cat 0.55 m), recentre on x/z and set min y to 0. This is a pure function of the geometry and is unit-tested on a synthetic box.
- **coatPixels:** runs once per texture at load (draw the image to a canvas, `getImageData`, transform, wrap the result in a `CanvasTexture` with `SRGBColorSpace`). `paint` clamps each texel's lightness into the band, the same rule `paint()` applies to authored colours. `black` keeps saturated copper texels (hue 15° to 45°, s > 0.35, the eyes) and maps every other texel to s ≤ 0.1 with L = 0.2 + 0.12 × its original L. The fur's shading survives as a range within 0.2 to 0.32. It is pure and unit-tested on hand-made pixel arrays.
- The GLB's mesh is taken from the first `Mesh` in the parsed scene, with its world transform baked into the geometry. Only `position`, `normal` and `uv` are kept.
*Alternatives:* Recolouring offline (committing a black-cat texture) would put tuned colour outside `palette.ts`, the "one place to tune the look". Converting the texture to vertex colours would lose the fur detail.

### 4. `model()` stays synchronous and returns the draft for pets
`model('corgi' | 'retriever' | 'shorthair', detail)` returns the level-1 draft at every level. This is the corgi's existing box builder, plus two new builders in the same style. The source model reaches the screen only through `loadPet`. So the existing model tests, `FOOTPRINT` checks and avatar framing keep a synchronous path, and the fallback is the same code.
`FOOTPRINT` gains `retriever: { radius: 0.65, height: 0.85 }` and `shorthair: { radius: 0.35, height: 0.4 }`. Corgi stays `{ 0.6, 0.6 }`, and the GLB is scaled to fit inside it.

### 5. The scene swaps draft for model per pet brush
In `setDetail`, for each pet brush present at Detail ≥ 2, the scene calls `loadPet(id)`. When the promise resolves, if the level is still ≥ 2 and the scene is not destroyed, it replaces that brush's `InstancedMesh` geometry and material with the pet's geometry and a `MeshLambertMaterial({ map, side: DoubleSide })`, then re-places the instances. On rejection it keeps the draft and logs once. Instance colour stays white. Wandering is unchanged: `tick()` already moves every non-rig animal by `wander`. A garden with no pets never calls `loadPet` ("No pets, no fetch").
*Alternative:* Hiding the pet until loaded was rejected, because the spec says a pet is never invisible.

### 6. Avatars wait for the model
`hasAvatar` is unchanged. For a pet at `DEFAULT_DETAIL ≥ 2`, the avatar request awaits `loadPet(id)` before it joins the one-per-frame queue, and draws the mesh with the pet's own material instead of the studio leaf material. On failure it draws the draft. The queue itself stays synchronous.

### 7. Brushes and unlocks
`{ id: 'retriever', name: 'Golden retriever', kind: 'animal', at: 120, color: '#d9a55b' }` and `{ id: 'shorthair', name: 'British shorthair', kind: 'animal', at: 122, color: '#3b3a3c' }` are appended after Butterfly. Ground shade needs no code: `ground.ts` already shades every non-rig item by `FOOTPRINT`.

## Risks / Trade-offs

- [Mint.gg files differ from the page (orientation, scale, several meshes)] → `normalise` handles any orientation through `turn` and any scale. The loader merges all meshes if there is more than one. Download and inspect the files in task 1 before writing constants.
- [The cat page contradicts itself about rigging] → Irrelevant, because only the static GLB is used.
- [6+ MB of assets if slimming saves less than expected] → Lazy loading means only users who place pets pay for it. Record the actual sizes in `SOURCE.md`.
- [jsdom cannot decode the GLB's images] → Unit tests cover the pure `normalise` and `coatPixels` on synthetic data. Asset facts (length, triangle count) are read from the GLB's JSON chunk (POSITION accessor min/max and index count) with a small header parser in the test. The real load, swap and fetch behaviour are covered in Playwright.
- [Realistic textures may clash with the pastel garden] → The band clamp limits contrast. If it still clashes, the next lever is a saturation pull in `coatPixels`, a one-line change to tune at review on the M4.
- [Async swap racing a level change or destroy] → The resolution handler checks the current level and a `destroyed` flag before touching meshes.

## Migration Plan

Additive. Saved gardens keep working because the `corgi` id is unchanged and the new ids only add to the brush list. To roll back, revert the commit. Note that `garden-store` rejects a whole save when any item has an unknown brush id (`isRow` → `isBrushId`). After a rollback, a device that has placed a retriever or cat would load an empty garden. This is the same as any brush added before, so no shim is added (constitution: no backwards-compat shims). Avoid rolling back once the change is live, or ship a forward fix instead.

## Changes (2026-12-28, during implementation)

- **Draft at Detail 2 and up:** this is the existing soft-box build (`model(id, d)` is unchanged), not the literal level-1 mesh. The leaf-atlas material used from level 2 needs that build's uv and flutter attributes. The draft is the same shape, bevelled from level 3 as the corgi always was.
- **Footprints:** set from the real files. The corgi's ears make it 0.88 as tall as it is long, so the corgi footprint height goes from 0.6 to 0.7. The retriever is `{ 0.7, 0.95 }` (its draft's head reaches 0.68 m out) and the shorthair `{ 0.35, 0.45 }`.
- **One turn for all three:** every file has its nose at +z, so `normalise` takes only the length.
- **Slimming:** `gltf-transform unlit` drops NORMAL, and there is no CLI command that drops chosen textures. So slimming is `resize` plus the stdlib `src/models/pets/slim.py`, recorded in `SOURCE.md`.
- **Black coat:** the saturation cap is 0.04, not 0.1. At 0.1 the fur read navy under the white lights.
