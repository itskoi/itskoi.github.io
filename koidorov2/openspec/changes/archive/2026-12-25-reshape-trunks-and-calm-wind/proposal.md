# Proposal

## Why

After the jx3d grass and trees change, the user finds two things off. The broadleaf trunks look like thin, straight, pale-orange poles. Each is a single cylinder that barely tapers and then splits into a Y of branches, and the pastel lift turns its dark brown bark light orange. The wind is also too strong: lawn, plants, trunks and leaves all move too far and too fast (a 3.3 s wave plus a 1.7 s tremor).

## What Changes

- **jx3d tree structure (levels 2–5).** Broadleaf trees (Phượng, Mai, Đào, Bằng lăng, Đa) are rebuilt the way jx3d builds its trees. One trunk runs up the middle to the top. It is made of 7–12 short pieces that wobble, with a small bulge at each joint, and it tapers almost to a point. It also has a gentle overall bend. From part way up, branches leave the trunk in a spiral (each turned about 137° from the one below), longest in the middle of the trunk. Each branch arches upward in three pieces, and twigs and leaf sprays grow from its outer joints. The trunk is thicker at the base, and roots splay from inside it down to the ground. Each species gets its own height, branch reach, branch start and branch climb, so Phượng and Đa spread wide while Mai, Đào and Bằng lăng stay narrower.
- **Darker, streaky bark (levels 2–5).** Broadleaf bark is drawn in its authored dark brown, no longer lifted into the pastel band. Each side of each piece gets its own brightness (×0.82–1.4), so the bark streaks along its length like jx3d's. **BREAKING (look):** these trees get darker than the 45% lightness floor. Thông, Dừa, Tre, plants, decorations and level 1 stay pastel.
- **A calmer breeze (all levels).** Everything that sways (lawn, plants, trunks, leaf cards) moves about half as far. The rolling wave and the tremor both slow down, to periods of at least 5 s and 2.5 s. Gusts still travel across the garden, and reduced motion still stops everything.
- **Look approval.** A demo garden at level 3 is approved by the user before the change is complete.

Not included: Thông, Dừa and Tre, leaf colours and card shapes, and level 1 trees.

## Changes

- 2026-12-22: the first draft kept today's forking crown and only bent and thickened the trunk. After the mockup the user found cylinder trunks "not good". We studied how jx3d draws a tree, and the user chose its full structure (one trunk up the middle with spiralling branches). That widens the scope to crown shape.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `garden-detail`: broadleaf trees change from a trunk that splits at the top to a trunk running up the middle with spiralling branches (modifies *Trees branch and leaf out*). New requirements cover the trunk's shape (taper, wobble, bend) and a calm breeze (amplitude and period limits). A look-approval gate covers both.
- `garden-look`: the pastel band no longer covers broadleaf bark from level 2.

## Impact

- `src/models/detailed.ts`: `tree()` is rebuilt around a new exported `trunkSpine()`, with spiralling three-piece branches and jx3d-style splayed roots. `TreeStyle` drops `reach`, `trunk`, `spread`, `lift` and `ratio` and gains `height`, `spread` (metres), `start`, `rise` and `arch`. `SPLITS` and `TWIG_REACH` go. `limb()` and `Sink.bark()` get a raw, streaky bark option. `LEAF_FLUTTER` and `LAWN_FLUTTER` are halved.
- `src/scene/motion.ts`: `BREEZE` gets slower speeds and `SWAY_AMOUNT` is halved. The shader in `scene.ts` reads these, so it needs no edit of its own.
- The timer's growing tree (stages ≥ 2) and the gallery use `tree()`, so they change with no code of their own.
- Tests: `models.test.ts` (new structure tests, raw-bark exemption from the pastel test), `motion.test.ts` (calm-breeze limits).
- Depends on `add-jx3d-grass-and-trees` being archived first, because its `Pastel palette` text is the base this change modifies.
- jx3d has no licence: we reuse its technique and numbers, not its code.
- Saved gardens, the undo history and `/pomo/` are untouched. Saved trees keep their seed, so each one stays a stable shape, but it is a new shape.
