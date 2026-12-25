# Design

## Context

See proposal.md for why. The relevant code today:

- **Lawn.** `grassBlades()` (`src/scene/grass-field.ts`) lays `[x, z, turn, scale]` per blade, seeded per cell. `scene.ts` `paintField()` draws them as one `InstancedMesh` of `fieldBlade()` (a thin ribbon), tinted from four pastel greens, with the Feather grass material.
- **Sway.** `withSway()` in `scene.ts` patches `begin_vertex`: each instance bends by `amount · y^1.5 · sin(t·1.6 + phase)`, with the phase taken from the instance origin. `motion.ts` `sway()` mirrors that for tests.
- **Trees.** `tree()` in `src/models/detailed.ts` grows limbs recursively, then scatters `TREE_LEAVES` cards around the last branch segments. The cards are offset up to 0.55 m, so they float rather than sit on wood. Every vertex goes through `Sink.vertex`, which applies `pastel()`.
- **Atlas.** `leaves.ts` draws 8 white shapes into a 1024×512 canvas. Colour comes from vertex and instance colours.
- **Renderer.** Three.js 0.188 `WebGLRenderer` with `onBeforeCompile` shader patches. jx3d uses `three/webgpu` with TSL node materials.
- **jx3d (reference, no licence).** Grass "sprays" are single quads sampling a 4×4 atlas of blade fans, 9 per clump. The base colour is ×0.52 and the tip is full. Normal = `dir·0.51 + up·0.87`. Wind is `breeze = sin(z·0.82 + t·1.9 + x·0.45)`, `tremor = sin(x·2.2 + y + t·3.73)`, `wind = breeze + 0.39·tremor`. Offset is `(wind, 0.24·wind, −0.5·wind) · flutter`, and flutter is non-zero only on tip vertices. Trees are tapered prisms with 5–6 splayed roots and three branch levels, with twigs carrying 2–6 sprays each.

## Goals / Non-Goals

**Goals:**
- Reproduce jx3d's lawn and tree look inside koidorov2's existing pipeline: `WebGLRenderer`, instanced lawn, one merged geometry per model, one shared leaf atlas.
- Keep level 1 identical and keep the per-cell stability of the lawn.

**Non-Goals:**
- No WebGPU/TSL port, no compositor (GTAO, grade), no camera change, no falling leaves.
- Bark, plants, decorations, Thông/Dừa/Tre foliage and non-Grass grounds keep the pastel look.
- No code copied from jx3d. It has no licence, so we reuse techniques and colour values only.

## Decisions

### 1. Lawn: clumped spray cards on the existing instanced field

`grassBlades()` keeps its per-cell seed and its "higher level only appends" rule. Its output changes:

- Stride becomes 6: `[x, z, turn, scale, pick, gain]`. The palette index and brightness come from the cell's own generator, so a spray's colour is as stable as its place.
- Each cell gets `CLUMPS = [0, 1, 1, 2, 2]` centres. Sprays sit within ~0.12 m of a centre and are turned to face away from it (`turn = atan2` of the offset, plus a little jitter).
- `BLADES_PER_CELL` is renamed `SPRAYS_PER_CELL`, starting at `[0, 5, 9, 14, 18]`. Each spray shows ~8 blades, so level 3 reads denser than today's 24 single blades at a fraction of the triangles. The final counts come from Measurement.

`fieldBlade()` becomes `fieldSpray(detail)`: one quad (2 triangles) sampling the new `tuft` atlas shape, ~0.3 m wide × 0.32 m tall, leaning ~0.35 rad outward along its facing. Its vertex colours are ×0.52 at the root and ×1 at the tip. Its normal is `outward·0.51 + up·0.87`, so the lawn lights softly from above. Tip vertices carry flutter.

`paintField()` colours instance *i* as `LAWN[pick] × gain`. `LAWN` is jx3d's grass plus olive tones (`#838230 #7c8521 #81892c #a4a739 #b99a44 #757433 #a1ae39 #839334 #adae3f #aab739 #799128 #718438`), with `gain` in 0.81–1.83. These are not lifted into the pastel band. `data-grass` keeps reporting the instance count (now sprays).

