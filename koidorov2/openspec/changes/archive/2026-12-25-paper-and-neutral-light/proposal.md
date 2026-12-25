# Proposal

## Why

The user wants the garden to look like dreamscape.garden: a botanical study model on drawing paper, under neutral light, with real darks. Today it is a pastel toy: a blue sky, a 1 m brown slab, a warm tinted light, and a palette that lifts every colour into 52–88% lightness. The comparison report (claude.ai artifact "koidorov2 vs dreamscape.garden: art comparison", 2026-12-25) ranks the backdrop and the light as the two changes that move the look most for the least code. This is the first of three changes; depth (baked shade) and leaves with veins follow.

## What Changes

- **Paper backdrop.** Sky and fog become paper `#f5f1e7`. A faint grid lies on the paper around the garden and fades into it with distance. The soil slab gets thin (0.2 m) and soil-tan, so the garden reads as a model on a table.
- **Neutral light.** Sun and sky light become white; the ground bounce becomes paper. Intensities stay, so shadows keep their 60–80% softness.
- **Botanical palette.** `pastel()` becomes `paint()`: it keeps each colour's hue and saturation and only clamps lightness into 20–92%, instead of lifting it into 52–88%. Authored colours show as authored. **BREAKING** (look only): every model, ground and swatch changes colour, and the pastel look's approval is replaced by a new one.
- **Paler soil.** The level-3-and-up soil is re-authored from `#8a6848` to `#c4a682`, so open soil does not read as chocolate once the lift is gone.

## Capabilities

### New Capabilities
None.

### Modified Capabilities
- `garden-look`: the pastel band and the tinted soft light give way to a botanical band (20–92%, hue and saturation kept), white light and a paper backdrop with a grid; the look needs a new approval.

## Impact

- Code: `src/palette.ts` (constants, `pastel` → `paint`, `SHADE_FLOOR`), its callers `src/models/models.ts`, `src/models/detailed.ts`, `src/scene/ground.ts`, `src/scene/scene.ts`, `src/BrushBar.tsx`; the grid, fog and slab in `src/scene/scene.ts`; the soil hex in `src/scene/ground.ts`. `src/GrowingTree.tsx` follows `SKY` with no edit.
- Tests: `src/palette.test.ts` and the band checks in `src/models/models.test.ts` move to the new band; the shadow and soil-brightness e2e checks in `../tests/e2e/koidorov2.spec.ts` must still pass.
- No new dependencies. Saved data unchanged. `/pomo/` and the site unchanged.
- Depends on `reshape-trunks-and-calm-wind` being archived first: both change the `garden-look` "Pastel palette" requirement.
