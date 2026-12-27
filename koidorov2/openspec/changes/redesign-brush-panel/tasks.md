# Tasks

## 1. Mockup gate

- [x] 1.1 Make an HTML artifact mockup of the tabbed panel in light and dark. Show the Trees, Plants and Tools tabs, real avatar snapshots of a few trees, plants and one mix (taken from a throwaway spike of the avatar draw), a locked brush, a New mark on a closed tab, and the ink ring on the picked brush. Verify by **getting the user's approval before any later task starts**. Approved 2026-12-27 (https://claude.ai/artifact/8k3HL3TtkVZeruLzDYpXHV); avatars use the garden's cut-out leaf material (`withSway(…, cutOut)`), not the growing tree's, so crowns light as one volume

## 2. Remove the gallery

- [x] 2.1 Delete `gallery/index.html`, `src/gallery/`, the `koidorov2/gallery` entry in `../vite.config.ts`, the gallery link in `App.tsx`, and the `.gallery*` CSS. Delete the "gallery link" test in `App.test.tsx` and the `test.describe('the gallery')` block in `tests/e2e/koidorov2.spec.ts`. Verify that `bun run build` emits no `koidorov2/gallery/` page and that `bun run check` passes
- [x] 2.2 Remove `GardenView`'s `labels` prop, `spreadLabels`, the `Label` import, the `.garden-labels` CSS, and `scene.toScreen`, together with their tests in `GardenView.test.tsx`. Verify that `bun run check` (no unused code) and `bun run test` pass
- [x] 2.3 Move the two paper-grid e2e tests (light grid and dark grid) to the garden page: zoom out with the wheel until paper shows past the rim. Verify that both pass in `tests/e2e/koidorov2.spec.ts` (garden-look: Grid outside the garden, Light grid on dark paper)

## 3. Avatars

- [x] 3.1 Move GrowingTree's lights and material into one shared helper that `GrowingTree.tsx` calls. Verify that the existing "stands the growing tree on paper during Work" and dark-backdrop e2e tests still pass
- [x] 3.2 Write `avatarQueue(draw)` in `src/avatars.ts`: one draw per animation frame, a cache by id, removal on cancel, and `null` forever once draw fails to start. Test it in `avatars.test.ts` with a fake draw: "Opening Trees twice" draws no id twice, a cancelled id is never drawn, and a draw that throws gives `null` and is not retried (brush-panel: Avatars do not slow the page, Avatar fallback)
- [x] 3.3 Write the real WebGL draw: one shared alpha renderer at 128×128, models built at `DEFAULT_DETAIL`, bounding-sphere framing from the garden camera's direction, and a mix drawn as its `low[0]`, `mid[0]` and `tall[0]` together. Export `useAvatar(id)`. Verify with a unit test that the framing helper fits a 0.3 m and a 12 m box to the same share of the frame
- [x] 3.4 Measure on the M4 how long opening the Trees tab takes until all 19 avatars show, and the longest single draw. Record both in this design's Risks section. If any draw takes more than 100 ms, draw that kind at level 2 and measure again

## 4. Tabbed panel

- [x] 4.1 Turn `BrushBar` into tabs: a tablist in `GROUPS` order, one tabpanel, opening on `brush(picked).kind`, arrow, Home and End keys, and a New dot on any tab that holds a fresh brush. Rewrite `BrushBar.test.tsx` from groups to tabs. Verify there: "Switching tabs", "Screen reader", "Keyboard", "Picked tree", "New on a closed tab", "Locked bench", the existing Trees-order and Move tests run through the Trees and Tools tabs, and garden-painting "Mixes group"
- [x] 4.2 Show avatars on model and mix brushes, colour tiles on grounds, and line icons on tools, with the colour dot while an avatar is drawing or when there is no WebGL. Verify in `BrushBar.test.tsx` with `useAvatar` mocked: "Tools tab" (three distinct icons and no dot), "No 3D" (dots that can still be picked), and a model brush that shows an `img` once its avatar resolves
- [x] 4.3 Style the panel: the open tab as an ink pill, the picked brush as an ink ring, a faded avatar when locked, and a layout that fits in 460 px. Update the "paper page style" e2e tests to look for the ring and the tab pill (page-look: Open tab and picked brush)
- [x] 4.4 Add a `pickBrush(page, tab, name)` helper to `tests/e2e/koidorov2.spec.ts` and send every brush click through it. Add e2e tests: on the Trees tab, Phượng's and Mai's avatars are different images, each with non-transparent pixels ("Trees look different"); with `?unlock=all` at 1280×800, the Plants tab panel is no taller than 460 px ("Shorter panel"). Verify that the whole koidorov2 e2e suite passes

## 5. Checks and approval

- [x] 5.1 Run `bun run check`, `bun run test`, `bun run lint` and the koidorov2 e2e suite. All must pass, except for known failures unrelated to this change, which are named in the commit. Verify that `openspec validate redesign-brush-panel --strict` passes
- [x] 5.2 Take screenshots of each tab in light and dark with `?unlock=all`, and of a locked state at count 23. Verify by **the user's approval**. Approved 2026-12-27
- [x] 5.3 Delete the throwaway avatar spike from 1.1. Verify that no spike files remain (`git status`)

## Workflow follow-up

- Archive `round-bare-ground` first; it is complete but not yet archived.
- Archive this change after the user approves the built look.
