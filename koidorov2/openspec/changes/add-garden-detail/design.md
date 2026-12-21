# Design

## Context

See proposal.md for the motivation, and specs/garden-detail and specs/garden-view for the requirements. The target for level 5 is the user's reference image: leafy branching trees, a phượng in orange bloom, layered beds, soft shadows, smooth paths.

Today every model is built once, when the scene starts. `models.ts` has a builder per brush that merges three.js primitives into one flat-shaded geometry with colours per vertex (`build`). `scene.ts` keeps one `InstancedMesh` per model, with a breeze added in the shader (`withSway`) for plants and trees. Ground is a 64×64 `DataTexture` on a plane. There are no shadows, no textures and no grass blades. OrbitControls maps the mouse buttons by mode: View uses left = rotate and right = pan, and Edit uses left = none (left paints) and right = rotate. The item cap of 12,000 came from an ad hoc Chromium measurement on an M4 (archived add-koidorov2, design.md §Measurement): 60 fps up to 20,000 items at today's polygon counts.

## Goals / Non-Goals

**Goals:**
- One detail number (1–5) feeds every model builder, the grass field, the ground and the renderer settings, and nothing else changes.
- Changing detail swaps geometries, materials and renderer settings in place. The instance matrices, the camera and the undo history stay as they are.
- Level 1 is exactly today's geometry and renderer, so the low-poly look stays available and can be checked by a test.
- Each species stays one instanced draw call, however many leaves a tree has.

**Non-Goals:**
- A dark scene background, new flower species or brushes, and raised soil beds. These are later changes.
- Automatic detail (detecting the GPU or adapting to the frame rate). The user picks the level, and the default comes from the measurement.
- Image files for textures. Every shape is drawn in code.
- Smooth shading on solid parts (trunks, rocks, decorations), and a wireframe mode.
- Changing the item cap or the saved garden format.

## Decisions

**1. A detail argument on every builder, with values looked up per level.** `model(id, detail)` and `treeModel(species, stage, detail)` pass `detail` down to every builder. Each builder reads its numbers with a small helper, `at(detail, [l1, l2, l3, l4, l5])`. The `l1` value in each list is today's literal, or at level 1 the builder takes today's code path unchanged. That is what keeps level 1 identical. *Alternative:* a separate "high" builder set. Rejected because it doubles the model code and the in-between levels would be ad hoc.

**2. Blades bend in segments above level 1.** `blade(height, width, lean, segments)`. With `segments = 1` it returns today's two-triangle blade unchanged. With more, it returns a tapered ribbon whose spine follows `lean · t²`, so the bend sits near the tip. Tufts use `segments = at(detail, [1, 2, 3, 4, 5])`. The grass field uses the same blade.

**3. Leaf cards share one runtime texture.** `src/models/leaves.ts` draws every shape on one 2D canvas, once, when the scene starts:
- leaf (oval with a midrib)
- frond (fern leaflets along a stem, for phượng)
- blossom (5 petals)
- floret (small star)
- plume (feathery spike)
- narrow leaf (for tre)
- one solid white patch

It returns the texture and a rectangle per shape. A card is a quad whose texture coordinates point at one shape. All shapes are drawn white, and colour comes from per-vertex colour times per-instance `tint()`, so one texture serves every species and colour. Solid parts (trunks, stems, rocks) point their texture coordinates at the white patch. That way, from level 2, each model is still one geometry with one material: `MeshLambertMaterial` with the texture, `alphaTest: 0.5`, double-sided, colours per vertex, and `withSway`. *Alternative:* image files for leaves. Rejected: they add assets and loading, and code-drawn shapes are enough at this scale. *Alternative:* alpha blending. Rejected: it needs sorting and breaks with instancing. Alpha test with cut-outs is how foliage is normally done.

**4. Crown normals make cards read as foliage.** Every leaf card's normal points out from the centre of its crown cluster, not along the card's face. The crown then lights like one soft, rounded volume while its edges stay leafy. Plain card normals look like scattered paper. This is the biggest single factor in matching the reference.

**5. Trees grow from a seeded skeleton.** `skeleton(species, seed, detail)` grows the tree from a recursive split:
- The trunk splits into 2–3 children. Each child is shorter and thinner and leans outward, with a species-specific spread: phượng wide and umbrella-shaped, mai and đào rounder.
- Split depth is `[today's model, 2, 3, 4, 4]` by level.
- Each branch is a tapered cylinder with `[6, 6, 8, 8, 10]` radial segments.
- At each branch tip, leaf cards are scattered in a cluster. The total per tree is `[0, 400, 1200, 2500, 4000]` (provisional, see decision 9).
- Phượng mixes fronds with orange blossom clusters (about one card in five at levels 4–5). Mai and đào mix leaves with blossoms. Tre is 7–12 jointed canes, with the joints as rings, and narrow leaf cards along the upper half.

