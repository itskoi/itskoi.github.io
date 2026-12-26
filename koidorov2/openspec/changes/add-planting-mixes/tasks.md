## 1. Mockup gate

- [x] 1.1 Create an HTML artifact mockup from a throwaway spike: the new plants and grasses up close; the lawn before and after; a bed of each mix beside a single-plant Feather grass drift, at the default and the tightest spacing, at Detail 3 and 5, as planned and with plants keeping their room; and the brush bar with its Mixes group and split swatches. Verify by **getting the user's approval before any later task starts**. Approved 2026-12-26 (https://claude.ai/artifact/SZ9YTp3rvnSWmiLCECghUM), after adding eight border plants and a daisy for colour, finer bed grasses, and a denser, lower lawn at the user's request; plants keep their room

## 2. Plants, grasses and lawn

- [x] 2.1 Add the nine plants' brushes (at 76 to 92), footprints, level-1 drafts and detailed builds, with the `mound`, `heads`, `ball` and `daisy` helpers in `detailed.ts`. Verify in `models/models.test.ts`: "Flower colours", "Heuchera's leaves", "Low, mid and tall", and "Like the other plants" (the existing every-painted-brush checks now cover them). Verify in `unlocks.test.ts`: "Border plants after the garden trees"
- [x] 2.2 Make the bed grasses finer, with plumes on thin stems and a `droop` option for fountain grass. Verify "Finer and fuller" and "Plumes" in `models/models.test.ts`
- [x] 2.3 Double the lawn sprays, spread them over the cell and keep them inside it, lower `fieldSpray`, give the lawn tuft 14 finer blades, and add the grain and patches to Grass ground. Verify "Twice as dense" and "Inside the cell" in `scene/grass-field.test.ts`, "Low sprays" in `models/models.test.ts`, "Fine blades" in `models/leaves.test.ts` and "Grain on the grass ground" in `scene/ground.test.ts`, with "Olive lawn", "Clumps" and "Grass field is stable" still passing

## 3. Mixes

- [x] 3.1 Add the `mix` kind and the three mixes to `brushes.ts` (at 94, 96 and 98, treated as plants by `strokeOptions`). Make `models.test.ts` `PAINTED` and the e2e gallery check skip mixes. Verify in `unlocks.test.ts`: "Mixes after the plants", "Plants first" and "Everything unlocked" at 98, and in `App.test.tsx` that everything is unlocked at 98
- [x] 3.2 Have `spots()` return the brush per point, and add the layered mix scatter with room-keeping in `garden.ts`. Verify in `garden.test.ts`: "Only its own plants", "Layer counts", "Mid plants in drifts", "Tall plants stand alone", "Plants keep their room", "No denser than a plant", "Saved as plants" (items carry plant ids; one undo step removes them), "Erasing part of a bed" and "Item cap"
- [ ] 3.3 Add the Mixes group and split swatches to `BrushBar.tsx`. Verify "Mixes group" in `BrushBar.test.tsx`. Verify in `tests/e2e/koidorov2.spec.ts` that painting Dry meadow with the dev unlock-all leaves only its plants in the saved garden, and that the gallery shows the new plants and no mix ("Not in the gallery")

## 4. Checks and approval

- [ ] 4.1 Run `bun run check`, `bun run test`, `bun run lint` and the koidorov2 e2e suite. All must pass, except for known failures unrelated to this change, which are named in the commit. Measure the demo garden's frame rate on the M4 at levels 3 to 5 as in Measurement, and record it in `design.md` (garden-detail: Smooth at the default level)
- [ ] 4.2 Take screenshots of the new plants and grasses, the lawn before and after (including a path edge), a bed of each mix at Detail 3 and 5, and the brush bar. Verify by **the user's approval**
- [ ] 4.3 Delete the throwaway spike. Verify that `openspec validate add-planting-mixes --strict` passes
