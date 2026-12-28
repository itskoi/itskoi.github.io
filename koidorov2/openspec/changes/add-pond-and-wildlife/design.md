# Design

## Context

See proposal.md for why. The approved mockup (https://claude.ai/artifact/FqCR74muQbztkf6ZCkpsYq) was built from a throwaway spike in `koidorov2/spike/`, on top of the real scene. Its `pond.ts`, `ground.ts` (distance field, water tone), `behave.ts` and the songbird and butterfly parts of `animals.ts` are the reference for the look and motion to carry over. The spike is deleted at the end (task 6.3).

Today:

- Every ground is one colour in the ground texture (`scene/ground.ts`). From level 3 (`SMOOTH_FROM`) it is 8 px a cell, borders are rounded by weighing the nearest cells, and Gravel and Grass get a per-pixel grain.
- Stepping stones are the one ground with 3D parts: `scene/stones.ts` lays them per cell from the cell's own seed, and `scene.ts` draws them as one instanced mesh.
- Models are built by `BUILDERS[id](detail)` in `models/models.ts` and merged into one flat-shaded geometry. From level 2, `scene.ts` and avatars (`studio.ts`) draw every model with the cut-out leaf material, and solid parts point at the atlas's `white` cell (`detailed.ts`).
- The corgi is one merged model, moved each frame by `wander(seed, t, reduced)` (`scene/motion.ts`) within `WANDER_RADIUS` (1.6 m). This change does not touch it.
- Animals bake ground shade under their placed spot (`SHADE.animal = 0.2` in `ground.ts`).

## Goals / Non-Goals

**Goals:**

- The songbird's and butterfly's motion are pure functions of (seed, time), unit-tested without WebGL, as `wander` is.
- Pond looks that do not move live inside the ground texture, so pixel tests can check them. Only the overlay costs per-frame work.
- Old saved gardens load unchanged: no new ground codes and no new item fields.

**Non-Goals:**

- No real dip in the ground under water. The pond reads as sunken through the bank band and the depth tone.
- No skeletal animation, no GLTF, no new dependency.
- The corgi, the path, and anything else beyond the pond and the two animals.

## Decisions

### 1. Songbird and butterfly as rigs: one instanced mesh per moving part

An animal builder returns named joints, each a list of parts plus a pivot:

- songbird: `body`, `head`, `wingL`, `wingR`, `legL`, `legR` (the tail is part of the body);
- butterfly: `body`, `wingL`, `wingR`.

`model(id, detail)` still merges every joint in its rest pose, so avatars and the every-model tests keep working with no change to their callers. A new `rig(id, detail)` returns one geometry per joint, built around its pivot.

`scene.ts` keeps one `InstancedMesh` per (animal brush, joint) for these two. Each frame, for each of them, it composes the item's placement with the pose's offset and heading, then each joint's local turn about its pivot. The corgi keeps its single mesh and `wander`.

Alternative considered: one merged mesh, with the pose worked out in the vertex shader from a joint attribute. Rejected: the hop, peck and flight logic would live in GLSL, where it cannot be unit-tested. The CPU cost of six matrices per bird is small next to the 12,000-item budget.

### 2. Soft-shaded parts with colour gradients

The mockup's natural look comes from smooth shading and colours that change across the body. That replaces the flat, one-colour parts the other models use.

- Bodies are lathe-turned profiles, kept smooth-shaded: each part keeps its own normals, and parts are merged without `computeVertexNormals()`.
- A part's colour may be a function of its vertex position. That gives the robin's orange face and breast fading to a cream belly and an olive back, and its wing feathers lightening toward the tips.
- Colours still pass through `paint()`.
- For the leaf material, every solid part points at the atlas's `white` cell, as `detailed.ts` does. Parts get `flutter` 0, so nothing flutters.
- The level-1 draft is a few flat-shaded primitives in the same colours, with fewer triangles than level 2. Higher levels add segments.

### 3. Painted butterfly wings

Each of the four kinds gets a 256 px canvas texture, drawn once and cached:

- a base colour fading from a darker root;
- veins fanning out from the root;
- markings for the kind: a monarch's black border with white dots, a swallowtail's black bands with blue and orange hindwing spots and a tailed hindwing, a cabbage white's grey tip and spot, a blue's dark border with a white fringe.

The wing outlines and their uvs share one wing-space box (`x0 −0.05, x1 0.022, y1 0.062` m), so the texture fits the shape exactly. In the garden, wings use a double-sided Lambert material per kind with `alphaTest`. The kind is picked by `mulberry32(seed + 3)`.

Avatars draw `model()` with the shared leaf material, where the wings take their kind's base colour as vertex colour, without the painted pattern. An avatar is a few dozen pixels, so the pattern would not show there anyway.

### 4. Behaviour: `behave(id, seed, t, reduced)` in `motion.ts`

It returns `{ dx, dy, dz, heading, flap, peck, flying, rest }`.

- **Songbird.**
  - A ground clock runs walk-then-rest cycles, drawn from the seed: 3 to 5 s hopping, 1.2 to 2.2 s pecking.
  - The path is a Lissajous loop round home (radius 1.05 m), followed in 0.4 s hops: each hop moves in its first 35 % on a 5 cm arc.
  - While resting the head dips to peck.
  - Every 15 to 25 s (by seed) a 2 s flight moves the path forward 9 s of path time, on a `sin` arc up to 1.2 m. The wings spread and beat at 9 Hz. The ground clock stops during the flight, so the bird lands back on its loop with no jump.
- **Butterfly.**
  - A loop round home plus a small fast wobble, scaled so the total stays inside 1.6 m.
  - Height is `0.3 + 0.45·(1 + sin(·))` m.
  - Wings beat at 7 to 8 Hz, with short glides at 2 Hz and shallower beats.
- **Radius.** Every path's farthest point is at most 1.6 m (`WANDER_RADIUS`). A unit test samples ten minutes for many seeds.
- **Reduced motion** returns the resting pose at the placed spot with heading `i.turn`: the songbird standing with folded wings, the butterfly 0.3 m up with its wings half open.

Alternative considered: a state machine stepped each frame. Rejected: it carries state between frames, so its result would depend on frame timing and on painting.

### 5. Pond: static look in the texture, motion in an overlay

- **Distance field.** A helper in `ground.ts` works out each cell's distance, in cells, to the nearest painted cell of a different ground, using a two-pass chamfer over the 64 × 64 grid. Bare cells are not sources. Pixels sample it bilinearly.
- **Bank and depth** (from level 3). By distance `d` in cells:
  - wet earth `#4e3f2e` for `d < 0.2`;
  - muddy olive `#6a6a46` by 0.42;
  - teal `#3e6a6c` by 1.1;
  - deep `#21434a` by 2.4.
  - Water next to bare cells has no source, so it gets no bank and ends at the cut-out.
- **Overlay.** One mesh covers all Water cells: merged quads 1 cm up, rebuilt when the ground changes. It uses a small transparent shader on the shared `uTime`, which already stops under reduced motion. It adds:
  - a sky sheen, `pow(1 − V.y + tilt, 2.6)`, so it is stronger at low angles;
  - wavelets: contours of two layers of value noise, stretched across the breeze;
  - sparse twinkles from a hashed grid.
  - All of it fades out by `smoothstep(0.25, 0.7, d)`, using a per-vertex distance attribute.
  - Levels 1 and 2 have no overlay.

Alternative considered: lowering ground vertices under water into a real basin. Rejected: the ground is one flat `CircleGeometry` with an alpha-tested texture. A basin would need a subdivided, rebuilt ground and changes to grass and stone heights, for a few centimetres the camera barely shows.

### 6. Pads, bank planting and pebbles: `scene/pond.ts`, as `stones.ts`

`pondLife(ground, detail)` returns flat rows for pads, flowers, bank clumps and pebbles, seeded per cell (`cell * 7919 + 41`).

- **Pads:** cells whose eight neighbours are all water, at a 50 % chance, hold 2 to 5 pads, 7 to 15 cm across. Each pad is a notched disc with a lifted rim and a radial vein tint. A third of them carry a water lily: two rings of cupped petals, white or pink-tipped, around a yellow centre.
- **Pebbles:** on each side that touches painted non-water ground, at a 60 % chance, 1 to 3 flattened pebbles in warm greys.
- **Bank plants:** cells along the bank grow one clump, picked by a per-patch value (3 × 3 cells): none below 0.35, sedge up to 0.68, iris up to 0.85, then bulrush. Clumps are built from bent leaf blades, stalks and seed heads.

`scene.ts` draws pads and pebbles as instanced meshes, and each clump kind as one instanced mesh with `withSway` at the plant amount. They are not brushes, so they stay out of `BUILDERS`, `MODEL_IDS` and avatars.

### 7. Brushes, ids and shade

- Ids `songbird` and `butterfly` (kind `animal`) are appended to `BRUSHES` at 116 and 118.
- Footprints: songbird radius 0.15 m, height 0.15 m; butterfly radius 0.1 m, height 0.06 m (rest pose; flight height comes from the pose).
- `groundPixels` skips shade for these two ids. The corgi keeps `SHADE.animal`.

## Risks / Trade-offs

- [The overlay and the texture disagree at the curved water edge] → the overlay fades to nothing inside the bank band, so only the texture draws the edge.
- [Life-size birds and butterflies are small from the default camera] → the user chose life-size after seeing the mockup. They show from the closest zoom.
- [Soft-shaded parts stand out against the flat-shaded plants] → only animals use them, and the user approved that look in the mockup.
- [Many butterflies mean many draw calls] → there is one draw call per joint for all of them, plus one per wing kind. Measure the demo garden with a pond and ten of each new animal as part of the "Smooth at the default level" check.
- [The distance field costs time on every ground change] → 4,096 cells in two passes is well under a millisecond, small next to the 512 × 512 texture loop it feeds.

## Migration Plan

None needed. Saved gardens keep their ground codes and items. Rolling back is reverting the commits.

## Measurement (task 6.1, 2026-12-28)

Headless Chromium with Metal (ANGLE) on the reference Apple M4, 1400×900 page, 2× pixels, dev server. Each figure is three 3-second readings after a 4-second warm-up. Headless frames are capped at 60.

| Garden | L3 | L4 | L5 |
|---|---|---|---|
| Demo (40 trees, 2,000 plants) | 60 / 60 / 60 | 60 / 60 / 60 | 58 / 58 / 58 |
| Demo plus a 5 × 3.5 m pond, 10 songbirds and 10 butterflies | 60 / 60 / 60 | 60 / 60 / 60 | 56 / 56 / 55 |

The pond and twenty animals cost nothing at levels 3 and 4, and 2 to 3 fps at level 5. `DEFAULT_DETAIL` stays 3.

## Changes (2026-12-28, during implementation)

- **Robin size.** The mockup's robin measured 17 cm. It is built at the mockup's proportions and scaled to 0.82, so it is 14 cm, as the spec asks.
- **Darkest parts.** The robin's eyes and beak and the butterfly's body use `#453b33` rather than near-black, so they stay inside the botanical band under any tint.
- **Wing beats.** Butterfly beats are 6.5 to 7.3 Hz, and 2.5 Hz in a glide, never a whole number of beats in a quarter second, so two looks a quarter second apart always differ.
- **Butterfly meshes.** Each butterfly kind is its own set of meshes (body and two wings), so the body takes one draw call per kind rather than one for all: 12 draw calls for butterflies instead of 9.
- **Soft parts** live in `models/soft.ts`, shared by the animals and the pond's plants.
