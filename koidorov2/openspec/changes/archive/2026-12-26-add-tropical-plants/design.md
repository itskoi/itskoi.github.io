# Design

## Context

- Plants have a level-1 draft in `BUILDERS` (`models.ts`), a detailed build in `PLANTS` (`detailed.ts`) made of `Sink` cards, and a `FOOTPRINT`. `model()` bakes shade into everything in `PLANTS`. The model tests check every painted brush (`PAINTED`) for colour, uprightness, the botanical band (lightness 20–92%) and footprint at every level, so new plants are covered as soon as they are brushes.
- Cards show one cell of the leaf texture (`leaves.ts`). Cells are drawn white and grey, and colour comes from the vertex colour, so a card's colour is the vertex colour times the cell's grey. One card can be lighter or darker in places, but it cannot change hue.
- The texture is 1024 × 1536: 4 × 6 cells of 256 px. 21 of the 24 cells are used. All cells are drawn from one seeded random stream, in `SHAPES` order.
- Broad leaves are drawn by `drawSprig()` from `Blade`s: an `outline()` per `Outline` kind, then `veins()`, which draws veins 12 grey levels paler than the blade (`VEIN_LIGHT`). The existing broad-leaf cells are sprigs of several small leaves along a stalk, which suits tree crowns but not a plant whose single leaf is 0.3–1.2 m long.
- Mixes are data (`{ kind: 'mix'; low; mid; tall }`). The layered scatter, room-keeping, brush bar group and split swatch already work for any mix.
- Unlocks run to 98 (Cottage border). `nextUnlock` and `crossed` work from `at` alone.

## Goals / Non-Goals

**Goals:**
- Seven tropical plants that read as their species from the default camera at Detail 3: big split leaves, arrow leaves, bands, paddles, and flower colour where the species has it.
- One Tropical bed stroke paints a layered, believable bed.

**Non-Goals:**
- Leaves that flutter in the breeze, torn banana leaves, purple leaf undersides on Calathea.
- Banana as a tree brush, or Vietnamese names: they are garden plants with English names, like the border plants.
- Changing any existing plant, shape or milestone.

## Decisions

- **Four new single-leaf cells, one leaf per cell.** Each new cell holds one large leaf filling the cell, so a card is one leaf on its own stalk.
  - `monstera`: a broad heart-shaped leaf. About seven slits a side run in from the edge toward the midrib, and a row of oval holes sits between the slit ends and the midrib. Slits and holes are cut out after the fill (`destination-out`), so the existing alpha test makes them see-through.
  - `arrow`: a new `arrow` outline, an arrow-shaped (sagittate) leaf whose two back lobes reach below the stalk point. Its blade is drawn mid-grey (about 140) and its midrib and side veins near-white, so the veins stand about 100 grey levels above the blade. A pale vertex colour then gives a dark leaf with pale veins (Alocasia), and a dark one keeps them quieter (Anthurium).
  - `banded`: an `oval` leaf whose halves carry alternating lighter and darker feathered bands between the side veins, the Calathea pattern. Bands are the same hue, so they survive the colour multiply.
  - `paddle`: a new `paddle` outline, blunt at both ends, drawn to fill its cell's width, with a midrib and many fine side veins running out almost square to it. Cards that show it are about 3.5 × as tall as wide, so the leaf on screen is long and narrow while the card wastes few see-through pixels and keeps the footprint tight (the footprint test measures card corners).
  - Each cell's layout is a pure function (like `sprig()`, `veins()` and `tuftLayout()`), so `leaves.test.ts` checks the layout data, not pixels.
  - *Alternative:* reuse `heart` and `oblong`. Rejected: those cells are sprigs of small leaves, and a 0.4 m Alocasia leaf drawn from a sprig reads as a twig.
- **One more texture row.** `ATLAS` grows to 1024 × 1792 (4 × 7 cells), which holds the four shapes with three cells to spare. The new shapes go at the end of `SHAPES` and are drawn after the existing ones, so every existing cell keeps its place and its slice of the random stream and is drawn exactly as before. WebGL 2 handles the non-power-of-two size with mipmaps.
  - *Alternative:* keep 24 cells and draw only three shapes. Rejected: Banana and Bird of paradise need the paddle, and the other three have no good stand-in.
- **Caladium's two colours are two cards.** Because a card can't change hue, each Caladium leaf is a green `arrow` card with a smaller pink or white `arrow` card just in front of it, about 70% of its size. This is the only plant that needs it.
- **Builds.** Small helpers in `detailed.ts` beside `mound()` and `heads()`:
  - `stalkLeaf()`: a stalk (a thin cylinder) from the base out to a point, ending in one leaf card facing out and up. Monstera, Alocasia, Anthurium, Caladium, Calathea and Bird of paradise are mostly this, with different stalk heights, leans and counts.
  - Anthurium's spathe is a small red `arrow` card behind a yellow cone spike; Bird of paradise's flower is a grey-green cone beak with orange `petal` cards and one blue one.
  - Banana: a tapering green cylinder trunk (the leaf sheaths), and `paddle` cards from its top. Each long leaf is two or three `paddle`-tipped segments bending down, as `strap()` bends Screw pine leaves, so it arches instead of standing as a flat board.
  - Card counts per level follow the border plants, kept low because the leaves are big:

  | Plant | Height (m) | Footprint radius (m) | Leaves at L2–L5 |
  |---|---|---|---|
  | Monstera | 1.0 | 0.6 | 9, 11, 13, 15 |
  | Anthurium | 0.5 | 0.3 | 8, 10, 12, 14, plus 3–5 spathes |
  | Alocasia | 1.2 | 0.45 | 5, 6, 7, 8 |
  | Caladium | 0.45 | 0.3 | 10, 12, 14, 16 (each two cards) |
  | Calathea | 0.6 | 0.3 | 10, 12, 14, 16 |
  | Bird of paradise | 1.3 | 0.45 | 8, 10, 12, 14, plus 2–3 flowers |
  | Banana | 2.6 | 1.0 | 7, 8, 9, 10 |

  Footprints are fitted to the built plants' measured size during the build, as for the border plants.
