# Design

## Context

See proposal.md for why. The code involved today, in `src/models/detailed.ts` unless noted:

- **Branches.** `branches()` sends one branch per trunk piece from `firstBranch` up. Each branch is turned about 137° from the one below, and its length is `spread · (0.62–1.04) · sin(0.77 + 2.12·f)`, where `f` is the piece's share of the trunk height. That curve peaks at `f ≈ 0.38`, so every species is widest about a third of the way up its trunk. Each branch is drawn in 3 pieces, and pieces 2 and 3 become `tips`.
- **Leaf nodes.** At level 2, each tip's two ends are the nodes. From level 3, `TWIGS` (5, 7, 8) twigs grow per tip. Each is 0.2–0.32 m long, starts 40–100% along the tip, points outward with a random offset, and is cut into two pieces, adding a node midway and one at its end.
- **Leaf cards.** `TREE_LEAVES` cards (400, 1200, 2500, 3000) cycle through the nodes, each moved by at most 0.03 m. A card's normal is `0.65·(out from crown centre) + 0.35·(node dir)`. Its colour gets a sun term (from height) and a depth term (from distance to the crown centre). From level 3, every non-Phượng tree uses the `spray` shape; at level 2 it uses `style.leaf`.
- **Atlas.** `src/models/leaves.ts` draws 10 shapes into a 4×3 grid of 256 px cells (1024×768). `spray` is used only by trees. `frond` is used by Phượng and the fern; Dừa's leaflets are `narrow`.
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
- No change to broadleaf trunks, roots, sway, flutter, or Thông.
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
- It is drawn in two pieces, as now, with a node 55% of the way along and one at its end. A twig from low on its branch would leave that node outside the clump, so it is bent in to depth 0.9 at most.
- Cards choose end nodes twice as often as mid nodes. The mid nodes sit near half the radius, so this puts more than 70% of cards in the clump's outer half.

The twig count per tip is unchanged, so the triangle counts are unchanged, and every card still hangs on wood ("Leaves on twigs" holds).

**Level 2** has no twigs. Cards there sit on shell points at depth `0.6–1` of their branch's clump. "Leaves on twigs" asks nothing of level 2.

### 3. Card normals lit like a ball

