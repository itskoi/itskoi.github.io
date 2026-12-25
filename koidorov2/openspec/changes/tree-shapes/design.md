# Design

## Context

See proposal.md for why. The code involved today, in `src/models/detailed.ts` unless noted:

- **Branches.** `branches()` sends one branch per trunk piece from `firstBranch` up. Each branch is turned about 137° from the one below, and its length is `spread · (0.62–1.04) · sin(0.77 + 2.12·f)`, where `f` is the piece's share of the trunk height. That curve peaks at `f ≈ 0.38`, so every species is widest about a third of the way up its trunk. Each branch is drawn in 3 pieces, and pieces 2 and 3 become `tips`.
- **Leaf nodes.** At level 2, each tip's two ends are the nodes. From level 3, `TWIGS` (5, 7, 8) twigs grow per tip. Each is 0.2–0.32 m long, starts 40–100% along the tip, points outward with a random offset, and is cut into two pieces, adding a node midway and one at its end.
- **Leaf cards.** `TREE_LEAVES` cards (400, 1200, 2500, 3000) cycle through the nodes, each moved by at most 0.03 m. A card's normal is `0.65·(out from crown centre) + 0.35·(node dir)`. Its colour gets a sun term (from height) and a depth term (from distance to the crown centre). From level 3, every non-Phượng tree uses the `spray` shape; at level 2 it uses `style.leaf`.
- **Atlas.** `src/models/leaves.ts` draws 10 shapes into a 4×3 grid of 256 px cells (1024×768). `spray` is used only by trees. `frond` is used by Phượng, the fern and Dừa.
- **Rules to keep.**
  - Every leaf spray's base sits on a twig or branch from level 3 ("Leaves on twigs", `add-jx3d-grass-and-trees`).
  - Phượng and Đa are wider for their height than the other three ("Species keep their shape", `reshape-trunks-and-calm-wind`).
  - Trees fit their footprint.
  - Each level has more leaves than the one below.

## Goals / Non-Goals

**Goals:**
- Give each species a crown shape and a leaf shape of its own, inside today's pipeline: one merged geometry per tree, today's card counts and sizes, `limb()` for wood and `Sink.card()` for leaves.
- Make the clumps from twigs, so leaves stay on wood.

**Non-Goals:**
- No new shader, material or post-processing.
- No veins, and no change to leaf or blossom colours.
- No change to trunks, roots, sway, flutter, or Thông, Tre and Dừa.
- No change to level 1.

## Decisions

### 1. One clump per branch: `crownClumps()`

The new exported `crownClumps(style, branches, rand)` returns `{ centre: Vector3, radius: number, squash: number }[]`, one per branch:

- `centre` is the end of the branch's last piece.
- `radius` is `pick(rand, style.clump)` metres, scaled by `0.8 + 0.4·(branch length / longest branch)`, so long branches carry bigger clumps.
- `squash` is `style.squash`. It sets the clump's height over its width: below 1 flattens it (an umbrella), above 1 makes it taller (an oval).

A point "on the shell at depth `d`" is `centre + u·radius·d`, where `u` is a random unit vector with its y scaled by `squash`.

*Alternative considered:* fit the cards to a single envelope shape per species (an ellipsoid or a cone). That is fewer parameters, but it gives smooth blobs with no lobes and no gaps, which is exactly what dreamscape's trees avoid. One clump per branch also keeps each tree's variety, since it follows the random branching.

### 2. Twigs reach the clump's surface (level 3 and up)

- Each twig still starts 40–100% along a tip piece of its own branch.
- It no longer points outward for 0.2–0.32 m. It aims at a point on that branch's clump shell at depth `0.75–1`.
- It is drawn in two pieces, as now, with a node midway and one at its end.
- Cards choose end nodes twice as often as mid nodes. The mid nodes sit near half the radius, so this puts more than 70% of cards in the clump's outer half.

The twig count per tip is unchanged, so the triangle counts are unchanged, and every card still hangs on wood ("Leaves on twigs" holds).

