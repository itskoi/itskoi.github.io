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
- Eleven garden trees built from the existing pipelines with new styles, plus one new builder for the two rosette trees.
- The timer, its species list and saved timer data stay exactly as they are. The timer trees look exactly as they do now.

**Non-Goals:**
- No autumn colours, seasons or fruit.
- No growth stages or timer use for the new trees.
- No change to the timer trees, grass, plants or decorations.

## Decisions

### 1. Garden trees are tree brushes without a species

`Brush` becomes `{ kind: 'tree'; species?: Species }`. The eleven new brushes omit `species`; the picker filters on `b.kind === 'tree' && b.species`. Everything else that keys on `kind === 'tree'` (shadows, tint, stroke spacing, ground shade, gallery row, brush-bar group) then treats them as trees with no further change.

*Alternative considered:* a new `kind: 'garden-tree'`. Cleaner in name, but it would touch six places that today ask "is it a tree?", for no difference in behaviour.

### 2. Ids, names, unlocks and heights

| id | name | `at` | height (m) | built by |
|---|---|---|---|---|
| `mespilus` | Snowy mespilus | 54 | 2.6 | `tree()`, 4 stems |
| `birch` | West Himalayan birch | 56 | 4.5 | `tree()` |
| `paperbark` | Paperbark maple | 58 | 3.1 | `tree()` |
| `crabapple` | Crab apple | 60 | 2.9 | `tree()` |
| `katsura` | Katsura tree | 62 | 4.3 | `tree()` |
| `ironwood` | Persian ironwood | 64 | 3.4 | `tree()`, 3 stems |
| `rowan` | Rowan | 66 | 3.7 | `tree()` |
| `scotspine` | Scots pine | 68 | 5.0 | `pine(style)` |
| `cabbage` | Cabbage tree | 70 | 4.0 | `rosette(style)` |
| `datepalm` | Canary Island date palm | 72 | 4.6 | `palm(style)` |
| `screwpine` | Screw pine | 74 | 3.3 | `rosette(style)` |

Heights keep the real trees' order of size, squeezed into 2.5–5 m. "Height" is the tree's top at Detail 3; `FOOTPRINT` is set from measurement with a little room, as for the timer trees.

### 3. Broadleaf garden trees join `TREE_STYLES`

The seven join `TREE_STYLES`, so every broadleaf test (clumps, twigs, roots, footprints, flutter, triangle growth) covers them with no new test code. Starting values, tuned in the mockup:

| Species | `spread` | `start` | `rise` | `clump` | `squash` | `peak` | bark | leaf | bloom |
|---|---|---|---|---|---|---|---|---|---|
| Snowy mespilus | 0.9 | 0.35–0.45 | 0.3–0.5 | 0.22–0.3 | 0.9 | 0.5 | `#6b5a4c` | `oval` | `blossom`, white, 0.5 |
| West Himalayan birch | 0.7 | 0.3–0.4 | 0.35–0.6 | 0.25–0.32 | 1.4 | 0.45 | `#ece8de`, dark streaks | `toothed` | none |
| Paperbark maple | 1.0 | 0.35–0.45 | 0.25–0.45 | 0.32–0.42 | 0.8 | 0.45 | `#a5452a` | `trifoliate` | none |
| Crab apple | 1.1 | 0.3–0.4 | 0.2–0.35 | 0.28–0.36 | 0.7 | 0.5 | `#5a4232` | `oval` | `blossom`, pink, 0.5 |
| Katsura tree | 0.75 | 0.3–0.4 | 0.45–0.7 | 0.3–0.38 | 1.5 | 0.4 | `#5e5046` | `heart` | none |
| Persian ironwood | 1.3 | 0.3–0.4 | 0.3–0.5 | 0.35–0.45 | 0.7 | 0.7 | `#6e6258` | `oblong` | none |
| Rowan | 0.8 | 0.35–0.45 | 0.4–0.6 | 0.28–0.36 | 1.2 | 0.45 | `#6a625a` | `pinnate` | `floret`, white, 0.3 |

- **Several stems.** `TreeStyle` gains optional `stems: Span` (default one). With `stems`, `tree()` grows that many thinner spines (radius ÷ √stems) from points 0.1–0.2 m apart, each leaning 0.15–0.3 rad outward, and shares the branches among them. Branches, clumps and twigs then work as now.
- **Bark colour.** Birch and maple bark are drawn raw, like all bark, so they keep their light and red values. Birch keeps the existing bark streaks, darkened, for its dark bands.
- **The five timer broadleaf trees** keep their values, so their tests and looks are unchanged. Each species still has a leaf of its own among the timer trees; garden trees may reuse a timer tree's leaf (`oval`, `oblong`).

### 4. Four new leaves; the atlas grows to 1024×1280

Each is a pure sprig layout drawn through `outline()`, as in `tree-shapes`:

