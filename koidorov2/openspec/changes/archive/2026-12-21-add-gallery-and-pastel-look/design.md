# Design

## Context

See proposal.md for why. What the code does today:

- **Colours are scattered hex literals.** Level-1 models get vertex colours in `build()` (`src/models/models.ts`); level 2–5 models in `Sink.vertex()` (`src/models/detailed.ts`), fed by `shade(hex, factor)`, which also bakes crown light into the colour (so crowns get darker than their authored hex). Grounds use `COLORS`/`RICH` in `src/scene/ground.ts`; the lawn uses `FIELD_COLORS` in `scene.ts`; per-item `tint()` multiplies by 0.86–1.
- **The ground is drawn darker than authored.** `groundPixels` writes `Color.r * 255` into an `SRGBColorSpace` texture, but a `Color` built from hex holds *linear* values, so `#9cbf7a` grass shows at about `#5a8a3a`. That is a big part of why the garden reads dark and contrasty.
- **Light.** `HemisphereLight('#f4f1e6', '#7d8f6a')` and a sun; from level 2, ACES tone mapping with sun 2.6 against hemi 1.2 and a dark `#4a5a3a` ground colour. Shadows from level 4 at full intensity. `GrowingTree.tsx` repeats its own lights and background.
- **Scene API.** `createGardenScene(canvas, onStroke)` returns `{ update, destroy }`; `GardenView` wraps it. The garden is 32 m square (`HALF = 16`).
- **Pages.** `../vite.config.ts` lists apps in `APPS`; each entry gets a build input and a no-slash redirect.
- Three is r188: `NeutralToneMapping` and `LightShadow.intensity` exist.

## Goals / Non-Goals

**Goals:**
- One place to tune the whole palette, one place for the light.
- The gallery reuses the garden scene unchanged in how it draws, so "what the gallery shows" and "what the garden shows" cannot drift.

**Non-Goals:**
- No gallery-only features: no per-model turntables, search, filters, unlock info, or a model inspector.
- No re-authoring of individual model hex values (the palette function does the lift); targeted hex tweaks only if the look review asks for them.
- No change to the v1 `/pomo/` look or shared v1 styles.

## Decisions

### 1. One `pastel()` function at the vertex-colour sinks, not hand-edited hexes
New `src/palette.ts` exports `pastel(color: string | Color): Color`. In sRGB HSL it keeps the hue, raises saturation a little (`s' = min(0.85, s * 1.15 + 0.05)` for non-greys), and maps lightness linearly into the pastel band (`l' = 0.52 + l * 0.36`, so 0→0.52, 1→0.88). Greys (`s < 0.06`) keep `s`. Pure white passes through unchanged: in this code white is the "no tint" multiplier (lawn blade vertices, untinted instance colours), not a drawn colour.

