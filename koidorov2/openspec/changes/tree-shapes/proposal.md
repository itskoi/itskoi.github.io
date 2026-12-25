# Proposal

## Why

The user wants the broadleaf trees shaped the way dreamscape.garden shapes its trees: each species with its own silhouette, its leaves gathered into soft clumps with a leafy edge, and its own leaf. Today the five broadleaf trees all have the same rough crown: leaf cards scattered within 3 cm of twig nodes, so a crown reads as loose spiky cards. And from Detail 3, the default, Mai, Đào, Bằng lăng and Đa all hang the same generic sprig. This is the second change toward that look, after `paper-and-neutral-light`.

## What Changes

- **Leaves gather in clumps.** Each branch carries one rounded clump of leaves. Leaves crowd toward the clump's surface, so the clump reads as a mass whose edge is still made of leaves. Each clump is lit like a ball, so a crown shows lobes, with gaps between clumps.
- **Each species has its own crown shape:**
  - Phượng: a wide, flat-topped umbrella, much wider than tall.
  - Đa: a broad dome of big clumps.
  - Bằng lăng: an upright oval.
  - Mai: a small, open, irregular crown of small clumps.
  - Đào: a spreading vase.
- **Each species has its own leaf**, drawn into the shared leaf texture as a sprig of that leaf:
  - Phượng: twice-divided feathery leaves of tiny leaflets.
  - Mai: oval leaves with a finely toothed edge.
  - Đào: long, narrow, pointed leaves.
  - Bằng lăng: large oblong leaves.
  - Đa: thick oval leaves with a short tip.

  The species sprig is used at every level that draws leaf cards (2–5). The generic `spray` shape, which only trees use, is removed.
- **Tre and Dừa get new shapes too** (added 25 December 2026 at the user's request):
  - Tre: slender canes rise from a tight base, arch outward like a fountain and nod at the tip, with sprays of long, narrow leaves drooping from branchlets along their upper two thirds.
  - Dừa: full fronds lined on both sides with leaflets hanging in an upturned V, young fronds standing up from the crown and old ones drooping below it, and a few dead brown fronds against the trunk.
- **Unchanged:** broadleaf card counts, blossoms and their colours, leaf greens, sway and flutter, broadleaf trunks and roots, Thông, and level 1.
- **Out of scope** (a later change): veins on leaves and per-species greens.

## Capabilities

### New Capabilities
None.

### Modified Capabilities
- `garden-detail`: adds that broadleaf leaves gather in clumps, that each broadleaf species has its own crown shape and its own leaf, that Tre grows as an arching clump, that Dừa has full, tiered fronds, and a look approval for the new tree shapes.

## Impact

- Code:
  - `src/models/detailed.ts`: an exported `crownClumps()`; leaf-card placement and normals in `tree()`; `TREE_STYLES` gains clump size and squash, retunes branch values, and names each species' leaf.
  - `src/models/leaves.ts`: seven new shapes (five broadleaf leaves, `bamboo` and `palmlet`), `spray` removed, and the atlas grows from 1024×768 to 1024×1024.
  - `src/models/detailed.ts`: `bamboo()` and the fronds of `palm()` are rebuilt.
  - `src/models/models.ts`: Tre's footprint radius grows from 1.5 m to 2.7 m, for its arching canes.
  - The timer tree and the gallery pick the new trees up with no edit.
- Tests: `src/models/models.test.ts` (clumps, crown ratios, per-species shapes, and the existing footprint, variety and crown-normal checks) and `src/models/leaves.test.ts`.
- No new dependencies. Saved data is unchanged. Leaf texture memory grows from 3 MB to 4 MB. Broadleaf triangle counts are unchanged; Tre gains canes (12 to 16) and leaf cards (140 to 600 at level 5) and Dừa draws fewer, larger ones.
- Starts after `paper-and-neutral-light` is archived, so the mockup and approval screenshots show the trees on paper under white light.