- **`heart`** (Katsura): a new `heart` outline, about as long as wide, with a notch at the base. The sprig holds 5–6 leaves in opposite pairs along a stalk.
- **`trifoliate`** (Paperbark maple): three `oval`-like leaflets from one point, the middle one longest. The sprig holds three such leaves.
- **`toothed`** (Birch): a new small outline about 1.6:1 with a pointed tip and 10 teeth per side. The sprig holds 7 leaves alternating along a stalk.
- **`pinnate`** (Rowan): 6 pairs of `leaflet` blades along a stalk plus one at its tip. The sprig holds two such leaves.

`SHAPES` grows from 16 to 20, so `ATLAS` becomes 1024×1280 (a fifth row of four). UV maths already reads `ATLAS.height`.

### 5. Scots pine: `pine()` takes a style

`pine(detail, variant, style = THONG)` keeps Thông's values as the default. The default must not add random draws, so Thông's shapes stay the same.

Scots pine's style:
- `height` 4.8–5.1.
- Bark `#5a4636` below 30% of the height, blending to `#c0703a` above 60%.
- Branches only from 55% of the height.
- Branch length rising with height to a peak at 85%, so the top spreads flat (Thông's taper downward).
- Branches about level, not drooping, and slightly bluer greens.

### 6. Canary Island date palm: `palm()` takes a style

`palm(detail, variant, style = DUA)` keeps Dừa's values as the default, with no new random draws.

Date palm's style:
- Trunk radius 0.26 → 0.22, about 1.7× Dừa's 0.15 at the foot.
- Lean offset 0 (straight).
- Rings every 0.25 m for leaf scars.
- `[0, 24, 30, 34, 38]` fronds of length 1.5.
- Rise spread from −0.6 to 0.9 rad, so fronds fill a ball around the top.
- Droop 0.3 in place of 0.55 (stiff).
- Leaflet cards turned up less (`−0.35`).
- Darker greens.
- No dead fronds.

### 7. Rosette trees: a new `rosette()` builder

`rosette(style, detail, variant)` serves Cabbage tree and Screw pine:

- **Trunk.** A trunk to the first fork at `fork` share of the height, then `branches` (Cabbage tree 3–4, Screw pine 3–5) leaning 0.3–0.6 rad out. Each branch may fork once more above level 3 (Cabbage tree only).
- **Leaf balls.** Each branch tip carries a ball of `narrow` cards radiating in all directions, the lower ones drooping. Cabbage tree has thin, long leaves (0.6–0.8 m). Screw pine has wider, stiffer leaves in a spiral, using `lance`.
- **Stilt roots** (Screw pine). `[0, 4, 5, 6, 7]` straight roots from 0.4–0.9 m up the trunk to the ground, 0.35–0.6 m out.
- **Counts.** Leaf cards `[0, 60, 120, 180, 220]` per tree, so it costs about what Tre did before `tree-shapes`.

### 8. Level 1 and routing

- **Level-1 drafts.** Each new id gets a draft in `BUILDERS` from a look table keyed by brush id. Broadleaf trees use the same ball-on-trunk draft as `matureTree`, in their colours. Scots pine uses Thông's cone draft, recoloured. The palms and rosettes use Dừa's draft, recoloured.
- **Routing.** `model()` routes `scotspine` to `pine()`, `datepalm` to `palm()`, and `cabbage` and `screwpine` to `rosette()`. `TREE_IDS` gains the eleven ids, so they get four variants.

### 9. Gallery

Nineteen trees wrap into more tree rows. The floor is 32 m; the trees' footprints are 1.5–3.5 m in radius, so about five trees fit per row and four rows take about 22 m of depth before other kinds. The existing "every item inside the ground" test decides. If it fails, the lever is the gallery's own spacing (`GAP`), not smaller trees.

## Risks / Trade-offs

- **[The gallery overflows its floor.]** → The layout test fails first; tighten `GAP` or give the gallery a bigger floor.
- **[Several stems change `tree()` for every broadleaf.]** → With no `stems`, `tree()` must take exactly the path it takes today, so the timer trees' tests (and their random sequences) are untouched.
- **[Sharing `pine()` and `palm()` disturbs Thông and Dừa.]** → Defaults reproduce today's values with no new random draws. The existing Thông and Dừa tests and the level-1 snapshot catch any drift.
- **[Draw cost.]** → A garden full of the new trees costs about the same as one of timer trees. Leaf texture memory grows from 4 MB to 5 MB.
- **[Close unlocks.]** → Milestones are two sessions apart, as most are today; the unlock dialog already names several at once.

## Migration Plan

Nothing stored changes. New brush ids only appear in saved gardens once painted; an old app version would skip unknown ids, as `isBrushId` already filters them. Rollback is a revert of this change's commits.
