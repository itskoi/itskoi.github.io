# Design

## Context

- `paint()` in `garden.ts` turns a stroke into items. `spots()` picks the points: plants get `drift()`, which makes `area / spacing²` points spread at random within the brush size along the stroke. Each item stores its brush id, and plants get a random turn and a scale from 0.75 to 1.25.
- `strokeOptions()` in `brushes.ts` maps the Size and Spacing sliders to metres. For plants: size 0.35–1.7 m, spacing 0.21–0.75 m.
- Everything downstream (scene, eraser, undo, saving, the item cap) keys off each item's brush id. A mix that writes plant ids therefore needs no change there.
- The gallery lays out the `ground`, `plant`, `tree`, `decoration` and `animal` kinds only, so a new `mix` kind stays out of it on its own.
- Plants have a level-1 draft in `BUILDERS` (`models.ts`), a detailed build in `PLANTS` (`detailed.ts`) built from `Sink` cards in the leaf texture's shapes, and a `FOOTPRINT`. `model()` bakes shade into anything in `PLANTS`. The model tests already check every painted brush for colour, uprightness and footprint at every level.
- Frame budget: Detail 3 is promised 60 fps for the demo garden (about 40 trees and 2,000 plants). A bed of 50 m² at the default spacing (0.45 m) is about 250 plants.

## Goals / Non-Goals

**Goals:**
- Nine new flowering plants that add blue, violet, plum, pink, yellow, cream, white, orange-red and purple.
- Finer bed grasses, and a denser, lower lawn that costs no measurable frame rate.
- One stroke paints a layered, colourful bed.
- A mix brush feels like a plant brush: the same size, spacing, cursor, undo and eraser.

**Non-Goals:**
- User-made mixes, or a drag-out bed tool with a soil edge.
- New leaf shapes: the eight plants use the texture's existing shapes.
- Detail that drops with distance, and dense planting across the whole garden.
- Arranging layers by position, such as tall plants at the back of a border. A stroke has no front or back.

## Decisions

- **Nine plants from existing parts.** Each new plant gets a level-1 draft from today's primitives (`flower()`, `tuft()`, icosahedra and cones), and a detailed build from small shared helpers added to `detailed.ts`:
  - `mound()`: a dome of leaf cards.
  - `heads()`: stems that end in a flower head.
  - `ball()`: a round cluster of florets.
  - `daisy()`: a dark eye with a ring of petals.
  The shapes used are `toothed`, `heart`, `lance`, `oval`, `feather`, `blossom`, `floret` and `petal`, with no new texture cells. The spike's builds are the starting point, sized up until the flowers read at Detail 3. Colours sit inside the botanical band (lightness 20–92%). Heuchera's plum leaves (about 30% lightness) are its colour, so they are not green. Heights and footprints:

  | Plant | Height (m) | Footprint radius (m) |
  |---|---|---|
  | Hardy geranium | 0.5 | 0.4 |
  | Heuchera | 0.5 | 0.35 |
  | Black-eyed Susan | 0.7 | 0.3 |
  | Salvia | 0.65 | 0.25 |
  | Yarrow | 0.75 | 0.25 |
  | Sedum | 0.45 | 0.25 |
  | Red hot poker | 1.2 | 0.25 |
  | Verbena | 1.3 | 0.32 |
  | Daisy | 0.7 | 0.3 |

  `daisy()` takes how far the petals droop: Black-eyed Susan's hang a little, and Daisy's lie almost flat, so the white catches the light.
- **Finer bed grasses.** `grasses()` blades become narrower (a `width` of 0.011, from 0.018; `ribbon()` draws that much to each side, so 0.022 m across, from 0.036 m) and more numerous (about 50 at Detail 3, from about 30), and lean further. Every third blade becomes a thin plume stem (0.006 m). Feather grass's stems stand taller than its blades with upright plumes. Fountain grass gets a `droop` option, so its plume stems lean out further with narrower plumes. These are plants, so the added blades only cost where grasses are painted.
- **A denser, lower lawn.** The first try (same spray count, wider sprays, finer texture) still read as a grid of tufts, so the lawn takes more, smaller sprays:
  - **Count:** `SPRAYS_PER_CELL` doubles, from `[0, 5, 9, 14, 18]` to `[0, 10, 18, 26, 34]`. `CLUMPS` and the order in which a higher level appends sprays stay as they are, so "Grass field is stable" still holds.
  - **Spread:** `SPREAD` grows from 0.1 m to 0.27 m, so sprays cover the cell rather than gathering at its clump. Each spray's position is then clamped to its own cell, less 3 cm, so none spills onto a path or soil border, and its turn is taken from the clamped position, so it still faces away from its own clump's centre. This modifies "Grass field": its Clumps scenario no longer says sprays gather close round the nearest centre, only that each belongs to a clump and faces away from it.
  - **Size:** `fieldSpray` shrinks from 0.3 × 0.32 m to 0.3 × 0.2 m.
  - **Texture:** `tuftLayout` draws 14 narrower blades (from 8), with mixed lengths, in the same texture cell.
  - **Ground:** `groundPixels` gives Grass a per-pixel grain and a soft 10-pixel mottle, as Gravel has its own grain, over a slightly lighter under-lawn olive (`#566a1c` from `#4f5e18`). It is still deep olive, as "jx3d colours for grass and leaves" asks.
  - **Cost:** smaller sprays draw fewer pixels each, which offsets their doubled number (see Measurement).
- **A `mix` brush kind.** `{ kind: 'mix'; low: string[]; mid: string[]; tall: string[] }`, holding plant brush ids. `strokeOptions` treats a mix as a plant.
  - *Alternative:* a mix as a list of weights with no layers. This was rejected because layers are the point: the look comes from even ground cover, clumped middles and lone accents.
