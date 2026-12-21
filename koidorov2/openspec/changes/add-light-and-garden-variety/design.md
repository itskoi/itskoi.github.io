# Design

## Context

- Light: `src/palette.ts` holds `HEMI_INTENSITY = 1.6` and `SUN_INTENSITY = 1.4`. `scene.ts` and `GrowingTree.tsx` each build a hemisphere light and a sun from them once. The ambient is stronger than the sun, which is why forms look flat.
- Bark: from level 2, `limb()` in `src/models/detailed.ts` builds an open `CylinderGeometry` and passes it to `Sink.solid()`. `solid()` makes the geometry non-indexed and recomputes normals, so every face is flat. It also gives every vertex one colour, which `pastel()` lifts into the 52–88% band. That is the "solid colour" look. Level 1 uses `build()` in `models.ts` and is a separate path.
- Detail preference: `src/detail.ts` (`loadDetail`/`saveDetail`, key `koidorov2.detail`) plus `src/DetailSlider.tsx`, used by `App.tsx` and `gallery/Gallery.tsx`. `SceneState.detail` drives `createGardenScene().update()`.
- Trees: tree brushes carry a v1 `Species`. v1's `SPECIES_IDS` already includes `da`, `banglang`, `thong` and `dua`, so the new trees need no change in `/pomo/`. `TREE_STYLES` (Phượng, Mai, Đào) drives the branching `tree()`; Tre has its own `bamboo()`. `variants()` lists which ids get four shapes.
- Grounds: `GROUNDS` is a stored index (0–3) per cell. `garden-store` rejects any byte `>= GROUNDS.length`, so appending grounds keeps old saves valid. `ground.ts` has one `COLORS` entry and one `RICH` entry per ground. The Grass blade field (`grass-field.ts` + `paintField` in `scene.ts`) is the pattern for "3D things per ground cell".
- Leaf atlas (`leaves.ts`) is full: 8 shapes in a 4×2 grid. New models reuse its shapes.
- Gallery rows are laid out in one line per kind. Eight trees (about 40 m) would not fit the 32 m ground.

## Goals / Non-Goals

**Goals:**
- Get a 3D bark look mostly from real lighting (smooth normals, less ambient light), not from painted colour. The pastel band leaves little room for colour contrast.
- Reuse existing machinery: Detail-style preference, `Sink`, `tree()`, the grass-field pattern, the existing leaf atlas.

**Non-Goals:**
- No new leaf-atlas shapes and no bark texture image.
- No change to level-1 models of existing brushes, to `/pomo/`, or to the saved-garden format beyond the two new ground indices.
- No v1 species beyond the four chosen (Bàng and Chuối stay unpainted in v2).

## Decisions

### Light: a percentage that scales both lights
- New base constants in `palette.ts`: `HEMI_INTENSITY = 1.2`, `SUN_INTENSITY = 1.25`. The ambient is now no stronger than the sun. Light reaching open, up-facing ground drops by about 19% (1.2 + 1.25·0.83 against 1.6 + 1.4·0.83). That is the "a little" darker default.
- The Light setting `L` (50–150, step 10, default 100) multiplies both: `hemi = HEMI·L/100`, `sun = SUN·L/100`. Scaling both keeps the shadow-to-sun ratio the same at every setting, so the 60–80% shadow rule needs checking only once.
- If the soft-shadow e2e drops below 60% at the new ratio, lower `SHADOW_INTENSITY` (some sun gets through the shadow) rather than raising the ambient again.
- `src/light.ts` (`LIGHT_KEY = 'koidorov2.light'`, `loadLight`, `saveLight`) and `src/LightSlider.tsx` copy `detail.ts` and `DetailSlider.tsx` line for line. Alternative: one generic preference slider for both. Rejected because two 20-line copies are clearer than a parameterised component, and the two have different labels (level vs %).
- `SceneState` gains `light`. `update()` sets the two intensities when `light` changes and rebuilds nothing. `GrowingTree` takes a `light` prop and puts it in its effect deps. It rebuilds that small scene, which is cheap.

