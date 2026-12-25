# Proposal

## Why

The user wants dreamscape.garden's range of trees in koidorov2: on 25 December 2026 they asked for eleven of its species, plus a bamboo and a palm (Tre and Dừa, reshaped in `tree-shapes`). The garden has only the eight Vietnamese timer trees, so a long-time user's garden repeats the same few shapes. The eleven trees are for the garden only: the timer's species list is shared with the first Koidoro app and must not change.

In the mockup the user also asked for Thông to be redrawn the same way as Scots pine, so this change also changes one timer tree's look. How the timer uses Thông stays the same.

## What Changes

- **Eleven garden trees**, in brush-bar order after Đa, with English names: Snowy mespilus, West Himalayan birch, Paperbark maple, Crab apple, Katsura tree, Persian ironwood, Rowan, Scots pine, Cabbage tree, Canary Island date palm and Screw pine.
- **Unlocks**: one every two sessions after Đa (52), from Snowy mespilus at 54 to Screw pine at 74.
- **Garden only**: they paint, select, move and cast shadows like the timer trees, show in the gallery and follow the Detail slider, but the timer never offers them. They have no growth stages. The timer's species list and saved timer data are unchanged.
- **Shapes, in the `tree-shapes` style**:
  - Seven broadleaf trees grow clump crowns, each with its own crown, bark, leaf and trunk form: Snowy mespilus (a small vase of stems, white blossom), West Himalayan birch (a straight, slim white trunk, narrow crown), Paperbark maple (forks low, cinnamon bark, three-part leaf), Crab apple (forks low and spreads, pink blossom), Katsura tree (a straight trunk under an upright cone, round heart-shaped leaves), Persian ironwood (wide, with several stems) and Rowan (an upright single trunk, leaflets in a row, white flower heads).
  - Pines (Thông and Scots pine): a straight trunk with whorls of limbs carrying flat, layered shelves of needles. Thông is a layered cone; Scots pine has a rounded, uneven crown over an orange upper trunk.
  - Canary Island date palm: a thick, straight trunk with flush rings and a swollen knob of leaf bases, under a round crown of long, arching fronds.
  - Cabbage tree and Screw pine: candelabra forks ending in tufts of long, arching strap leaves. Cabbage tree has dead leaves hanging below each tuft; Screw pine stands on bowed stilt roots.
- **Leaves**: five new leaf shapes (heart, three-part, small toothed, leaflets in a row, needle twig); the atlas grows from 16 to 24 cells.
- **Sizes**: heights 2.5–5 m, keeping the real trees' order of size.
- **Level 1**: each new tree gets a simple low-poly draft, like today's trees.
- Autumn colours wait for a later seasons change.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `brush-unlocks`: the milestone table gains the eleven garden trees, 54 to 74.
- `focus-timer`: the tree picker offers only the eight timer trees, never a garden tree.
- `model-gallery`: the tree rows hold nineteen trees.
- `garden-detail`: adds the garden trees' shapes, at every level, and a look approval; changes Thông's shape in "Trees branch and leaf out".

## Impact

- **Code** (`koidorov2/src/`):
  - `brushes.ts`: eleven tree brushes without a timer species.
  - `App.tsx`: the tree picker skips brushes without a species.
  - `models/leaves.ts`: five new shapes; `ATLAS` grows to 1024×1536.
  - `models/detailed.ts`: seven new `TREE_STYLES`, and `tree()` gains settings for stems, fork height, stem lean and straightness; a new `conifer()` builder replaces `pine()`, which is deleted; `palm()` takes a style; a new `rosette()` builder.
  - `models/models.ts`: level-1 drafts, footprints, variants and model routing for the new ids.
- **Not changed**: `../src/pomo/` and the timer's species list; every timer tree's look except Thông's; saved gardens (new ids only appear once painted).
- **Cost**: leaf texture memory grows from 4 MB to 6 MB. Each new tree costs about as much to draw as the timer tree it is built like.
