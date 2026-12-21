# Tasks

Each task starts with a failing test and ends green with a commit: `feat(koidorov2): … (spec: koidorov2/openspec/changes/add-gallery-and-pastel-look)`.

## 1. Mockup (gate)

- [x] 1.1 Publish an HTML artifact mockup: every brush colour shown raw vs. through the proposed `pastel()` (design §1 constants), the four grounds, the sky and hemisphere colours, and a sketch of the gallery layout with labels. Verify by **getting the user's approval before any later task starts**

## 2. Palette

- [x] 2.1 Add `koidorov2/src/palette.ts` with `pastel()` and the light constants (design §1, §4). Verify in `koidorov2/src/palette.test.ts`, over every hex literal used by the models, grounds and brushes: lightness lands in 45–90%, hue moves less than 10°, saturation never drops unless clamped by the band, a grey stays grey, and `#ffffff` passes through (Pastel palette, Colourful, hue kept)
- [x] 2.2 Apply `pastel()` in `build()` (`models.ts`) and `Sink.vertex()` (`detailed.ts`), and narrow `tint()` to 0.92–1. Verify in `koidorov2/src/models/models.test.ts`: every vertex colour of every `model(id, level)` and every `treeModel(species, stage, level)`, levels 1–5, has HSL lightness 45–90%, also after the darkest tint; the tint test's bound becomes 0.9; the level-1 vertex-count snapshot still matches (Pastel palette: Every model; Level 1 is the low-poly draft; Growing tree matches)
- [x] 2.3 Ground: pass `COLORS`/`RICH` through `pastel()`, write texels in sRGB (design §3), raise `DARKEST` to ~0.7 and narrow the mottle. Verify in `koidorov2/src/scene/ground.test.ts`: the mean lightness of a plain patch of each ground, at levels 1 and 3, is in 45–90%, and its hue is within 10° of the authored hex; the existing shade test still passes (Pastel palette; Ground shade under plants)
- [x] 2.4 Brush bar swatches use `pastel(b.color)`. Verify in `koidorov2/src/BrushBar.test.tsx` that the Soil swatch's background is the pastel soil colour, not `#c4a57c` (Swatches match the garden)

## 3. Light

- [x] 3.1 In `scene.ts`: pastel sky background and fog, sky-tinted hemisphere as the main light with a gentler sun, `NeutralToneMapping` from level 2, `sun.shadow.intensity` ~0.5, lawn `FIELD_COLORS` through `pastel()`. Verify: the shadow e2e in `../tests/e2e/koidorov2.spec.ts` gains a lower bound, so the shadow/sun ratio at levels 4 and 5 is between 0.6 and 0.8 relative to level 3; the level-1 exact-picture and grass e2e tests still pass (Soft light; Level 1 is the low-poly draft: Back to level 1)
- [ ] 3.2 `GrowingTree.tsx` uses the shared light constants and sky from `palette.ts`. Verify `koidorov2/src/App.test.tsx` still passes and, by screenshot during a running session, the timer tree matches the garden's light (Growing tree matches)

## 4. Gallery

- [ ] 4.1 Add `koidorov2/src/gallery/layout.ts` with `galleryLayout()` (design §5). Verify in `koidorov2/src/gallery/layout.test.ts`: it holds one item per model brush and one patch per ground brush from `BRUSHES`; adding a fake model brush adds it; groups run grounds, plants, trees, decorations, animals in brush order; no two footprints overlap; everything lies inside `±HALF`; two calls give identical gardens (Gallery page: A new brush is added; Grouped layout)
- [ ] 4.2 Add `toScreen()` to `createGardenScene` and an optional `labels` prop to `GardenView`, rendering a `<ul aria-label="Brushes">` positioned each frame (design §6). Verify in a new `koidorov2/src/GardenView.test.tsx` (scene mocked) that given labels it renders one list item per label with its name, and without labels it renders no list (Labels: Screen reader)
- [ ] 4.3 Move the Detail slider into `koidorov2/src/DetailSlider.tsx` and use it in `App.tsx`. Verify the existing Detail tests in `App.test.tsx` and the e2e Detail tests still pass unchanged
- [ ] 4.4 Add `koidorov2/gallery/index.html`, `koidorov2/src/gallery/main.tsx` and `Gallery.tsx` (GardenView in view mode with the layout's garden and labels, DetailSlider, back link `../`), small `.gallery` styles in `styles.css`, and `'koidorov2/gallery'` in `APPS` in `../vite.config.ts`. Verify with e2e tests in `../tests/e2e/koidorov2.spec.ts`:
  - on a fresh device `/koidorov2/gallery/` lists every brush name including Tre (at 30 sessions)
  - `/koidorov2/gallery` without a slash redirects
  - a left-drag moves the Phượng label, which stays inside the canvas
  - with saved Detail 2 the slider starts at 2; set to 5, `/koidorov2/` opens at 5
  - after opening, dragging and changing Detail, `koidorov2.garden` and `koidorov.state` in localStorage are byte-for-byte unchanged
  - the back link opens `/koidorov2/`

  (Gallery page, Labels: Turning the camera, Same drawing as the garden, Gallery detail, Gallery leaves saved data alone)
- [ ] 4.5 Add a "Gallery" link (`gallery/`) to the v2 page's stage bar. Verify in `App.test.tsx` that the link exists with that href, and in e2e that following it opens the gallery (Link from the garden)
- [ ] 4.6 Verify `bun run build` emits `dist/koidorov2/gallery/index.html` and `bun run preview` serves it

## 5. Integration and look review

- [ ] 5.1 Run `bun run check`, `bun run lint`, `bun run test` and `bun run test:e2e`; verify all pass and `/pomo/` e2e tests are unchanged
- [ ] 5.2 Take screenshots of the demo garden at the default level and at level 5, and of the gallery at levels 1 and 5. Tune only `palette.ts` constants if asked. Verify by **getting the user's approval** of the look as colourful, pastel and low contrast (Look approval; Level 5 matches the reference)

## Workflow follow-up

- Archive the change after the look is approved and integration checks pass.
