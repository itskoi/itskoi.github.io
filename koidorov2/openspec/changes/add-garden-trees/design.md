# Design

## Context

See proposal.md for why. What the code does today:

- **Brushes.** `BRUSHES` in `src/brushes.ts` lists every brush with its unlock count `at`. A `kind: 'tree'` brush carries a timer `species` from `../src/pomo/session.ts`. The timer's tree picker (`App.tsx`) offers every unlocked `kind: 'tree'` brush. Trees also get shadows (`scene.ts`), per-item tint, tree stroke spacing (`strokeOptions`), a ground-shade radius (`ground.ts`) and a tree row in the gallery and the brush bar.
- **Models.** `model(id, detail, variant)` in `src/models/models.ts` builds level 1 from `BUILDERS[id]` (low-poly drafts; timer trees use `matureTree(species)` from a look table). From level 2 it routes by id: `TREE_STYLES` ids to `tree()`, `tre` to `bamboo()`, `thong` to `pine()`, `dua` to `palm()`. `MODEL_IDS` must equal the painted brushes, and every model at every level must fit its `FOOTPRINT`. `variants()` gives 4 shapes above level 1 to ids in `TREE_IDS`.
- **Broadleaf pipeline** (from `tree-shapes`): `trunkSpine()` → `branches()` → `crownClumps()` → twigs to each clump's shell → leaf cards. One trunk per tree.
- **Leaf atlas.** 16 cells of 256 px in 1024×1024, all used.
- **Gallery.** `galleryLayout()` puts kinds in rows and wraps a row that is too wide; the floor is the 32 m garden.

## Goals / Non-Goals

**Goals:**
- Eleven garden trees built from the existing pipelines with new styles, plus new builders for the pines and the two rosette trees.
- Thông redrawn with the pines' builder, as the user asked in the mockup.
- The timer, its species list and saved timer data stay exactly as they are. Every timer tree except Thông looks exactly as it does now.

**Non-Goals:**
- No autumn colours, seasons or fruit.
- No growth stages or timer use for the new trees.
- No change to the other timer trees, grass, plants or decorations.

## Decisions

### 1. Garden trees are tree brushes without a species

`Brush` becomes `{ kind: 'tree'; species?: Species }`. The eleven new brushes omit `species`; the picker filters on `b.kind === 'tree' && b.species`. Everything else that keys on `kind === 'tree'` (shadows, tint, stroke spacing, ground shade, gallery row, brush-bar group) then treats them as trees with no further change.

*Alternative considered:* a new `kind: 'garden-tree'`. Cleaner in name, but it would touch six places that today ask "is it a tree?", for no difference in behaviour.

### 2. Ids, names, unlocks and heights

| id | name | `at` | height (m) | built by |
|---|---|---|---|---|
| `mespilus` | Snowy mespilus | 54 | 2.9 | `tree()`, 4–6 stems |
| `birch` | West Himalayan birch | 56 | 4.6 | `tree()` |
| `paperbark` | Paperbark maple | 58 | 3.9 | `tree()` |
| `crabapple` | Crab apple | 60 | 3.5 | `tree()` |
| `katsura` | Katsura tree | 62 | 4.6 | `tree()` |
| `ironwood` | Persian ironwood | 64 | 4.0 | `tree()`, 3–5 stems |
| `rowan` | Rowan | 66 | 4.2 | `tree()` |
| `scotspine` | Scots pine | 68 | 4.9 | `conifer(style)` |
| `cabbage` | Cabbage tree | 70 | 3.7 | `rosette(style)` |
| `datepalm` | Canary Island date palm | 72 | 4.2 | `palm(style)` |
| `screwpine` | Screw pine | 74 | 3.2 | `rosette(style)` |

"Height" is the tree's mean top at Detail 3, as built. The spec holds every top within 2.5–5 m, Scots pine tallest and Snowy mespilus shortest; the order between, set in the mockup, does not follow the real trees exactly (the date palm stands below birch and Katsura). `FOOTPRINT` is the measured reach and height over every level and shape, plus 0.05 m of radius and 0.1 m of height.

### 3. Broadleaf garden trees join `TREE_STYLES`

The seven join `TREE_STYLES`, so every broadleaf test (clumps, twigs, roots, footprints, flutter, triangle growth) covers them with no new test code.

**Trunk settings.** `TreeStyle` gains four optional settings, tuned in the mockup:

- `stems: Span`: how many stems leave the ground (default one). Each stem gets the trunk radius ÷ √stems (× 1.25 when forked), the crown's spread × 0.8, and leans out by `tilt`.
- `forkAt: Span`: with `stems`, the height in metres where one common trunk splits into the stems. Without it, the stems rise from the ground, 0.1–0.2 m apart, each with its own root flare.
- `tilt: Span`: how far each stem leans out, in radians (default 0.15–0.3).
- `straight: number`: scales the trunk's lean, bow and wobble (default 1). It multiplies the same random draws, so the draw sequence is unchanged.

