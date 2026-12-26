# Proposal

## Why

This is the last of the four look-only changes toward dreamscape.garden, after `paper-and-neutral-light`, `tree-shapes` and `baked-shade`. Dreamscape's leaves carry veins and two-tone halves, and each species has its own green. Here every leaf is a flat grey shape, and the five timer broadleaf trees share one set of greens. The page around the garden still uses the first Koidoro app's tomato red on mint, which clashes with the paper garden.

## What Changes

- **Veined leaves.** The leaf texture's larger leaves get a midrib, side veins and one half a shade darker. Narrow leaves get a midrib and two-tone halves. Tiny leaflets (Phượng's feather, pine needles) stay plain, and Rowan's small leaflets get a midrib only, because veins can't show at their size. Nothing is added per frame.
- **Each timer broadleaf tree gets its own greens:** Phượng fresh yellow-green, Mai bright mid-green, Đào soft grey-green, Bằng lăng deep green, Đa the darkest, glossy green.
- **New fern and grass leaves.** The fern frond gets lobed leaflets that taper to the tip. Each lawn grass blade gets a lighter centre line.
- **Paper UI on the v2 page only:**
  - Instrument Sans for text and IBM Plex Mono for the clock and numbers.
  - Ink text, leaf green in place of tomato red, clay for delete, fine hairlines.
  - A paper side panel in place of mint, and the active choice drawn as a dark pill.
  - A matching dark theme, in which the 3D garden and the timer's tree also stand on dark paper (`#1a1f26`) with a light grid, following the theme live. The Pixelify logo stays.
  - `/pomo/` keeps its look.
- The first task is a mockup gate: leaf close-ups before and after, the five trees' new greens, and the restyled sidebar in light and dark.

## Capabilities

### New Capabilities

- `page-look`: the v2 page's fonts, colours and control styles around the garden, in light and dark.

### Modified Capabilities

- `garden-detail`: adds "Leaves show veins" and "Fern and grass leaves".
- `garden-look`: adds "Each timer tree has its own greens". Modifies "Paper backdrop" and "Grid on the paper" for dark paper and a light grid in the dark theme.

## Impact

- `koidorov2/src/models/leaves.ts`: vein and two-tone drawing, and the redrawn `frond` and `tuft`.
- `koidorov2/src/models/detailed.ts`: the five `TREE_STYLES` leaf colour lists, which replace the shared `OAK`.
- `koidorov2/src/scene/scene.ts`, `koidorov2/src/GrowingTree.tsx` and `koidorov2/src/palette.ts`: a themed backdrop, fog and grid.
- `koidorov2/src/styles.css` and `koidorov2/index.html`: v2 tokens and fonts. They override `src/pomo/styles.css` without editing it.
- Tests: `models/leaves.test.ts`, `models/models.test.ts`, and e2e `tests/e2e/koidorov2.spec.ts`, plus an e2e check that `/pomo/` is unchanged.
- New web fonts (Instrument Sans, IBM Plex Mono) from Google Fonts, as today's fonts are. No new packages.