For variety without a geometry per tree, each species has 4 skeleton variants. An item picks one by `seed % 4`, so a species becomes 4 instanced meshes, which is still a handful of draw calls. The same skeleton code builds the growing tree beside the timer, scaled per stage.

**6. Plants use cards from level 2.**
- Feather, fountain and fescue: segmented blades (decision 2) plus plume cards at the tips, more per level.
- Allium: a ball of `[–, 20, 40, 70, 100]` floret cards on a stem.
- Coneflower: a ring of `[–, 8, 12, 14, 16]` drooping petal cards around the cone, plus 2–4 broad leaf cards at the base.

**7. Decorations and the corgi gain detail as solids.**
- Rocks: dodecahedron detail `[0, 0, 1, 1, 2]`, plus a pebble from level 3.
- Lantern: more radial segments.
- Bench: separate slats from level 3.
- Corgi: bevelled shapes from level 3.

Each only has to satisfy "triangles never fall, and level 5 is above level 1".

**8. The grass field is a pure placement function plus one InstancedMesh.** `src/scene/grass-field.ts` exports `grassBlades(ground, detail)`. It returns a `Float32Array` of `[x, z, turn, scale]` per blade for every Grass cell. The count per cell is `at(detail, [0, 6, 12, 24, 40])` (provisional). Each cell seeds `mulberry32` with its own index, never with the level. So blades depend only on the cell, and a higher level adds blades after the ones a lower level already draws. The scene keeps one `InstancedMesh` with capacity `GRID² × max per cell`, drawn with the shared blade geometry, tinted per blade, with `withSway`. It is rebuilt when `garden.ground` or `detail` changes. *Alternative:* add grass blades as saved items. Rejected because they would eat the item cap and bloat the save.

**9. The ground is a smooth canvas texture from level 3.** `src/scene/ground.ts` exports `groundPixels(ground, items, detail)`. It returns an RGBA buffer for the ground plane.
- Levels 1–2: today's 64×64 cell colours, unchanged.
- From level 3: 512×512 (8 px per cell). Each pixel blends the one-hot weights of its four nearest cells bilinearly and takes the ground with the highest weight. That gives curved borders and rounded corners from the same cells.
- Grain noise is added on top.
- Each item adds a soft dark radial spot, sized by its footprint, for the shade under plants.

It is pure, so it is tested without WebGL. The scene rebuilds it when the ground changes, or when the items change at level 3 and up. *Alternative:* a ground mesh with real edges. Rejected because it is far more code for the same look from above.

**10. Shadows and light are switched by level.**
- Level 1: today's renderer settings exactly.
- From level 2: filmic tone mapping (`ACESFilmicToneMapping`), with the hemisphere and sun retuned so colours match.
- From level 4: `renderer.shadowMap` with `PCFSoftShadowMap`. The sun casts shadows, items cast, and the ground receives. The shadow map is 2048 at level 4 and 4096 at level 5. The shadow camera is fitted to the garden square.
- Leaf meshes get a `customDepthMaterial` with the same texture and `alphaTest`, so shadows have leaf-shaped gaps. The depth material also gets the breeze, so shadows sway with the leaves.

**11. Detail is app state, saved on its own key.** `src/detail.ts` exports `DEFAULT_DETAIL`, `loadDetail()` and `saveDetail(n)` under `koidorov2.detail`. Anything that is not a whole number from 1 to 5 falls back to the default. `App.tsx` holds `detail` in state. The slider sits in `.stage-top` beside the mode switch, so both modes see it. It is passed to `GardenView` (then `SceneState.detail`) and to `GrowingTree`. It is kept apart from `koidorov2.garden` because it is a viewing preference, and must not touch undo or the garden's backup rule.

**12. The Move tool is a tool brush that the scene treats like View for input.** `brushes.ts` gains `{ id: 'move', name: 'Move', kind: 'tool', at: 0 }`, so the brush bar shows it in Tools with no layout change. In `scene.update`, `const look = mode === 'view' || brush.id === 'move'` decides the button mapping (today's View mapping when `look` is true, today's Edit mapping when false). `down()` refuses to start a stroke when `look` is true, and the cursor stays hidden. App's hint reads "Drag to turn" while Move is picked. *Alternative:* a modifier key. The user chose a tool instead.