*Alternatives considered:* keep single blades and only recolour them (cheap, but no fan or clump density, and density is what the user likes); build multi-blade ribbons in geometry (many triangles per tuft, and the cost grows with density); merge the lawn into one static geometry per bed like jx3d (that is rebuilt on every stroke, while instancing only rewrites matrices).

### 2. One breeze for everything that sways

`withSway()` replaces its single sine with jx3d's two-wave wind. The wind is evaluated at the vertex's world position (`instanceMatrix · transformed`), so gusts roll across the garden instead of each instance swinging on a private phase.

- Existing bend: `transformed.xz += wind · amount · y^1.5 · (1, 0.6)`. Plants and tree trunks keep their current amounts.
- New flutter, on cut-out materials only (level ≥ 2): `transformed += vec3(wind, 0.24·wind, −0.5·wind) · flutter`, where `flutter` is a per-vertex attribute.

`motion.ts` exports `BREEZE` constants (0.82, 0.45, 1.9, 2.2, 3.73, 0.39) that both the shader string and `sway(height, x, z, t, reduced)` use, so the unit test checks the same curve the GPU draws. `SWAY_SPEED` goes away. Under reduced motion the scene already stops advancing `time`, so every offset holds still. `sway()` returns 0 for it.

*Alternative considered:* a separate flutter shader for leaves only. Rejected because two patch paths would drift apart, and the lawn needs the travelling breeze too.

### 3. `Sink` gains flutter, unlifted colour and root shade

- `Sink` keeps a `flt: number[]` and `geometry()` emits a `flutter` attribute. `solid`, `bark` and `ribbon` push 0. `card()` takes an optional `flutter` (default 0) and puts it on the two top corners only.
- `card()` takes an optional `raw` flag: the colour is used as given, skipping `pastel()`. It also takes an optional `root` multiplier (default 1) for the two bottom corners, which gives the dark-root, bright-tip gradient.
- Geometries not built by `Sink` (level 1) have no `flutter` attribute. Level-1 materials do not declare it, and WebGL reads a missing attribute as 0 in any case.

### 4. Trees: roots, twigs, hung sprays, jx3d palettes

All changes live in `tree()`, so the five broadleaf species and the timer's growing tree get them together:

- **Roots:** `ROOTS = [0, 4, 5, 6, 6]` tapered `limb()`s from the trunk base (y ≈ 0.1) to ~2.5–3.5 trunk radii out at y ≈ 0.02, evenly spread with jitter. They use the same bark shading, and their reach stays inside `FOOTPRINT`.
- **Twigs (level ≥ 3):** each last branch tip grows `TWIGS = [0, 0, 5, 7, 8]` thin limbs (radius ~1.2 cm, 0.25–0.4 m long, pointing outward and slightly up). Each twig is two segments, so it has a mid node.
- **Sprays:** each leaf card's base sits at a twig node (or at a branch tip node at level 2), jittered by ≤ 3 cm. Its `up` is the twig direction blended with the crown's outward direction and a −0.2 droop, so sprays fan out and hang slightly. Level ≥ 3 cards use the new `spray` shape (a forked sprig with ~14 leaves). Phượng keeps `frond`. Card size grows ~1.3× because each card now carries more leaves, and `TREE_LEAVES` stays as is. Cards get `root: 0.52`, `raw: true` and `flutter: 0.048 · height`. The existing sun and depth shading per card stays.
- **Palettes (raw):** Phượng, Mai, Đào and Bằng lăng leaves use jx3d oak (`#728638 #566928 #889146 #576629 #66803d #869449`). Đa uses jx3d deep (`#556922 #4f5e18 #334711 #485821 #596e29`). Blooms: Phượng uses jx3d maple (`#b6492b #d2633e #b73324 #97331e`), Mai uses jx3d gold minus its green-yellow tones (`#d3bd3b #cab025 #ba9d2b`), Đào uses jx3d blossom (`#d58192 #f8b4c1 #ca6f8b #f6c1bd`). Bằng lăng has no jx3d equivalent, so it gets purples at the same depth (`#7f4fa8 #9363bf #6d4196 #a57acb`).

The level-1 tree builders in `models.ts` are untouched.

### 5. Grass ground under the lawn

`groundPixels()` already receives the level. From level 2 the Grass colour becomes `#4f5e18`, unlifted, in both the flat and smooth paths, so the soil between sprays reads as shade. Level 1 and the brush swatch keep the pastel green.

