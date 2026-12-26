# Design

## Context

The leaf texture (`models/leaves.ts`) is a 1024×1536 canvas drawn once at start-up. Each sprig is a pure layout (`sprig()` gives stalks and blades; `outline()` gives a blade's polygon), filled in greys from 205 to 255 and tinted per vertex. Tests check the layouts, not pixels, because jsdom has no canvas. Blade sizes in the texture vary widely: about 13 px long for Phượng's feather leaflets, 50–100 px for the broad leaves, and up to 239 px for palm leaflets. The v2 page imports `src/pomo/styles.css` (v1's tokens: `--bg`, `--fg`, `--muted`, `--rule`, `--accent`, `--display`, `--body`, `--mono`) and then its own `styles.css`.

## Goals / Non-Goals

**Goals:**
- Make veins part of the layout data, so they are tested like outlines and drawn by the same pass.
- Restyle the v2 page by overriding tokens, leaving v1's stylesheet untouched.

**Non-Goals:**
- Shader-drawn veins, normal maps, or a larger texture.
- Autumn colours and seasons.
- Restyling `/pomo/`, or changing the logo.

## Decisions

- **Veins are layout, drawn into the texture.** `sprig()` blades gain `veins`: a midrib segment, side-vein segments and a `halves` shade pair, computed from `l` and `w`: a midrib and halves from 10 px wide, side veins from 18 px wide when the blade is less than four times as long as wide. `drawSprig` fills the blade, fills one half a little darker (clipped to the outline), then strokes the veins paler than the blade (see the next decision). Side veins run from the midrib toward the edge at about 40°, ending at 85% of the half-width at that point, so they stay inside the outline. Shader veins were rejected: they cost every frame and need a custom material for every card.
- **Pale veins on a slightly darker blade.** A veined blade is filled about 28 grey levels darker, with its second half about 46 darker. Its veins are about 12 levels lighter than the original grey. In the mockup spike, dark veins vanished on deep greens under baked shade, while pale veins still showed at the camera's closest zoom. (Changed after the mockup spike; the first plan said darker veins.)
- **Fern and grass stay pure layouts:** a `frondLayout()` returns pinnae with lobes, and `tuftLayout()` returns blades with a centre line, so both can be tested.
- **Greens per tree** replace `OAK` in the five `TREE_STYLES`. Each list keeps four to six colours with at least one below 45% lightness, so the jx3d "Deep leaves" rule still holds. The baked shade then works on the new colours unchanged.
- **Page style by token override.** `koidorov2/src/styles.css` sets `--bg`, `--fg`, `--muted`, `--rule`, `--accent`, `--on-accent`, `--body` and `--mono` on `:root`, plus `--clay`. It gets its own `prefers-color-scheme: dark` block. The fonts link in `koidorov2/index.html` swaps Alegreya, Alegreya Sans and DM Mono for Instrument Sans and IBM Plex Mono, and keeps Pixelify Sans. The pressed `.brush` and `.mode button` get ink backgrounds. The side panel and stage tint lose the mint mix. v1 never loads v2's stylesheet, so `/pomo/` is untouched by construction, and an e2e test proves it.
- **Dark garden backdrop.** `palette.ts` gets a `backdrop(dark)` that returns the background and fog colour plus the two grid colours: paper `#f5f1e7` with grid `#c9bfa8`/`#d9d1bf`, or dark paper `#1a1f26` with grid `#4a535f`/`#363d47`. The scene and the growing tree read `prefers-color-scheme` through `matchMedia` and listen for changes, updating `scene.background`, the fog colour and the grid materials in place. Lights stay as they are, so plants look the same in both themes; only what lies behind them changes. Added at the user's request after the first mockup.
- **Dark palette:** panel `#222932`, ink `#ece6d8`, muted `#a9b0b8`, rule `#3a424d`, accent `#8fb38a`. The light pair (`#25231e` on `#f5f1e7`) is about 15:1, and leaf green on paper is about 5.2:1.

## Risks / Trade-offs

- [Side veins blur away under mipmapping at normal zoom] → The halves carry the look from afar, and veins are a close-up detail. The mockup shows both distances.
- [The texture is drawn on the main thread at start-up, and veins add strokes] → That's a few hundred strokes, once. Start-up is checked in the e2e load test.
- [Ink pills could clash with the brush swatch colours] → Only the pressed brush gets the pill, and the swatch stays visible inside it.
- [Google Fonts outage] → System fallbacks are in each font stack, as today.

## Migration Plan

None. No saved state changes. To roll back, revert the commits.
