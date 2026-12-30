# Proposal

## Why

Beside the reworked plants and pond, the ground and the decorations look flat. A ground pixel covers about 6 cm, so pebbles and crumbs cannot show; Rocks, Boulder and Cairn are faceted, and the Lantern gives no light. The user asked for a better path, gravel, soil, stepping stones and decorations, and for the lantern to light up.

## What Changes

From Detail 3, as approved in the mockup (https://claude.ai/artifact/6G8Tx6Txz6XbGjQY2YN9SC):

- **Path** is packed pale sand with grit and small stones; **Gravel** is separate rounded pebbles in warm and cool greys, with a few loose 3D ones; **Soil** is crumbs and small clods, still light brown. Borders end in grains instead of a blur.
- **Stepping stones** are worn flagstones in four shapes, with a stone surface, set in grit. They keep their places.
- **Rocks, Boulder, Cairn, Lantern and Bench** get stone or wood surfaces, rounded shapes and edges, and darken toward the ground.
- **The Lantern is lit**: glowing panes, a halo, warm light on its own stone and on the ground around it. It is stronger when the Light setting is low, and wavers a little unless reduced motion is on.

Out of scope: Detail 1 and 2, Grass and Water, saved gardens, unlocks; lantern light on other objects, and shadows from it; a worn path (dropped on 2026-12-28).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `garden-detail`: gravel and stepping stones change; adds ground surfaces, decoration surfaces and lantern light.

## Impact

- New `src/scene/relief.ts` and its worker: the tiles. New `src/scene/surfaces.ts`: the materials that read them. New `src/scene/glow.ts`: lantern light. New `src/models/decor.ts`: the five decorations from Detail 3.
- `src/scene/ground.ts` also returns which ground each pixel shows; `src/scene/stones.ts` gains the flagstone and loose pebbles; `src/scene/scene.ts` draws them.
- Brush avatars of the five decorations change shape on their own.