- **Colours** sit in the botanical band. Alocasia's leaf is the darkest green that stays at or above 20% lightness after the grey multiply; Banana's is a light yellow-green; Monstera between. Anthurium red `#c8283a`, Caladium pink `#e58aa6` and white `#efe9e4`, Bird of paradise orange `#e8862a` and blue `#3d5fb0`.
- **Level-1 drafts** from today's primitives: flattened icosahedra for leaf masses, cones and cylinders for stalks, trunk and flowers, as the border plants do.
- **Tropical bed** (`id: 'tropical'`, at 114): low Caladium, Anthurium, Calathea; mid Alocasia, Monstera, Bird of paradise; tall Banana. It uses the existing 60 / 30 / 10 shares and room-keeping. Banana's 1.0 m radius means nothing lands within 0.6 m of a banana, which matches its overhanging crown. Its swatch is the existing conic split.
- **Unlocks** continue one every two sessions after Cottage border, in the order the user named the plants: 100 Monstera, 102 Anthurium, 104 Alocasia, 106 Caladium, 108 Calathea, 110 Bird of paradise, 112 Banana, 114 Tropical bed. Every milestone already in the table stays where it is.

## Risks / Trade-offs

- **Big leaves cost fill rate.** Banana and Monstera leaves cover far more pixels per card than border plants, and overlapping see-through cards are the expensive case. → The checks task measures the demo garden with a Tropical bed added; if Detail 3 drops below 60 fps, the fallback is fewer leaves per level.
- **Banana in a single-plant stroke.** A plant brush doesn't keep room, so Banana at the tightest spacing (0.21 m) makes a dense 2.6 m thicket. → Accepted: Fountain grass already overlaps that way, and the item cap bounds it. The Tropical bed keeps room.
- **Unlocked very late.** Few players reach 100 sessions. → The dev unlock-all shows everything; moving them earlier can be its own change.
- **Flat cards from the side.** A single big leaf card reads as a sliver edge-on. → Leaves are turned to many headings around each plant, and the mockup checks the default camera angle.
- **Tests that pin the texture.** `leaves.test.ts` pins `ATLAS` at 1024 × 1536 and "six rows of four cells". → Updated to seven rows in the same task that adds the shapes.

## Changes (2026-12-26, mockup)

- **Tall mix plants keep apart by crown size.** With the existing rule (tall plants two spacings apart), a Tropical bed at the default spacing came out as a banana grove: Banana's 1.2 m radius dwarfs a 0.45 m spacing. A tall plant now also keeps at least two of its own footprint radii from every other tall plant in the stroke. Allium and Coneflower are unaffected at every spacing; Verbena and Red hot poker get a little sparser at the tightest spacings. "Tall plants stand alone" still holds. The Tropical bed mix gains a "Bananas stand apart" scenario.
- **The paddle is drawn wide and shown on narrow cards** (see Decisions), and its scenario now measures the leaf as shown.
- **Measured sizes.** Built and fitted: Monstera 0.85 m tall, radius 0.7 m; Anthurium 0.47, 0.3; Alocasia 1.04, 0.45; Caladium 0.37, 0.3; Calathea 0.48, 0.35; Bird of paradise 1.21, 0.35; Banana 2.2, 1.2 (trunk 1.3 m, leaves 1.1–1.35 m arching over three cards). Monstera's leaves are held out and tipped down so they face out as well as up.

## Measurement (task 5.1, 2026-12-26)

Headless Chromium with Metal (ANGLE) on the reference Apple M4, 1400×900 page, 2× pixels. Each figure is three 3-second readings after a 4-second warm-up. Headless frames are capped at 60, so 60 is the ceiling here (the earlier figures in `add-planting-mixes` were taken on a 75 Hz display, so they are not directly comparable).

| Garden | L3 | L4 | L5 |
|---|---|---|---|
| Demo (40 trees, 2,000 plants) | 60 / 60 / 60 | 46 / 44 / 43 | 34 / 33 / 32 |
| Demo plus a 12 m Tropical bed at the largest brush (112 more plants, 13 bananas) | 60 / 53 / 60, then 60 / 60 / 60 twice | 40 / 41 / 42 | 32 / 32 / 31 |

The demo garden itself is unchanged by this change and still holds the ceiling at the default level 3. With a large Tropical bed added, level 3 held 60 in eight of nine readings; the one dip to 53 did not recur in six more, so it reads as noise. Level 4 drops by about 4 fps and level 5 by about 1, staying above 30. `DEFAULT_DETAIL` stays 3. If big tropical beds prove costly on weaker GPUs, the fallback is fewer leaves per level.