### Round bark: smooth normals, colour applied after pastel, grooves
- Add `Sink.bark(geometry, base, shadeAt)`. It keeps the cylinder's own smooth radial normals (it does not call `toNonIndexed` before the normals are read). Each vertex colour is `deepen(pastel(base), shadeAt(p, n))`, so the shading is applied after the pastel lift instead of being undone by it.
- `deepen(color, k)` goes in `palette.ts`: it lowers HSL lightness by `k` but never below 45%. Bark therefore stays inside the band (garden-look §Pastel palette).
- `shadeAt`:
  - base occlusion `0.75 + 0.25·smoothstep(0, 1.2 m, y)`, so bark darkens toward the ground;
  - underside `×(0.9 + 0.1·n.y)` for n.y < 0;
  - from level 3, grooves: alternate ring vertices `×0.85`, and on limbs with radius ≥ 6 cm those vertices move 7% inward, so the grooves catch real light.
- `LIMB_SIDES` rises to `[6, 8, 10, 12, 14]` so grooves have vertices to use. Level 1 does not use it, so the level-1 rule holds.
- Alternative: a bark normal map. Rejected because it needs a second texture and UVs on every limb, and the leaf material would need a separate map for bark.

### New trees
- **Bằng lăng**: a fourth `TREE_STYLES` entry (Đào-like shape, purple `bloomColors`). No new code.
- **Đa**: a `TREE_STYLES` entry with a wide reach, a thick trunk and low lift, plus an optional `roots: Levels<number>` on `TreeStyle`. After `grow()`, `tree()` drops that many thin limbs straight down from points on the middle branches toward the ground (ending about 0.2 m above it), coloured with bark. Levels `[0, 4, 8, 12, 16]`.
- **Thông**: a new `pine(detail, variant)` beside `bamboo()`. A tapering trunk of stacked `limb`s, with tiers of branches angled slightly down that shorten toward the top, and `narrow` cards in dark greens along each branch. The tier count and needle count come from `Levels`.
- **Dừa**: a new `palm(detail, variant)`. A curved trunk of `limb` segments along a leaning arc, ring bands from level 3 (like the bamboo joints), and fronds: each one a spine that arches out and droops, with pairs of `narrow` leaflet cards (a single `frond` card per frond at level 2). Coconuts (small solids) from level 3.
- `variants()` covers all eight trees. `model()` sends `thong`/`dua` to their builders and the others through `TREE_STYLES`.
- Level-1 drafts in `models.ts`: Bằng lăng and Đa get `TREES` entries (crown style), Thông is stacked cones on a trunk, Dừa is a tilted trunk with fanned flat cones. `matureTree()` falls back to Phượng for a species with no model. This also fixes a v1 session started with Bàng or Chuối, which would throw today.
- `FOOTPRINT` entries (radius, height): Bằng lăng 2.3/4.2, Đa 3.2/5, Thông 1.6/5.5, Dừa 2.6/5.6. The existing "every model fits" test enforces them.

### New plants and rocks
- In `PLANTS` (detailed.ts):
  - **Fern**: arching spines with two or three `frond` cards along each;
  - **Lavender**: `strapLeaves` with narrow blades, plus stems topped by stacked purple `floret` cards;
  - **Hydrangea**: a mound of `leaf` cards holding three or four heads of `floret` cards, the way Allium's head is built, in blue-to-pink.
- Level-1 drafts in `BUILDERS` reuse `tuft()`, `flower()` and icosahedra.
- **Boulder** and **Cairn** are `BUILDERS` entries, so they go through the existing generic `Sink.solid` path at levels 2+:
  - Boulder is one stretched dodecahedron with more subdivision per level, and from level 3 its vertices are pushed in or out by a seeded jitter;
  - Cairn is 4–5 flattened dodecahedra that shrink as they stack.