It is applied where colours become vertex data, so baked crown shading is lifted too:
- `build()` in `models.ts` (every level-1 model and the timer tree's early stages),
- `Sink.vertex()` in `detailed.ts` (every level 2–5 model),
- ground `COLORS`/`RICH`, lawn `FIELD_COLORS`, and the brush bar swatch (`#${pastel(b.color).getHexString()}`).

Alternatives: re-author ~90 hex literals by hand (many places to keep consistent, no single knob); a post-process shader pass (affects UI rings and costs a full-screen pass). The constants above are starting points; the look review tunes them in this one file.

### 2. Keep the band after tint and shade
`tint()` narrows to 0.92–1 so a 52% colour stays above 45% after the per-item multiply. Ground shade's floor `DARKEST` rises from 0.45 to about 0.7 and the mottle range narrows (about 0.92–1.06), so ground patches and shade stay soft. Shade remains (garden-detail requires it), just gentler.

### 3. Fix the ground's colour space
Write ground texels from `color.getRGB(target, SRGBColorSpace)` so the texture holds sRGB values as its `colorSpace` declares. Separately from the palette, this alone lifts the ground to its authored lightness. `RICH` stays a separate, slightly deeper set for smooth ground, also through `pastel()`.

### 4. Light: bright sky fill, gentle sun, Neutral tone mapping
Shared light constants live in `palette.ts` (`SKY`, `SKY_LIGHT`, `GROUND_LIGHT`, intensities) and are used by `scene.ts` and `GrowingTree.tsx`:
- Background and fog a pastel sky (around `#e6eef6`).
- Hemisphere: sky-tinted `#eef4ff` over a warm pastel ground `#efe4d2`, the main light (~2.0); sun warm white at about half the hemisphere's weight. This lowers the lit/unlit gap that makes contrast.
- From level 2, `NeutralToneMapping` instead of ACES: it keeps hue and saturation near the input instead of ACES's contrast curve and hue shift. Level 1 keeps no tone mapping.
- Shadows (level 4+): `sun.shadow.intensity` about 0.5, tuned so the existing e2e reads shadow/sun between 0.6 and 0.8.

Alternative: AgX tone mapping — softer, but it desaturates, which fights "more colourful".

### 5. Gallery = the garden scene with a generated garden
`src/gallery/layout.ts` exports `galleryLayout(brushes = BRUSHES)` returning `{ garden: Garden, labels: { id, name, x, y, z }[] }`:
- Floor: soil everywhere. Grounds: one 2×2 m patch per ground brush along the front row.
- Then one row per kind (plants, trees, decorations, animals) in brush-list order, each item spaced by its `FOOTPRINT.radius` plus a 0.6 m gap, rows spaced by the larger radius of neighbouring rows, the whole block centred. Every item gets `scale: 1`, `turn: 0` and a fixed seed, so the page looks the same every visit.
- Label point: above the model at `FOOTPRINT.height + 0.3`; for grounds, the patch centre at 0.2 m.
- Rows fit easily: the tree row is about 20 m wide and all rows about 14 m deep, inside 32 m.

The page renders `<GardenView mode="view" … onStroke={noop}>` with that garden, so models, light, motion and Detail behave exactly as in the garden, and the left button only orbits (spec: Same drawing as the garden).

Alternative: a separate gallery scene — duplicates lights/materials and drifts from the garden.

### 6. Labels: scene exposes `toScreen`, GardenView positions them
`createGardenScene` gains `toScreen(x, y, z): { x: number; y: number } | null` (CSS px within the canvas, `null` behind the camera). `GardenView` gains an optional `labels` prop; when given it renders them as a `<ul aria-label="Brushes">` of absolutely positioned `<li>`s over the canvas and moves them each frame from its own rAF via refs (no React re-render per frame). The garden page passes no labels, so nothing changes there. Animals are labelled at their home spot; they wander near it.

Alternative: three's `CSS2DRenderer` — another renderer and DOM layer inside the scene for the same result.

### 7. Detail slider shared as a component
The slider markup moves from `App.tsx` into `src/DetailSlider.tsx` (label "Detail", 1–5, calls `saveDetail`), used by the garden and the gallery. Both read `loadDetail()` on open, so the preference is shared (spec: Gallery detail).

### 8. Page wiring
- `koidorov2/gallery/index.html` (same fonts/meta pattern as `koidorov2/index.html`) loads `/koidorov2/src/gallery/main.tsx`, which mounts `Gallery`.
- `../vite.config.ts`: add `'koidorov2/gallery'` to `APPS` — that gives both the build input and the no-slash redirect.
- Links are relative (`gallery/` from v2, `../` back), so they survive a non-root `base`.
- The gallery imports nothing from `garden-store`, `unlocks` or the timer, so it cannot touch saved data.

## Risks / Trade-offs

- [Lifting dark colours flattens form (bark, crown undersides lose depth)] → shading still comes from the lights and the 52–88% band keeps a 36-point spread; tune the band in `palette.ts` during look review.
- [White passthrough is a special case] → one commented line; only exact `#ffffff` is skipped, and the models test checks every model's colours are in band.
- [Lighter shadows could fail the existing "darker than 0.8" e2e] → shadow intensity is tuned against that test, which gains the 0.6 lower bound.
- [Level-1 "exact picture" e2e] → it compares level 1 before and after visiting 5 in the same session, so new colours don't break it.
- [`toScreen` per label per frame] → ~20 labels, a vector project each; negligible.
- [Gallery is a second WebGL page] → separate page, one context, nothing extra on the garden page.

## Migration Plan

Look-only change; saved data formats are untouched. Rollback is a revert. The `add-garden-detail` level-5 look approval is superseded by this change's approval.

## Changes

### 2026-12-21: sun nearly level with the sky light (task 3.1)
Measured on the shadow e2e: with hemisphere 2.0 and sun 1.0, a shadowed spot stays at 83% of its sunny brightness even at full shadow intensity, outside the spec's 60–80%. The user chose hemisphere 1.6, sun 1.4, `sun.shadow.intensity` 1 (measured 74%). The sky light is still slightly the main light; §4's "sun at about half the hemisphere's weight" and "shadow intensity about 0.5" are replaced by these values. Separately, `tint()` also narrows its warm per-channel spread to 0.98–1 so every channel stays above 0.9.

### 2026-12-21: labels spread apart on screen (look review)
At the starting camera the gallery's plant labels and the Đào label covered each other. `GardenView` now spreads labels each frame: the nearest (lowest on screen) keeps its spot and any label it would cover moves up just enough to clear it. Layout spacing is unchanged; this also handles brushes added later.