**Level 2** has no twigs. Cards there sit on shell points at depth `0.6–1` of their branch's clump. "Leaves on twigs" asks nothing of level 2.

### 3. Card normals lit like a ball

The card normal becomes `0.5·(out from its clump centre) + 0.3·(out from the crown centre) + 0.2·(node dir)`, normalised. Each clump then shades as a ball, and the crown as a whole still faces out, so the existing crown-normal test should hold. The colour's sun and depth terms are unchanged; baked shade per clump belongs to the next change.

### 4. Crown shape per species

`TreeStyle` gains:

- `clump: Span`: the clump radius in metres.
- `squash: number`: see §1.
- `peak?: number`: the share of the height where branches reach furthest. The default, 0.38, matches today's curve. The branch length becomes `sin(0.77 + 2.12·(f − peak + 0.38))`.

Starting values, to be tuned in the mockup:

| Species | `clump` (m) | `squash` | `peak` | Also |
|---|---|---|---|---|
| Phượng | 0.45–0.6 | 0.5 | 0.38 | `rise` 0.05–0.15, flat branches |
| Đa | 0.55–0.75 | 0.7 | 0.38 | as today |
| Bằng lăng | 0.35–0.45 | 1.2 | 0.38 | `rise` 0.5–0.75 |
| Mai | 0.22–0.3 | 0.9 | 0.38 | as today |
| Đào | 0.3–0.4 | 0.8 | 0.6 | `rise` 0.3–0.55 |

- **Footprint.** It now has to hold the branch reach plus the clump radius, so `spread` and `height` may drop a little. The footprint tests decide.
- **Crown width and height.** These are the extent of the leaf-card centres: the largest horizontal distance between two cards, and the top card minus the lowest.

### 5. One leaf shape per species

- **Shapes.** `SHAPES` loses `spray` and gains `feather` (Phượng), `oval` (Mai), `lance` (Đào), `oblong` (Bằng lăng) and `ficus` (Đa): 14 shapes in a 4×4 grid, so `ATLAS` becomes 1024×1024 and two cells stay free.
- **Testable layouts.** Each new shape is a pure layout function that returns the sprig's blades (position, angle, length, width and outline kind). The draw function only renders that list. Tests check the layout, since jsdom has no canvas.
- **Outlines.** A blade's outline comes from `outline(kind, length, width)`, a pure function that returns points:
  - `oval`: an ellipse-like curve with 12 or more small teeth per side.
  - `lance`: about 5:1, the widest point at a third of its length.
  - `oblong`: about 2.4:1, with near-parallel sides.
  - `ficus`: about 1.7:1, narrowing to a short tip over its last tenth.
  - `feather`: bipinnate. Six to eight side stalks off a central stalk, each carrying 14 or more pairs of tiny leaflets.
- **Using them.** `TREE_STYLES[*].leaf` names the species' shape. `tree()` drops its `spray` switch and uses `style.leaf` at every level. `frond` stays for the fern and Dừa.

*Alternative considered:* draw each leaf on its own card in place of a sprig. That would need about 5–10 times the cards for the same coverage, and break today's frame budget.

## Risks / Trade-offs

- **[Clumps push crowns past their footprints.]** → The radius counts inside the footprint test; tune `spread`, `height` and `clump` there.
- **[Big clumps on few branches look like separate balls on sticks.]** → A clump may overlap its neighbour by up to 30% of its radius, and the mockup shows all five species before any code. If it still looks that way, more branches (a lower `start`) is the lever, not bigger clumps.
- **[Thin leaves, like `lance` and `feather`, vanish at a distance once mipmapped.]** → Draw blades at least 6 px wide in the 256 px cell. The mockup shows the gallery zoomed out.
- **[The texture grows from 3 MB to 4 MB.]** → Accepted.

## Migration Plan

Nothing is stored, so there is nothing to migrate. Rollback is a revert of this change's commits.