### New grounds
- Append `'gravel'` and `'stones'` to `GROUNDS` (indices 4 and 5), and add matching brushes with `kind: 'ground'`. Add two `COLORS` and two `RICH` entries: gravel a light warm grey; stones a darker grey-beige that works both as the level-1 flat colour and as the gap colour between 3D stones.
- Gravel speckle: in the smooth path of `groundPixels`, pixels whose dominant ground is gravel get a stronger per-pixel grain (`0.8 + hash·0.35`) on top of the normal mottle.
- Stepping stones: `steppingStones(ground, detail)` in `src/scene/stones.ts` copies `grassBlades`. Each Stones cell gets one stone, seeded only by the cell, as `[x, z, turn, scale]`. `stone(detail)` in `detailed.ts` is a flattened, bevelled cylinder with level-dependent sides. `scene.ts` gets `paintStones()`, called wherever `paintField()` is. It uses one `InstancedMesh` and the Rocks material, the way the grass field uses Feather's. It casts and receives shadows and is raised 1 cm above the ground.

### Unlocks and dev unlock-all
- Brushes are appended in spec order with `at` 32…52.
- `src/dev-unlock.ts` exports `unlocksAll(search: string, dev = import.meta.env.DEV)`. `App.tsx` computes `usable = unlocksAll(location.search) ? Infinity : count` and passes `usable` only to the unlocked checks (brush bar and tree picker). `best`, `seen`, `crossed` and the progress line keep the real `count`, so nothing is saved and no dialog fires. Vite replaces `import.meta.env.DEV` with `false` in production, so the check drops out of the build.

### Gallery wrapping
- `galleryLayout` splits each kind's row greedily: an item that would push the row past `2·HALF − 2·GAP` starts a new row of the same kind. Rows keep brush-list order. The existing overlap and inside-the-ground tests cover it, plus one test with all eight trees.

## Risks / Trade-offs

- [The pastel band still squashes bark colour] → The 3D read comes mainly from smooth normals and the lower ambient-to-sun ratio. Colour shading is a supporting cue. The user approves it at review (garden-look §Light and bark approval).
- [The new ambient-to-sun ratio pushes shadows below 60%] → Lower `SHADOW_INTENSITY`. The ratio does not change with Light.
- [More limb sides, Đa roots and pine needles cost frames at the default level] → The demo garden's species mix is unchanged, so the frame-rate check still measures the same scene. The new trees' card counts stay within `TREE_LEAVES`. Re-run the fps reading before approval.
- [Old saved `lastSpecies` or a running v1 session uses a species without a v2 model] → `matureTree()` falls back to Phượng. The picker only offers unlocked v2 trees.
- [`?unlock=all` leaks into production] → A unit test covers `dev = false`. The production check is a scenario in the e2e run against `bun run preview`, if the suite has one; otherwise a manual check.

## Migration Plan

No data migration. Old gardens decode unchanged (new ground indices only grow). `koidorov2.light` is a new key that is absent the first time and falls back to 100%. Rollback is reverting the change: a garden saved with gravel or stones would then fail validation and fall back to blank, so any rollback must happen before release.

## Changes (2026-12-21, during implementation)

- **Shade floor is 50%, not 45%.** The pastel test also checks every colour after the darkest per-item tint (×0.92), so `deepen` blends lightness toward 50%, which stays at 45% or more after the tint. `deepen(color, k)` blends toward the floor (`k = 0` lands on it) rather than multiplying.
- **Footprints measured from the models:** Bằng lăng 2.5 / 4.5, Đa 3.5 / 5.2, Thông 1.8 / 5.5, Dừa 2.8 / 5.6, Fern 0.55 / 0.4, Lavender 0.35 / 0.8, Hydrangea 0.55 / 0.7, Boulder 0.75 / 0.9, Cairn 0.45 / 0.8 (radius / height, metres).
- **`SHADOW_INTENSITY` is unchanged.** The soft-shadow check passed at Light 50, 100 and 150 with the new light.
- **Stepping stones vary in size (70–100%)** and smaller ones wander further within their cell, so a path does not read as a grid.

## Measurement (task 9.1)

Chromium with Metal on an Apple M4, 1400×900 page, 2× pixels, demo garden. Each figure is three 3-second readings after a 4-second warm-up; the display runs at 75 Hz.

| Run | Level 3 (default) | Level 5 |
|---|---|---|
| 1 | 75, 75, 75 | 62, 66, 62 |
| 2 | 75, 75, 75 | 55, 43, 42 |

Level 3 holds the display's full rate (at least 60 fps) and level 5 stays above 30 fps, so the default stays 3.
