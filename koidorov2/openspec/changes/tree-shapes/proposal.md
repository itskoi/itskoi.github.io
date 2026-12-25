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
- **Unchanged:** card counts, blossoms and their colours, leaf greens, sway and flutter, trunks and roots, Thông, Tre and Dừa, and level 1.
- **Out of scope** (a later change): veins on leaves and per-species greens.

## Capabilities

### New Capabilities
None.

### Modified Capabilities
- `garden-detail`: adds that broadleaf leaves gather in clumps, that each broadleaf species has its own crown shape and its own leaf, and a look approval for the new tree shapes.

## Impact

- Code:
  - `src/models/detailed.ts`: an exported `crownClumps()`; leaf-card placement and normals in `tree()`; `TREE_STYLES` gains clump size and squash, retunes branch values, and names each species' leaf.
  - `src/models/leaves.ts`: five new shapes, `spray` removed, and the atlas grows from 1024×768 to 1024×1024.
  - The timer tree and the gallery pick the new trees up with no edit.
- Tests: `src/models/models.test.ts` (clumps, crown ratios, per-species shapes, and the existing footprint, variety and crown-normal checks) and `src/models/leaves.test.ts`.
- No new dependencies. Saved data is unchanged. Leaf texture memory grows from 3 MB to 4 MB; triangle counts are unchanged.
- Starts after `paper-and-neutral-light` is archived, so the mockup and approval screenshots show the trees on paper under white light.
