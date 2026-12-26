# Tasks

## 1. Mockup gate

- [x] 1.1 Create an HTML artifact mockup from a throwaway spike: the four new leaf shapes; the seven plants up close at Detail 3 and 5 from the default camera; a Tropical bed beside a single-plant Monstera drift, at the default and the tightest spacing; and the brush bar with Tropical bed in the Mixes group. Verify by **getting the user's approval before any later task starts**. Approved 2026-12-26 (https://claude.ai/artifact/8Z6in4tgRxdjmtaZwqPWA1), with tall mix plants kept two of their footprint radii apart and the paddle shown on narrow cards

## 2. Leaf shapes

- [x] 2.1 Capture a test of every existing cell's drawing calls (a recording `ctx` proxy, as "samples solid parts" does) while the texture is still 24 cells, and keep it passing through this group. Verify "Existing shapes unchanged" in `models/leaves.test.ts`
- [x] 2.2 Grow `ATLAS` to 1024 × 1792, add the `arrow` and `paddle` outlines and the `monstera`, `arrow`, `banded` and `paddle` cells at the end of `SHAPES`, each from a pure layout function. Verify in `models/leaves.test.ts`: "Monstera holes and splits", "Arrow lobes and veins", "Bands", "Paddle", the updated "seven rows of four cells", and the existing "keeps every shape inside the texture" and "never overlaps two shapes"

## 3. Plants

- [x] 3.1 Add the seven plant brushes (at 100 to 112) with their colours, footprints and level-1 drafts. Verify in `unlocks.test.ts`: "Tropical plants after the border mixes"; and in `models/models.test.ts` that the existing every-painted-brush checks (coloured, upright, inside its footprint, botanical band) pass for them at level 1
- [x] 3.2 Add the `stalkLeaf()` helper and detailed builds for Monstera, Anthurium, Alocasia, Caladium (two cards a leaf) and Calathea. Verify in `models/models.test.ts`: "Colours" (Anthurium, Caladium), "Forms" (Monstera, Alocasia), "Low, mid and tall" (the low three), and "Like the other plants" at levels 2 to 5
- [x] 3.3 Add detailed builds for Bird of paradise and Banana, with Banana's leaves bending in segments. Verify in `models/models.test.ts`: "Colours" (Bird of paradise), "Dark and light greens", "Forms" (Bird of paradise, Banana), "Low, mid and tall" (all seven), and "Like the other plants" at levels 2 to 5

## 4. Tropical bed

- [x] 4.1 Add the Tropical bed mix at 114. Keep tall mix plants at least two of their footprint radii apart as well as two spacings. Verify in `unlocks.test.ts`: "The mix comes last", "Plants first" and "Everything unlocked" at 114; in `App.test.tsx` that everything is unlocked at 114; in `BrushBar.test.tsx` "Mixes group" with four mixes; and in `garden.test.ts` "A tropical bed" and "Bananas stand apart", with "Tall plants stand alone" still passing
- [x] 4.2 Verify in `tests/e2e/koidorov2.spec.ts` that painting Tropical bed with the dev unlock-all leaves only its plants in the saved garden, and that the gallery shows the seven new plants and no mix

## 5. Checks and approval

- [x] 5.1 Run `bun run check`, `bun run test`, `bun run lint` and the koidorov2 e2e suite. All must pass, except for known failures unrelated to this change, which are named in the commit. Measure the demo garden with a Tropical bed added on the M4 at levels 3 to 5, as in `add-planting-mixes`, and record it in `design.md` (garden-detail: Smooth at the default level)
- [ ] 5.2 Take screenshots of the seven plants at Detail 3 and 5, a Tropical bed at Detail 3 and 5, the gallery and the brush bar. Verify by **the user's approval**
- [ ] 5.3 Delete the throwaway spike. Verify that `openspec validate add-tropical-plants --strict` passes

## Workflow follow-up

- Archive the change after the user approves the built look.