Stems draw from their own random stream (`mulberry32(7000 + variant·97)`, the same at every level, so a tree keeps its stems as detail rises), so a style without these settings takes exactly today's path and the five timer broadleaf trees come out byte-identical. A leaning stem is lifted by its foot's dip, so it never sinks into the ground.

**Values from the mockup** (ranges are `[lo, hi]`; anything not listed keeps the default):

| Species | height | trunk form | crown | leaf | bloom |
|---|---|---|---|---|---|
| Snowy mespilus | 1.9 | stems 4–6, tilt 0.25–0.45 | start 0.4–0.5 | `oval` | white blossom |
| West Himalayan birch | 3.5 | one trunk, straight 0.2 | spread 0.75, start 0.3–0.38, rise 0.06–0.16, clump 0.22–0.28, squash 1.6; bark `#ece8de` with dark streaks | `toothed` | none |
| Paperbark maple | default | stems 2–4, forkAt 0.45–0.8, tilt 0.2–0.4 | peak 0.6; bark `#a5452a` | `trifoliate` | none |
| Crab apple | 2.4 | stems 3–5, forkAt 0.6–0.9, tilt 0.5–0.75 | rise 0.08–0.2, squash 0.6 | `oval` | pink blossom |
| Katsura tree | 3.6 | one trunk, straight 0.35 | spread 1.0, start 0.12–0.2, rise 0.15–0.3, peak 0.1, clump 0.26–0.34, squash 1.1 | `heart` | none |
| Persian ironwood | 3.0 | stems 3–5, tilt 0.45–0.7 | spread 1.3, rise 0.1–0.25, squash 0.55, peak 0.75 | `oblong` | none |
| Rowan | 3.0 | one trunk, straight 0.35 | spread 0.65, start 0.4–0.5, rise 0.5–0.75 | `pinnate` | white `floret` |

- **Bark colour.** Birch and maple bark are drawn raw, like all bark, so they keep their light and red values. Birch keeps the existing bark streaks, which break up its white.
- **The five timer broadleaf trees** keep their values. Garden trees may reuse a timer tree's leaf (`oval`, `oblong`).

### 4. Five new leaves; the atlas grows to 1024×1536

Each is a pure sprig layout drawn through `outline()`, as in `tree-shapes`:

- **`heart`** (Katsura): a new `heart` outline from the parametric heart curve, about as long as wide, with the notch at the stalk. The sprig holds 4 leaves along a stalk.
- **`trifoliate`** (Paperbark maple): three leaves of three `toothed` leaflets from one point, the middle one longest.
- **`toothed`** (Birch): a new outline, widest a third of the way up, with a pointed tip and 10 teeth per side. The sprig holds 7 leaves along a stalk.
- **`pinnate`** (Rowan): two leaves of 6 pairs of leaflets along a stalk plus one at its tip.
- **`needles`** (Thông and Scots pine): a stalk with 34 thin `leaflet` blades swept toward its tip.

`SHAPES` grows from 16 to 21, so `ATLAS` becomes 1024×1536 (six rows of four, three cells spare). UV maths already reads `ATLAS.height`.

### 5. Pines: a new `conifer()` builder replaces `pine()`

`conifer(style, detail, variant)` builds both pines:

- **Trunk.** Straight, in 10 pieces, with small root flares and, for Thông, a leader at the top. Bark colour blends to `barkTop` up the trunk. Bark is drawn raw and streaked, like a broadleaf's, from its own random stream.
- **Limbs.** Whorls (tiers) of limbs from `crown` share of the height up. Each limb runs out to a midpoint, with a crook, then levels out to its end; each may be skipped (15% chance) so whorls look uneven. A size profile sets each tier's reach: `cone` (Thông) or `round` (Scots pine).
- **Shelves.** Over the outer part of each limb, `pad()` lays an elliptical shelf of `needles` cards, almost flat in a low dome. With `split`, long limbs get two shelves at different heights. Card count per shelf scales with the shelf's size.

| Style | height | crown | tiers | per tier | profile | reach | lift | crook | pad | padFlat | split | cards | leader | bark |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Thông (`THONG`) | 4.5–4.8 | 0.28–0.34 | `[0, 6, 8, 9, 10]` | 3–5 | cone | 1.25 | 0–0.3 | 0.12 | 0.34–0.46 | 0.35 | no | `[0, 10, 16, 20, 24]` | yes | Thông's today |
| Scots pine (`SCOTS_PINE`) | 4.95–5.2 | 0.45–0.5 | `[0, 5, 6, 7, 8]` | 2–4 | round | 1.15 | 0.2–0.5 | 0.3 | 0.38–0.5 | 0.4 | yes | `[0, 11, 16, 20, 24]` | no | `#5a4636` → `#c0703a` |

`pine()` and its style are deleted. Thông's level-1 draft stays; its footprint radius grows from 1.8 m to 2.4 m, since its lowest shelves reach about 2.3 m out at Detail 5.

*Alternatives considered (both rejected by the user in the mockup):* `pine()` with a style, which gave ladder-like tiers; and needle clumps on the broadleaf `tree()` frame, which gave fuzzy balls.