**13. Prove the look first, then measure.** Task 1 is a spike in the real scene:
- the leaf texture
- one Phượng skeleton with leaves
- one bed of the five plants
- the level-5 ground and shadows

It is screenshotted beside the reference image. The user approves it before the remaining work is built, and the approved spike code is kept as the starting point.

Performance numbers are set by measurement, as the cap was. A throwaway Playwright script reads the fps in Chromium on the M4 (1400×900, 2× pixels) for:
- the full garden (12,000 items in the cap-measurement mix, every cell Grass) at each level
- the demo garden (about 40 trees and 2,000 plants, mixed grounds) at level 5
- the time to rebuild the ground and the field after one stroke

The results set `DEFAULT_DETAIL` (the highest level at 60 fps on the demo garden; see Measurement for why not the full garden) and trim the leaf and blade lists if the demo garden falls under 30 fps at level 5. They are recorded here under a Measurement heading. The provisional default is 3.

## Risks / Trade-offs

- [Leaf counts explode with many trees: 4,000 cards a tree is 8,000 triangles, and a few hundred trees reach millions] → The demo-garden floor is measured. If level 5 misses 30 fps, trees far from the camera draw one level lower: `shortcut: distance LOD only if measurement demands it; tune the distance from the measurement`. Lower levels stay cheap by design.
- [Cards look like scattered paper instead of foliage] → Crown normals (decision 4), and the look-approval gate in task 1 before anything else is built.
- [Shadows on top of thousands of alpha-tested cards cost a second pass of every leaf] → Shadows only at levels 4–5. The 4096 map only at level 5. Both are covered by the measurement.
- [Rebuilding the grass field and the 512² ground on every stroke] → Both are measured in the measurement task. `shortcut: rebuild everything on each change; upgrade to rebuilding only the changed cells if a stroke stalls for more than a frame or two`.
- [Raising detail rebuilds every geometry, material and shadow setting, which causes a hitch] → There are only 5 steps, and the rebuild runs on the slider's value change. Old geometries, materials and textures are disposed so GPU memory doesn't grow.
- [The level-1 identity breaks silently when a builder is edited] → The model test checks level-1 vertex counts against a snapshot taken before any builder changes.
- [Grass blades poke through path edges, benches and rocks] → They only grow on Grass cells. Poking through items is accepted: it reads as grass around them.
- [The reference look has things this change leaves out: a dark background, more species, raised beds] → They are named in the proposal as later changes, so the level-5 approval judges detail, not those.

## Migration Plan

No migration is needed. There is no saved detail on the first visit, so it falls back to the default, and the saved garden is untouched. To roll back, revert the change; the `koidorov2.detail` key is then just ignored.

## Measurement (task 8.1)

Chromium with Metal on an Apple M4, 1400×900 page, 2× pixels. Each figure is three 3-second readings after a 4-second warm-up. Readings drift by up to ±30% between runs, because the GPU is shared with the desktop, so only levels that held a figure in every run count.

| Garden | L1 | L2 | L3 | L4 | L5 |
|---|---|---|---|---|---|
| Demo (40 trees, 2,000 plants) | 60 | 60 | 60 | 48–60 | 36–48 |
| Full (12,000 items, all Grass) | 60 | 58–60 | 36–38 | 18–19 | 5–13 |

Slowest frame while painting one ground stroke: 18 ms at levels 1–2 and about 35–70 ms at levels 3–5 on the demo garden (redrawing the 512² ground and the grass field). On the full garden at level 1 the stroke first cost 133 ms, because `setItems` copied a group's array for every item; it now costs 18 ms.

What the measurement changed:
- **Default level 3.** It is the highest level that held 60 fps on the demo garden in every run; level 4 fell to 48–52 in two of three runs. A full garden holds 60 fps only at level 1, which is why the default is judged on the demo garden (see the proposal's Changes).
- **The shadow map is drawn only when the garden or the level changes**, not every frame, and only trees and decorations cast shadows. Plants are too low for their shadows to show, and animals move while the map stands still. This took the demo garden at level 5 from 9–17 fps to 26–40 fps.
- **Level 5 has 3,000 leaves a tree (was 4,000) and 32 grass blades a cell (was 40)**, which lifted it from 26–33 fps to 33–48 fps. Building plants at their level-4 shape added only about 4 fps more, so the plants keep their level-5 detail.
- **Ruled out:**
  - Turning off antialiasing would have been about 50% faster, but cut-out leaves get pale fringes without it.
  - A 2048 shadow map at level 5 measured the same as 4096.
  - A pixel ratio of 1.5 at level 5 did about as well as the trims, but blurs the picture.
- Distance LOD was not needed.
