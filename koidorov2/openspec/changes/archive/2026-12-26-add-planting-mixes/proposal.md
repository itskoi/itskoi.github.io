# Proposal

## Why

Dreamscape.garden's beds read as a colourful, layered tapestry: low ground cover, mid-height clumps and a few tall flowers, all mixed. Here each stroke paints one kind of plant, so even a dense garden reads as single-species patches. There are also only eight plants, mostly green and gold, so a bed has little colour to mix, and the lawn reads as a grid of tall tufts on flat olive. With the four look changes done, colourful mixes are the biggest step left toward that look. Density itself is already possible: the tightest plant spacing gives about 22 plants per m².

## What Changes

- **Nine new flowering plants**, each a normal plant brush as well:
  - Hardy geranium: a low mound with blue-violet saucer flowers.
  - Heuchera: a low mound of plum-purple leaves under small pink sprays.
  - Black-eyed Susan: golden-yellow daisies with dark centres.
  - Salvia: upright violet-blue spikes.
  - Yarrow: flat flower plates in cream and soft pink.
  - Sedum: a fleshy grey-green clump with dusty-pink heads.
  - Red hot poker: tall torches, red at the top fading to yellow below.
  - Verbena: tall, airy stems with small purple heads.
  - Daisy: white daisies with yellow eyes.
- **Finer bed grasses.** Blue fescue, feather grass and fountain grass get more, finer, more arching blades. Feather grass carries tall golden plumes, and fountain grass drooping plumes.
- **A denser, lower lawn.** Each Grass cell grows twice as many sprays, each about half as tall, spread over the whole cell and kept inside it, so the lawn reads as continuous low turf instead of a grid of tufts. Each spray gets 14 finer blades in place of 8. The ground between them gets a fine grain and soft light and dark patches in place of flat deep olive. Measured on the reference M4, the demo garden's frame rate is unchanged.
- **Three mix brushes in a new Mixes group** in the brush bar, after Plants:
  - "Dry meadow": blue fescue low; feather grass, yarrow and daisy mid; coneflower and verbena tall.
  - "Grass bank": blue fescue low; fountain grass and Black-eyed Susan mid; red hot poker tall.
  - "Cottage border": hardy geranium and heuchera low; lavender, salvia and sedum mid; allium tall.
- **A mix stroke paints in layers.** Within the brush size and at the usual spacing, it lays low plants evenly and most densely, mid plants in small same-kind drifts, and tall plants sparsely as single accents.
- **Plants keep their room.** Tall plants are placed first, then mid clumps, then low plants. A plant that would overlap a wider one by more than about half is left out, so wide plants never bury the rest. A mix is therefore at most as dense as a single-plant stroke.
- **A mix leaves ordinary plants.** Each placed item is the plant itself, so the eraser, undo and redo, the item cap, saving and every plant's look work exactly as they do now. A mix itself is not saved.
- **Unlocks:** after the last garden tree, one every two sessions: the nine plants from 76 to 92, then the mixes at 94 Dry meadow, 96 Grass bank and 98 Cottage border. They follow the same rules as every other milestone.
- The gallery shows the nine new plants with the others. It shows no mix, because a mix adds no model of its own.
- The first task is a mockup gate: the new plants and grasses up close, the lawn, a bed of each mix beside a single-plant drift at two spacings and at Detail 3 and 5, and the brush bar with its Mixes group.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `garden-painting`: adds "Mix brushes", "Mix strokes paint in layers" and "A mix leaves ordinary plants".
- `brush-unlocks`: adds "Border plant and mix milestones" (76 to 98), and changes "Everything unlocked" from 74 to 98 in "Garden tree milestones".
- `garden-detail`: adds "Colourful border plants" (how the nine new plants look), "Finer bed grasses" and "A denser, lower lawn", and modifies "Grass field" so sprays spread over the cell instead of gathering close round their clump.

## Impact

- `koidorov2/src/brushes.ts`: nine plant brushes, a `mix` brush kind with its plants and layers, three mix brushes, and their stroke options.
- `koidorov2/src/models/models.ts` and `koidorov2/src/models/detailed.ts`: a level-1 draft, a detailed build and a footprint for each new plant, using the existing leaf shapes; finer blades and plumes in `grasses()`; a lower lawn spray (`fieldSpray`).
- `koidorov2/src/models/leaves.ts`: the lawn tuft (`tuftLayout`) with 14 finer blades.
- `koidorov2/src/scene/grass-field.ts`: twice the sprays per cell, spread over the cell and kept inside it.
- `koidorov2/src/scene/ground.ts`: a grain and patches on Grass ground, and a slightly lighter olive under the lawn.
- `koidorov2/src/garden.ts`: the layered scatter for a mix stroke.
- `koidorov2/src/BrushBar.tsx`: the Mixes group.
- `koidorov2/src/scene/scene.ts`: the brush cursor shows a mix's size the way it does for plants. Nothing else in the scene changes, because the items are plants.
- Tests: `models/models.test.ts`, `models/leaves.test.ts`, `scene/ground.test.ts`, `garden.test.ts`, `unlocks.test.ts`, `BrushBar.test.tsx`, `App.test.tsx`, and e2e `tests/e2e/koidorov2.spec.ts`.
- No new packages and no change to the saved garden's format.