### 6. Canary Island date palm: `palm()` takes a style

`palm(detail, variant, style = DUA)` keeps Dừa's values as the default, with no new random draws. `PalmStyle` gains optional `ringOut`, `leaflet`, `nuts` and `knob`.

Date palm's style:
- Height 3.0–3.3; trunk radius 0.27 → 0.24, about 1.8× Dừa's at the foot; no lean.
- Rings flush with the trunk (`ringOut` 1.03), alternating shade 0.95 / 1.05.
- A knob of leaf bases at the top: a short limb swelling to 1.45× the top radius and narrowing again, so it shades smoothly like the trunk.
- `[0, 30, 38, 44, 50]` fronds of length 2.2, shortening 0.15, rising from −0.1 to 1.5 rad, droop 0.45, so long fronds arch out into a round crown.
- Wider leaflets (`leaflet` 0.5: width × 1.7), no coconuts, no dead fronds; greens `#4f7a3a`, `#5a8a42`, `#46703a`; trunk `#7a6650`, rings `#6c5a46`.

### 7. Rosette trees: a new `rosette()` builder

`rosette(style, detail, variant)` serves Cabbage tree and Screw pine:

- **Plan, then draw.** `rosettePlan()` lays out the wood, tufts and stilt roots from one random stream seeded by shape alone, so a tree keeps its branches at every level; `rosette()` draws the plan.
- **Candelabra.** A trunk to the first fork at `fork` share of the height, then `branches` limbs leaning out by `spreadAngle`, each forking again up to `forks` times. Limbs bend back toward upright, like a candelabra.
- **Strap leaves.** A `strap()` helper chains `white` cards along a curve and ends in a `petal` tip, so each leaf is a long, arching strap. Each tip carries a tuft whose leaves spiral from upright to level, drooping more toward the outside.
- **Dead leaves** (Cabbage tree). Brown straps hang below each tuft.
- **Stilt roots** (Screw pine). Each root bows out from the trunk to the ground in two limbs.

| Style | fork | branches | forks | spreadAngle | lean | leaf length | width | droop | leaves | extra |
|---|---|---|---|---|---|---|---|---|---|---|
| Cabbage tree | 0.4–0.5 | 2–3 | 2 | 0.55 | 0 | 0.8–1.0 | 0.045 | 0.3 | `[0, 34, 46, 54, 62]` per tuft | dead leaves |
| Screw pine | 0.4–0.5 | 2–3 | 2 | 0.95 | 0.18 | 1.1–1.4 | 0.11 | 0.6 | `[0, 30, 38, 44, 50]` per tuft | stilts `[0, 5, 6, 8, 9]` |

### 8. Level 1 and routing

- **Level-1 drafts.** Each new id gets a draft in `BUILDERS` from a look table keyed by brush id. Broadleaf trees use the same ball-on-trunk draft as `matureTree`, in their colours. Scots pine uses Thông's cone draft, recoloured; Thông keeps its own. The palms and rosettes use Dừa's draft, recoloured.
- **Routing.** `model()` routes `thong` and `scotspine` to `conifer()`, `datepalm` to `palm()`, and `cabbage` and `screwpine` to `rosette()`. `TREE_IDS` gains the eleven ids, so they get four variants.

### 9. Gallery

Nineteen trees wrap into four tree rows. With every row spaced by its widest item the gallery came to 37.9 m deep on a 32 m floor, so each row now sits just clear of everything in front of it, pair by pair, and slides sideways (inside the floor, in 0.1 m steps) to where it can sit furthest forward. Small items nestle beside big ones; the layout is 31 m deep with the old `GAP` of 0.6 m, trees at full size.

## Risks / Trade-offs

- **[The gallery overflows its floor.]** → The layout test fails first; tighten `GAP` or give the gallery a bigger floor.
- **[Trunk settings change `tree()` for every broadleaf.]** → Stems use their own random stream and `straight` scales existing draws, so without the new settings `tree()` takes exactly today's path. A byte-identical hash test of the five timer broadleaf trees guards it.
- **[Sharing `palm()` disturbs Dừa.]** → Defaults reproduce today's values with no new random draws; Dừa's hash test catches drift.
- **[Thông changes.]** → Wanted by the user. Its tests that describe the old shape (leaf shape `narrow`, the narrow-cone check) are rewritten to the new spec; its level-1 draft stays and its footprint widens to 2.4 m.
- **[Persian ironwood is wide.]** → About 4.5 m across at Detail 5 in the spike; its footprint is set from measurement, and the gallery test decides if it fits.
- **[Draw cost.]** → A garden full of the new trees costs about the same as one of timer trees. Leaf texture memory grows from 4 MB to 6 MB.
- **[Close unlocks.]** → Milestones are two sessions apart, as most are today; the unlock dialog already names several at once.

## Migration Plan

Nothing stored changes. New brush ids only appear in saved gardens once painted; an old app version would skip unknown ids, as `isBrushId` already filters them. Rollback is a revert of this change's commits.