The card normal becomes `0.42·(out from its clump centre) + 0.45·(out from the crown centre) + 0.13·(node dir)`, normalised. Each clump then shades as a ball, and the crown as a whole still faces out (the existing crown-normal test needs more than 95% of Phượng's card normals facing out of the crown; the first blend, 0.5/0.3/0.2, gave 85%). The sun term is clamped to the tips' height range, since clump cards can hang below the lowest tip. The colour's sun and depth terms are unchanged; baked shade per clump belongs to the next change.

### 4. Crown shape per species

`TreeStyle` gains:

- `clump: Span`: the clump radius in metres.
- `squash: number`: see §1.
- `peak?: number`: the share of the height where branches reach furthest. The default, 0.38, matches today's curve. The branch length becomes `sin(0.77 + 2.12·(f − peak + 0.38))`.

Values as built, tuned from the mockup's by the footprint, crown-shape and branch tests:

| Species | `clump` (m) | `squash` | `peak` | Also |
|---|---|---|---|---|
| Phượng | 0.4–0.55 | 0.3 | 0.75 | `height` 2.9, `spread` 1.45, `start` 0.45–0.5 (at least 4 branches), `rise` 0.03–0.1 |
| Đa | 0.55–0.75 | 0.6 | 0.38 | `height` 3.9, `start` 0.4–0.5 (roots still hang from outer branches) |
| Bằng lăng | 0.26–0.34 | 2.4 | 0.38 | `height` 2.75, `spread` 0.5, `rise` 0.6–0.85 |
| Mai | 0.22–0.3 | 0.9 | 0.38 | as today |
| Đào | 0.3–0.4 | 0.8 | 1 | `rise` 0.15–0.3 |

- **Footprint.** It now has to hold the branch reach plus the clump radius, so `spread` and `height` may drop a little. The footprint tests decide.
- **Crown width and height.** These are the extent of the leaf-card centres: the largest horizontal distance between two cards, and the top card minus the lowest.
- **A card's own clump.** Tests find it from the order `tree()` lists nodes: clump by clump, 6 per clump at level 2 and from level 3 three per twig on each branch's two outer pieces. Card `i` hangs on node `i`, wrapping round. Clumps overlap, so the nearest clump is not always a card's own. A card's distance from its clump is measured with y divided by `squash`, and from its base (a blossom's middle).

### 5. One leaf shape per species

- **Shapes.** `SHAPES` loses `spray` and gains `feather` (Phượng), `oval` (Mai), `lance` (Đào), `oblong` (Bằng lăng), `ficus` (Đa), `bamboo` (Tre, §6) and `palmlet` (Dừa, §7): 16 shapes filling a 4×4 grid, so `ATLAS` becomes 1024×1024.
- **Testable layouts.** Each new shape is a pure layout function that returns the sprig's blades (position, angle, length, width and outline kind). The draw function only renders that list. Tests check the layout, since jsdom has no canvas.
- **Outlines.** A blade's outline comes from `outline(kind, length, width)`, a pure function that returns points:
  - `oval`: an ellipse-like curve with 12 or more small teeth per side.
  - `lance`: about 5:1, the widest point at a third of its length.
  - `oblong`: about 2.4:1, with near-parallel sides.
  - `ficus`: about 1.7:1, narrowing to a short tip over its last tenth.
  - `feather`: bipinnate. Six to eight side stalks off a central stalk, each carrying 14 or more pairs of tiny leaflets.
- **Using them.** `TREE_STYLES[*].leaf` names the species' shape. `tree()` drops its `spray` switch and uses `style.leaf` at every level. `frond` stays for the fern.

- **`bamboo`**: a thin twig with 7 `lance` blades about 8:1 hanging off its outer part, alternating sides, each within 0.67 rad of the twig and pointing on toward its tip, like the fingers of a hand.
- **`palmlet`**: one side of a stretch of frond. 13 `lance` leaflets about 11:1 rise from the cell's base line, all leaning 0.3 rad toward +x, so the frond's tip lies along the card's `side`.

*Alternative considered:* draw each leaf on its own card in place of a sprig. That would need about 5–10 times the cards for the same coverage, and break today's frame budget.

### 6. Tre: an arching clump (added 25 December 2026)

`bamboo()` is rebuilt from level 2; level 1 keeps its draft.

- **Canes.** `[8, 10, 12, 14, 16]` slender canes, radius 0.034 m tapering by 65%. Each foot lies 0.06–0.26 m from the centre. A random `lean` in 0–1 sets `h = 5.1 − 1.2·lean` and `arch = 0.85 + 0.65·lean` m, so outer canes stand lower and lean further. A cane at height share `t` sits at `foot + out·arch·t^2.2`, `y = h·(t − 0.24·t³)`, so it rises straight, leans out over its top and nods at the tip (about 3–3.9 m tall). Joints every 0.4 m keep today's rings.
- **Branchlets.** At each joint from a third of the way up, one branchlet leaves to alternating sides, a little out and level, 0.25–0.5 m long and shortening toward the tip. Each carries sprays at 35%, 70% and 100% of its length, and every cane tip carries two more, so no cane ends bare.
- **Leaves.** `[0, 150, 300, 450, 600]` `bamboo` cards, 0.5–0.75 m tall (today `[0, 30, 60, 100, 140]` `narrow` cards). Each reaches out along its branchlet and droops (`up` 0.35–0.85 below level), lying in loose layers. The user found the first fans too thin, then the bigger radial fans unnatural; small drooping sprays in quantity read as bamboo.
- **Testable canes.** The exported `bambooCanes(detail, variant)` returns each cane's curve from its own random stream; `bamboo()` draws branchlets and leaves from a second stream.
- **Footprint.** The arch puts leaves up to about 2.62 m out, so `FOOTPRINT.tre` grows to radius 2.7 m. Height stays within 5 m (about 4.05 m).

### 7. Dừa: full, tiered fronds (added 25 December 2026)

`palm()` keeps its trunk and coconuts. Its fronds are rebuilt from level 2:

- **Count and tiers.** `[0, 12, 16, 18, 20]` fronds, turned 2.4 rad apart. Frond `f` of `n` has age share `f/n`. It rises at `−0.25 + 1.15·age` rad, so the first fronds droop and the last stand up, and its length is `1.9·(1 − 0.3·age)` m. The spine is `top + out·len·t·cos(rise) + y·len·(sin(rise)·t − 0.55·t²)`.
- **Leaflets.** Each frond is cut into `[0, 5, 6, 7, 8]` stretches, each with a `palmlet` card on each side. A card's `up` is the frond's side, pointing down by 0.55 (an upturned V). Its height is `1.05·(1 − 0.45·t)` m and its width is the stretch's length plus 50%, so neighbouring cards overlap and the frond reads full.
- **Dead fronds.** From level 3, 2 brown (`#8a7048`) fronds rise at −1.1 rad and droop steeply against the trunk.
- **Rachis.** Thinner than today, at 0.016 to 0.008 m, and drawn from level 3 as today, so the trunk stays level 2's only solid.
- **Testable trunk.** The exported `palmTrunk(detail, variant)` returns the trunk curve from its own random stream; `palm()` draws fronds and coconuts from a second stream.

## Risks / Trade-offs

- **[Clumps push crowns past their footprints.]** → The radius counts inside the footprint test; tune `spread`, `height` and `clump` there.
- **[Big clumps on few branches look like separate balls on sticks.]** → A clump may overlap its neighbour by up to 30% of its radius, and the mockup shows all five species before any code. If it still looks that way, more branches (a lower `start`) is the lever, not bigger clumps.
- **[Thin leaves, like `lance` and `feather`, vanish at a distance once mipmapped.]** → Draw blades at least 6 px wide in the 256 px cell. The mockup shows the gallery zoomed out.
- **[The texture grows from 3 MB to 4 MB.]** → Accepted.
- **[Dừa's leaves reach close to its 2.8 m footprint.]** → As built they reach 2.39–2.64 m. Shorten fronds by up to 10% if a later change pushes past it.
- **[A wider Tre crowds its neighbours.]** → Its footprint grows to 2.7 m, so the selection ring shows the real reach. Arch can drop by 0.15 m if the user finds it too wide; the arching-canes scenario still holds.

## Migration Plan

Nothing is stored, so there is nothing to migrate. Rollback is a revert of this change's commits.