### 6. Atlas

`SHAPES` gains `tuft` (a fan of 8 curved blades of mixed length from one root) and `spray`. `ATLAS` becomes 1024×768 (12 cells, 10 used). Because `uv()` derives from `ATLAS`, existing shapes keep working.

### Testing hooks

- The "leaves on twigs" check is done on geometry. Leaf-card vertices are the ones whose uv lies outside the white patch, and bark vertices are the ones on it. Each card's base midpoint must lie within 8 cm of a bark vertex, which is why twigs have a mid node.
- The pastel-band test in `models.test.ts` skips leaf-card vertices of tree models from level 2, identified the same way.

## Risks / Trade-offs

- [Alpha overdraw: 4,096 Grass cells × 9 cut-out cards at level 3 could cost more fill rate than today's opaque blades] → Measurement task. Lower `SPRAYS_PER_CELL`, or drop `DEFAULT_DETAIL`, until the demo garden holds 60 fps at the default level.
- [Darker leaves under `NeutralToneMapping` and koidorov2's bright sky may look muddy next to the pastel bark] → The mockup gate and the level-5 look approval catch it. Gains and palettes are constants, so they can be tuned without changing the spec.
- [Gains up to 1.83 push some lawn colours above 1.0 in linear space] → Tone mapping (level ≥ 2) compresses them. If they clip, the gain cap comes down at approval.
- [Shadow map is not redrawn per frame, so flutter does not show in shadows] → Accepted, as today.
- [The world-space breeze moves the whole lawn in sync bands, which can look mechanical] → The tremor term and per-spray scale break it up. Amplitudes are tuned at approval.

## Migration Plan

No data migration. Saved gardens, detail and light keys are unchanged. Rollback means reverting the commits. Level 1 is untouched, so the low-detail path is always safe.

## Open Questions

- Exact spray counts, flutter amplitudes and the gain range are settled by Measurement and the look approval. They are constants and do not change the specs or tasks.

## Measurement (task 6.2)

Chromium with Metal on an Apple M4, 1400×900 page, 2× pixels. Each figure is three 3-second readings after a 4-second warm-up; the display ran at 60 Hz. The full garden is 12,000 items in the cap-measurement mix with every cell Grass.

| Garden | Run | L1 | L2 | L3 | L4 | L5 |
|---|---|---|---|---|---|---|
| Demo (40 trees, 2,000 plants) | 1 | 60 | 60 | 60 | 60 | 60 |
| Demo | 2 | 60 | 60 | 60 | 60 | 60 |
| Full (12,000 items, all Grass) | 1 | 60 | 60 | 39–40 | – | – |
| Full | 2 | 60 | 60 | 35–37 | – | – |

The demo garden holds 60 fps at the default level 3 and at level 5, so `SPRAYS_PER_CELL` and `DEFAULT_DETAIL` (3) stay as designed. The full garden does slightly better than the previous lawn of single blades (36–38 at level 3).

## Changes (2026-12-21, during implementation)

- **Lawn hue floor.** `#b99a44`, one of the LAWN tones in the approved mockup, has a hue of 44°. The LAWN hue test therefore allows 40°–90° (ochre to yellow-green), not 45°–90°, which matches the requirement's "olive, yellow-green and ochre".
- **Clump layout.** A cell's two clumps sit 0.13 m either side of its middle, and sprays lie within 0.10 m of their own clump (not ~0.12 m). This way a spray's nearest centre is always its own. Sprays 0–8 belong to the first clump and later ones to the second, so each level only appends sprays. `clumpCentres(cell)` is exported for the test.
- **`fieldSpray()` takes no level.** The card is the same at every level.
- **Crown size from level 3.** Twigs plus larger sprays pushed some crowns past `FOOTPRINT`. Branch reach is ×0.9 at twig levels, twigs are 0.20–0.32 m long with 4 sides, and spray cards are 0.80 / 0.76 / 0.70 m at levels 3 / 4 / 5 (about 1.15–1.27× the old cards). A spray's `up` never points lower than y = −0.3, so a hanging spray stays above the ground.
- **Root jitter.** Root bearings vary by ±0.15 rad, so six roots stay at least about 43° apart.