- **Layer shares 60 / 30 / 10.** The stroke's wanted count is what a plant brush would give (`area / spacing²`), split 60% low, 30% mid and 10% tall.
  - **Low:** `drift()` points, each with its kind picked at random from the layer's list.
  - **Mid:** clumps of 3 to 5 plants of one kind, within one spacing of a centre picked like a drift point. The kind is picked per clump.
  - **Tall:** drift points, keeping only those at least 2× spacing from every other tall plant in the stroke. They are tried until the share is met or tries run out (10 per wanted plant).
  - The shares are constants, not a setting.
- **Plants keep their room (chosen after the mockup).** Candidates are kept in the order tall, mid, low. A candidate is dropped if it stands closer than 0.6 × the larger footprint radius to any plant kept so far in the stroke. In the mockup this kept every layer visible and stopped wide plants matting over the rest. The trade-off: a mix places about half the plants a single-plant stroke would at the tightest spacing. The check is within the stroke only: plants already in the garden are left alone, as a plant brush leaves them.
- **`spots()` returns the brush per point.** It returns `{ x, z, brush }`. Plant and other brushes fill in their own id. `paint()` writes `brush` to the item, and bases turn and scale on that plant's kind. One code path, so the cap and `full` flag work as before.
- **Mixes group in the brush bar.** `GROUPS` gains `['mix', 'Mixes']` after Plants. A mix's swatch is a conic split of up to three of its plants' colours (one from each layer), so it reads as a mix at a glance. The mockup shows this.
- **Unlocks after the trees.** The nine plants unlock at 76 to 92 and the mixes at 94, 96 and 98. Every existing milestone stays where it is, and each mix's plants unlock before it. "Everything unlocked" moves from 74 to 98.
  - *Alternative:* fit the plants and mixes in among the earlier milestones. This was rejected because it changes the existing milestone table and the unlock messages people have already seen.

## Risks / Trade-offs

- **Unlocked late.** Few players reach 76 sessions, let alone 98. The dev unlock-all still shows everything. This can move earlier later, as a change of its own.
- **Dense beds cost frames.** A whole garden painted at the tightest spacing could pass 2,000 plants and drop below 60 fps at Detail 3. The item cap still bounds it. This change adds no new speed promise.
- **Thin flowers read as dots from afar.** Verbena and yarrow are airy by nature and show as small dots of colour from the default camera. Their heads were enlarged in the spike, and the approval screenshots check them again.
- **Tests that list every brush.** `models.test.ts` (`PAINTED`) and the e2e gallery check build a model for every non-tool brush. Both must skip mixes, because a mix has no model. They pick up the nine new plants automatically.
- **The lawn's frame cost on other machines.** The measurement is on the reference M4 only. Weaker GPUs that were near their limit at Detail 3 could drop. Halving `SPRAYS_PER_CELL` back is a one-line fallback.
- **The lawn's look changes for everyone.** Unlike the plants and mixes, the denser lawn shows on every garden at once. The approval screenshots compare it before and after.

## Measurement (spike, 2026-12-26)

Chromium with Metal on the reference Apple M4, 1400×900 page, 2× pixels, the demo garden (40 trees, 2,000 plants). Each figure is three 3-second readings after a 4-second warm-up. The display ran at 75 Hz, so 75 is the ceiling.

| Lawn | L3 | L4 | L5 |
|---|---|---|---|
| Today (`[0, 5, 9, 14, 18]`, 0.3 × 0.32 m sprays) | 75 / 75 / 75 | 68 / 68 / 66 | 47 / 47 / 46 |
| Denser, lower (`[0, 10, 18, 26, 34]`, 0.3 × 0.2 m sprays) | 75 / 75 / 75 | 71 / 70 / 69 | 47 / 49 / 48 |

The denser lawn costs nothing measurable. The demo garden holds the 75 fps ceiling at the default level 3 and stays well above 30 fps at level 5. Task 4.1 measures again with the finished build.

Finished build (task 4.1), same method:

| Garden | L1 | L2 | L3 | L4 | L5 |
|---|---|---|---|---|---|
| Demo (40 trees, 2,000 plants) | 75 / 75 / 64 | 75 / 75 / 75 | 75 / 75 / 75 | 75 / 75 / 75 | 57 / 57 / 57 |
| Fresh all-grass garden, no items | 75 / 75 / 75 | 75 / 75 / 75 | 75 / 75 / 75 | 75 / 75 / 75 | 73 / 70 / 70 |

The demo garden holds 60 fps or more in every reading at every level up to 4, so `DEFAULT_DETAIL` stays 3, and 57 fps at level 5 is well above 30. A fresh garden, which is all grass and what a new visitor sees first, holds the ceiling to level 4. Headless Chromium without a GPU renders the doubled lawn much more slowly: e2e setup now writes storage from a cheap page so the app loads only once.

## Changes (2026-12-26, during implementation)

- "Finer bed grasses": the scenarios first said blades are no wider than 0.012 m and that Fountain grass's plumes hang lower at the tip than the base. `ribbon()` draws `width` to each side, so the approved blades are 0.022 m across; and in the approved mockup Fountain grass's plumes lean out at the ends of arching stems rather than hang tip-down. The scenarios now measure what was approved: no blade wider than 0.024 m at its base, and Fountain grass's plumes leaning further from upright than Feather grass's.
- "Grass field" is modified (found while building task 2.3): its Clumps scenario said sprays gather round their nearest clump centre, which a lawn spread over the whole cell can't keep. It now says each spray belongs to a clump and faces away from it.
- Footprints were fitted to the built plants' measured sizes, which run a little over the first estimates. Heuchera's flower stems were shortened so it stays within 0.5 m.
