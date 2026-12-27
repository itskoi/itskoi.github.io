# Proposal

## Why

The brush bar has grown to about 70 brushes (19 trees, 30 plants), shown at once as seven groups, so it is tall and pushes the garden off screen. Each brush is a coloured dot, so many trees and plants look the same until you read the label. The gallery page was built to judge models side by side. If the panel shows each model's own picture, the gallery is no longer needed, and the user asked for it to go.

## What Changes

- **BREAKING**: Remove the gallery page at `/koidorov2/gallery/`, its link on the v2 page, its layout code and its build entry. The URL will return a not-found page.
- Redesign the brush bar as a tabbed panel. A row of category tabs (Ground, Plants, Mixes, Trees, Decorations, Animals, Tools) shows one category at a time. It opens on the picked brush's category. A tab holding a New brush carries a New mark. Size, spacing, undo and redo stay below the tabs.
- Each model brush (plant, tree, decoration, animal) shows an avatar: a small snapshot of its own 3D model, drawn once by the garden's renderer and kept for the visit. A mix's avatar shows one plant from each of its layers standing together. Grounds keep a colour tile. Eraser, Select and Move get line icons.
- A locked brush keeps its faded look and its "at N" label. The picked brush gets an ink ring instead of a filled dark pill, so its avatar stays visible.
- Rewrite the e2e tests that used the gallery (the paper-grid checks) so they run on the garden page. Delete the tests for the gallery alone.

## Capabilities

### New Capabilities
- `brush-panel`: how the Edit-mode brush panel is laid out and shown: category tabs, avatars, tool icons, the locked look, New marks and the picked mark.

### Modified Capabilities
- `model-gallery`: every requirement is removed, because the page is gone.
- `garden-look`: "Swatches match the garden" is narrowed to ground tiles. Model brushes now show avatars, which are covered in `brush-panel`.
- `garden-painting`: "Mix brushes" now says Mixes is a tab and drops the "Not in the gallery" scenario.
- `garden-view`: "Camera" now places the Move tool under the Tools tab.
- `page-look`: the paper style applies to the v2 page alone, since there is no gallery. The open tab is drawn as an ink pill, and the picked brush as an ink ring.

## Impact

- Code: `src/BrushBar.tsx` and its test, a new `src/avatars.ts` (offscreen snapshot cache) with its test, `src/styles.css`, and `src/App.tsx` (drop the gallery link). `src/GardenView.tsx` loses `labels`, `spreadLabels` and the `Label` import. `src/scene/scene.ts` loses `toScreen` if nothing else uses it.
- Deleted: `gallery/index.html`, `src/gallery/` (Gallery, layout and their test), and the gallery CSS.
- Config: `../vite.config.ts` drops the `koidorov2/gallery` entry.
- Tests: `src/App.test.tsx` (gallery link test), `src/GardenView.test.tsx` (label tests), and `../tests/e2e/koidorov2.spec.ts` (the gallery block, brush clicks that now go through a tab first, and the grid tests moved to the garden).
- No change to saved data, unlocks, the timer or `/pomo/`.
