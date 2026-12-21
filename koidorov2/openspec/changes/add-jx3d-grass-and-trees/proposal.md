# Proposal

## Why

The user likes the grass and trees in tranviethaidn/jx3d (a Three.js village scene). koidorov2 already draws leaves as cut-out cards, but its lawn is single thin blades in soft pastel green, and its tree crowns are cards scattered around branch tips that hardly move. jx3d gets a thick, lively lawn and crowns that shimmer from a few techniques: clumps of multi-blade sprays, dark roots and bright tips, a two-wave breeze that moves only the tips, leaf sprays hung on twigs, flared roots, and a deeper olive and ochre palette.

## What Changes

- **Lawn of grass sprays (levels 2–5).** Each Grass cell grows clumps of cut-out sprays. Each spray is one card showing a fan of blades, leaning out from its clump's centre, dark olive at the root and bright at the tip. A Grass cell under the lawn turns deep olive so the gaps read as shade. The current single-blade lawn goes away.
- **A breeze that travels.** Swaying plants, the lawn and tree leaves move with two waves, a slow one rolling across the garden and a faster tremor, so gusts visibly cross the lawn. Only tips move; roots and leaf bases stay put. Reduced motion still stops everything.
- **Trees closer to jx3d (levels 2–5).** Broadleaf trees (Phượng, Mai, Đào, Bằng lăng, Đa) gain flared roots at the trunk base. From level 3 their last branches grow twigs, and the leaves hang from those twigs as larger sprays, dark at the twig and bright at the tip. Each spray's tip flutters on its own.
- **jx3d colours for grass and leaves (levels 2–5).** The lawn uses jx3d's olive, yellow-green and ochre greens with wide brightness variety. Tree leaves use deep olive greens. Blossoms keep their species hue in jx3d tones (Phượng red-orange, Mai gold, Đào pink, Bằng lăng purple). **BREAKING (look):** these colours are no longer lifted into the pastel band. Bark, plants, decorations, other grounds, sky and level 1 stay pastel.
- **Look approval.** A demo garden at level 5 is approved by the user against jx3d's grass and trees before the change is complete. An HTML mockup is approved before any code is written.

Not included: jx3d's camera, compositor (ambient occlusion, colour grade), seasons, falling leaves and terrain. jx3d has no licence, so no code is copied. Only the techniques and colour values are reused, written fresh for koidorov2.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `garden-detail`: Grass field is built from clumped blade sprays that sway with a travelling breeze. Broadleaf trees gain root flare and twig-hung leaf sprays whose tips flutter. A new look-approval gate is checked against jx3d.
- `garden-look`: The pastel band no longer covers the lawn, the Grass ground under it, or tree leaves and blossoms from level 2. A new requirement sets their jx3d colours.

## Impact

- `src/scene/grass-field.ts` (clumped spray layout, same per-cell seeding), `src/scene/scene.ts` (lawn mesh and colours, the shared sway shader gains the two-wave breeze and a per-vertex flutter), `src/scene/motion.ts` (`sway()` mirrors the new breeze).
- `src/models/detailed.ts` (`Sink` gets a flutter attribute and unlifted card colours, `fieldBlade` becomes a spray card, `tree()` gets roots, twigs, sprays and new palettes), `src/models/leaves.ts` (two new atlas shapes: a grass tuft and a leaf spray; the atlas grows to 1024×768).
- `src/scene/ground.ts` (Grass ground colour from level 2).
- The growing tree beside the timer and the gallery use the same models, so they change with no code of their own.
- Tests: `models.test.ts` pastel-band checks exempt tree leaf cards from level 2; `grass-field.test.ts` counts sprays; e2e `data-grass` now counts sprays; perf readings in the garden-detail "Smooth at the default level" requirement are re-taken.
- Saved gardens, the undo history and `/pomo/` are untouched.
