# Design

## Context

See proposal.md for why. The code involved today:

- **Palette.** `src/palette.ts` holds the look: `SKY #e6eef6`, `SKY_LIGHT #eef4ff`, `GROUND_LIGHT #efe4d2`, `SUN_LIGHT #fff3dc`, `HEMI_INTENSITY 1.2`, `SUN_INTENSITY 1.25`. `pastel()` lifts saturation (`×1.15 + 0.05`, capped at 0.85) and maps lightness to `0.52 + l·0.36`. White passes through untouched, because it is the "no tint" multiplier. `deepen()` moves a colour toward `SHADE_FLOOR 0.5`, and bark shading uses it.
- **Callers of `pastel()`.** These are `models.ts` `build()` (every level-1 and decoration part), `detailed.ts` `Sink` (soft colours, bark, non-raw cards), `ground.ts` `bytes()` (ground texels, `lift` flag), `scene.ts` (the slab), and `BrushBar.tsx` (swatches). `GrowingTree.tsx` imports `SKY` and the lights, but not `pastel()`.
- **Scene.** `scene.ts` sets `scene.background` and `Fog(SKY, 45, 90)`, a camera with `far 200` that orbits up to 60 m out, and a slab `BoxGeometry(HALF·2, 1, HALF·2)` at `y −0.52`, coloured `pastel('#8a6a48')`.
- **Ground.** `ground.ts` has `COLORS` (levels 1–2) and `RICH` (smooth ground, level 3 and up). Soil is index 0: `#c4a57c` and `#8a6848`.
- **Spike, 2026-12-25.** A throwaway patch of the values below was screenshotted on the gallery and on the lawn garden at Detail 5, then reverted. Clamping at 20% or at 35% looked the same: only the dark `RICH` soil decided how dark the garden read.

## Goals / Non-Goals

**Goals:** to change only constants, one palette function and three scene objects (background and fog, grid, slab). One commit each, each with a test.

**Non-Goals:**

- Baked shade (change 2), leaf shapes and UI type and colour (change 3).
- Any new rendering pass or post-processing, and any new dependency.
- Tone mapping and shadow-map settings.
- Lawn colours (`LAWN`, already raw) and the jx3d exemptions.

## Decisions

### 1. `pastel()` becomes `paint()`: clamp, don't lift

```ts
export const BAND = { min: 0.2, max: 0.92 }
export function paint(color: string | Color): Color {
  const c = new Color(color)
  if (c.getHex() === 0xffffff) return c
  c.getHSL(hsl, SRGBColorSpace)
  return c.setHSL(hsl.h, hsl.s, Math.min(BAND.max, Math.max(BAND.min, hsl.l)), SRGBColorSpace)
}
```

`SHADE_FLOOR` becomes `BAND.min`, so `deepen()` can shade bark down to the band's floor. The rename is mechanical across the five callers and their tests. A function named `pastel` that no longer makes colours pastel would mislead the next reader.

*Alternatives:*

- **A gentler lift (into 35–90%).** In the spike it looked the same as 20%, and it still blocks the darks the user wants.
- **Delete the function and use raw colours.** The callers would lose the one place to tune the look, and colours brighter than white (tints above 1) would not be clamped.

### 2. Paper and white light

These `palette.ts` constants change:

- `SKY` → `#f5f1e7`, which is the paper.
- `SKY_LIGHT` → `#ffffff`.
- `GROUND_LIGHT` → `#f5f1e7`.
- `SUN_LIGHT` → `#ffffff`.

The intensities stay. The shadow e2e test measures a ratio between shade and sun, and it held its 60–80% under white light in the spike. `GrowingTree.tsx` picks up the paper through `SKY` with no edit.

### 3. Fog and grid

- **Fog.** `Fog(SKY, 45, 90)` becomes `Fog(SKY, 60, 150)`. The paper beyond the garden then shows grid lines out to about 60 m before they fade, and the garden itself (at most about 50 m from the camera) stays clear.
- **Grid.** `GridHelper(240, 120, '#c9bfa8', '#d9d1bf')`: 2 m cells, which is twice the garden's cell size, so the grid does not compete with painted cells.
- **Grid placement.** The grid sits at `y −0.22`, just under the slab, so the slab covers it inside the garden. `LineBasicMaterial` takes fog, so the fade needs no code of its own.

*Alternative:* a shader-drawn grid on a big plane, with its own distance fade. That is more code than `GridHelper` plus fog, which the spike showed is enough.

### 4. Thin slab and paler soil

- **Slab.** It becomes `BoxGeometry(HALF·2, 0.2, HALF·2)` at `y −0.12`, so its top stays 0.02 m under the ground plane as it does now. Its colour is `paint('#b89a72')`.
- **Soil.** `RICH[0]` (soil) changes from `#8a6848` to `#c4a682`, which is 63% lightness. Without the pastel lift, `#8a6848` drew at 41% and filled the gallery with dark chocolate.
- **Other grounds.** Their `RICH` colours (water, path, gravel) are left alone; the spike showed them reading well.

## Risks / Trade-offs

- **[Level-1 and decoration colours authored for the lift may look dull or dark without it.]** → The mockup and the look-approval task show the gallery at Detail 1, 3 and 5. Any colour that needs it is re-authored there, within the band.
- **[Band checks in the tests pin the old numbers.]** These sit in `palette.test.ts`, `models.test.ts` (lines 86–101) and `ground.test.ts` (line 43). → Move them to the 20–92% band in the same commit as `paint()`. The e2e light and shadow checks are ratios, so they should pass unchanged. If one fails, that is a real regression, not a baseline to update.
- **[`reshape-trunks-and-calm-wind` also changes "Pastel palette" and has not been archived.]** → Task 0.1 archives it once the user approves it. This change's delta is written against the spec as it stands after that archive.

## Migration Plan

Nothing is stored, so there is nothing to migrate. Rollback is a revert of this change's commits.
