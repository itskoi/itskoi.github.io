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

- **Veins are layout, drawn into the texture.** `sprig()` blades gain `veins`: a midrib segment, side-vein segments and a `halves` shade pair, computed from `l` and `w` with the 10 px and 20 px rules. `drawSprig` fills the blade, fills one half a little darker (clipped to the outline), then strokes the veins about 25 grey levels darker than the blade. Side veins run from the midrib toward the edge at about 40°, ending at 85% of the half-width at that point, so they stay inside the outline. Shader veins were rejected: they cost every frame and need a custom material for every card.
- **Darker veins, not lighter.** In a tinted texture, a darker stroke reads as a vein under any green. A lighter one would wash out pale leaves.
- **Fern and grass stay pure layouts:** a `frondLayout()` returns pinnae with lobes, and `tuftLayout()` returns blades with a centre line, so both can be tested.
- **Greens per tree** replace `OAK` in the five `TREE_STYLES`. Each list keeps four to six colours with at least one below 45% lightness, so the jx3d "Deep leaves" rule still holds. The baked shade then works on the new colours unchanged.
- **Page style by token override.** `koidorov2/src/styles.css` sets `--bg`, `--fg`, `--muted`, `--rule`, `--accent`, `--on-accent`, `--body` and `--mono` on `:root`, plus `--clay`. It gets its own `prefers-color-scheme: dark` block. The fonts link in `koidorov2/index.html` swaps Alegreya, Alegreya Sans and DM Mono for Instrument Sans and IBM Plex Mono, and keeps Pixelify Sans. The pressed `.brush` and `.mode button` get ink backgrounds. The side panel and stage tint lose the mint mix. v1 never loads v2's stylesheet, so `/pomo/` is untouched by construction, and an e2e test proves it.
- **Dark palette:** panel `#222932`, ink `#ece6d8`, muted `#a9b0b8`, rule `#3a424d`, accent `#8fb38a`. The light pair (`#25231e` on `#f5f1e7`) is about 15:1, and leaf green on paper is about 5.2:1.

## Risks / Trade-offs

- [Side veins blur away under mipmapping at normal zoom] → The halves carry the look from afar, and veins are a close-up detail. The mockup shows both distances.
- [The texture is drawn on the main thread at start-up, and veins add strokes] → That's a few hundred strokes, once. Start-up is checked in the e2e load test.
- [Ink pills could clash with the brush swatch colours] → Only the pressed brush gets the pill, and the swatch stays visible inside it.
- [Google Fonts outage] → System fallbacks are in each font stack, as today.

## Migration Plan

None. No saved state changes. To roll back, revert the commits.
