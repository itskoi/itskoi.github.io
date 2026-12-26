# Proposal

## Why

Every plant in the garden is a temperate border plant or grass, so there is no way to paint the big, bold leaves of a tropical bed, even though the garden's own trees include Vietnamese ones like Dừa and Tre. The user asked for tropical plants: Monstera, Anthurium, Alocasia and Caladium, plus Bird of paradise, Banana and Calathea, each as its own brush and together as a mix.

## What Changes

- **Seven new tropical plants**, each a normal plant brush:
  - Monstera: a wide clump of big, deep-green leaves split from the edge and holed near the midrib, held out on long stalks.
  - Anthurium: a low clump of dark, glossy heart-shaped leaves with waxy red spathes, each with a yellow spike.
  - Alocasia: upright arrow-shaped leaves on tall stalks, near-black green with bold pale veins.
  - Caladium: a low mound of arrow-shaped leaves, pink and white in the middle with green edges.
  - Calathea: an upright clump of oval leaves patterned with light and dark green bands.
  - Bird of paradise: an upright fan of paddle leaves on long stalks, with orange and blue beaked flowers.
  - Banana: a green trunk of leaf sheaths under a crown of huge paddle leaves arching out, the tallest plant in the garden.
- **Four new leaf shapes** in the leaf texture, drawn the same white-and-grey way as the others: the split, holed Monstera leaf; an arrow leaf with strong pale veins (Alocasia, Caladium, Anthurium); a banded oval leaf (Calathea); and a long paddle leaf (Bird of paradise, Banana). The texture grows by one row to hold them.
- **A Tropical bed mix** in the Mixes group, after Cottage border: Caladium, Anthurium and Calathea low; Alocasia, Monstera and Bird of paradise mid; Banana tall. It paints in layers and leaves ordinary plants, exactly like the other mixes.
- **Unlocks:** after Cottage border, one every two sessions: 100 Monstera, 102 Anthurium, 104 Alocasia, 106 Caladium, 108 Calathea, 110 Bird of paradise, 112 Banana, then 114 Tropical bed. "Everything unlocked" moves from 98 to 114. They follow the same rules as every other milestone.
- The gallery shows the seven new plants with the others, and no mix.
- The first task is a mockup gate: the seven plants up close at Detail 3 and 5, the four leaf shapes, a Tropical bed at two spacings, and the brush bar with the new mix.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `garden-detail`: adds "Tropical plants" (how the seven plants look and how tall they stand) and "Tropical leaf shapes" (the four new cut-out leaves).
- `garden-painting`: adds "Tropical bed mix", and modifies "Mix brushes" so its Mixes group holds four mixes.
- `brush-unlocks`: adds "Tropical plant milestones" (100 to 114), and changes "Everything unlocked" from 98 to 114 in "Garden tree milestones".

## Impact

- `koidorov2/src/brushes.ts`: seven plant brushes and the Tropical bed mix.
- `koidorov2/src/models/leaves.ts`: four new shapes, two new outlines (arrow and paddle), and one more texture row.
- `koidorov2/src/models/models.ts` and `koidorov2/src/models/detailed.ts`: a level-1 draft, a detailed build and a footprint for each new plant.
- Tests: `models/models.test.ts`, `models/leaves.test.ts`, `garden.test.ts`, `unlocks.test.ts`, `BrushBar.test.tsx`, `App.test.tsx`, and e2e `tests/e2e/koidorov2.spec.ts`.
- No new packages and no change to the saved garden's format. Gardens saved today load unchanged.
