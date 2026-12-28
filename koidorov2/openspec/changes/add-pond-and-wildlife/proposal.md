# Proposal

## Why

The user wants a small, beautiful garden that feels alive. Water is still a flat blue colour in the ground texture, and the only animal is the corgi. A real pond, and birds and butterflies moving through the garden, would bring it to life.

## What Changes

- **Water becomes a pond** (from Detail 3), as approved in the mockup:
  - It reads as sitting a little below the ground, behind a soft band of dark wet earth and a loose margin of pebbles.
  - It shades from muddy olive shallows to deep teal in the middle.
  - It catches the sky at low angles and carries faint drifting wavelets and a few twinkles. All of that stops under reduced motion.
  - Clusters of lily pads float on open water, some holding cupped white or pink water lilies. Sedge, yellow iris and bulrush grow in patches along the bank.
  - Everything is laid out from each cell's own seed, as stepping stones are.
  - Levels 1 and 2 stay flat blue.
- **Two new animals**, life-size:
  - **Songbird:** a robin, about 14 cm, with an olive-brown back and an orange face and breast. It hops and pecks on the ground, and now and then flies up and lands somewhere nearby.
  - **Butterfly:** about 11 cm across, with painted wings: veins, borders and spots. Its seed picks one of four kinds: monarch, swallowtail, cabbage white or a blue. It flits above the ground, flapping its wings.
  - Under reduced motion both rest still at their spot.
  - Neither darkens the ground under it.
- **Two new milestones** after Tropical bed: 116 Songbird, 118 Butterfly.

Out of scope:
- A worn earth path, seven wooden decorations, a reworked corgi and a cat were tried in the mockup and dropped by the user on 2026-12-28. The corgi stays as it is.
- Animals reacting to each other or to the pointer, sound, and seasons.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `garden-detail`: adds the pond (surface, light, pads, bank planting) and the songbird and butterfly models.
- `garden-view`: "Breeze and wandering" lets the songbird and butterfly move in their own ways; the corgi keeps its wander.
- `brush-unlocks`: adds the two new milestones.

## Impact

- `src/brushes.ts`: two new animal brushes.
- `src/models/models.ts`: the songbird and butterfly builders, as separate moving parts (body, head, wings, legs), with their footprints.
- `src/scene/motion.ts`: a `behave` for the songbird and butterfly that returns position, heading and pose for a seed and a time. `wander` stays for the corgi.
- `src/scene/scene.ts`:
  - songbird and butterfly parts drawn as their own instanced meshes and posed each frame;
  - butterfly wings with painted textures;
  - the pond overlay on the shared time uniform;
  - pads, bank plants and pebbles.
- `src/scene/ground.ts`: a distance-to-bank field, the bank band and the depth tone; no ground shade under the new animals.
- New `src/scene/pond.ts`: pads, bank planting and pebbles, per cell, like `stones.ts`.
- Avatars pick up the new brushes on their own. The Animals tab grows to three brushes.
- No change to saved gardens. `/pomo/` is untouched.
