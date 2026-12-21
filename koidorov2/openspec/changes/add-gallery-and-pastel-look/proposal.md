# Proposal

## Why

There is no way to see every brush model side by side: locked ones only appear after many sessions, and tuning how models look means painting a garden by hand. The garden also reads dark and contrasty (deep earthy greens and browns, ACES tone mapping, strong sun against a weak sky light), while the wanted look is soft, colourful and pastel.

## What Changes

- New page at `/koidorov2/gallery/` that shows every model brush (plants, trees, decorations, animals) and every ground in one 3D scene, laid out on a shelf grid with a name label on each, regardless of what the user has unlocked. It has the same Detail slider (1–5) as the garden and uses the garden's own scene, so it shows exactly what the garden draws. It reads and writes nothing in saved garden or timer data (the Detail preference is shared).
- A small link to the gallery from the v2 page.
- A pastel palette: every model, ground, grass-blade and sky colour passes through one palette function that lifts lightness into a pastel band, keeps or raises saturation, and narrows the gap between darkest and lightest colours. Brush bar swatches use the same function so they match what is drawn.
- Softer light: a brighter, sky-tinted hemisphere light, a sun that no longer dominates it, lighter shadows, and a tone mapping that keeps hues instead of ACES's contrast curve. Applies at every Detail level.
- Level 1 keeps its shapes and triangle counts; only its colours change. **BREAKING** (look only): the level-5 look approved in `add-garden-detail` is replaced and needs a new approval.

## Capabilities

### New Capabilities
- `model-gallery`: a page that shows every brush model and ground in one 3D scene with labels and a Detail slider, independent of unlocks and saved data.
- `garden-look`: the garden's palette and lighting — pastel, colourful, low contrast — applied to models, ground, grass, sky, swatches, and the growing tree.

### Modified Capabilities
- `garden-detail`: "Level 1 is the low-poly draft" no longer means pixel-identical colours, only the same shapes and triangle counts; "Level 5 matches the reference" is judged against the new pastel look.

## Impact

- Code: new `koidorov2/gallery/index.html` and `koidorov2/src/gallery/`; new `koidorov2/src/palette.ts`; colour entry points in `src/models/models.ts`, `src/models/detailed.ts`, `src/scene/ground.ts`, `src/scene/scene.ts`, `src/GrowingTree.tsx`, `src/BrushBar.tsx`; a link in `src/App.tsx`.
- Build config: `../vite.config.ts` gains the gallery entry in `rollupOptions.input`.
- Tests: unit tests for the palette and gallery layout; e2e for the gallery page; existing shadow and level-1 e2e tests must still pass under the new light.
- No new dependencies. Saved data formats unchanged. `/pomo/` unchanged.
