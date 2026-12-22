# Design

## Context

See proposal.md for why. The relevant code today:

- **Tree.** `tree()` in `src/models/detailed.ts` calls a recursive `grow()`. The trunk is one `limb()` cylinder from `(0, 0.2·R, 0)` along a near-vertical `lean`, with radius `R → 0.68·R`. It then splits 2–3 ways, `SPLITS` levels deep, with each child at `0.62×` its parent's radius. The last branches are `tips`. Twigs (from level 3) and leaf cards hang from them, and Đa's aerial roots drop from the outermost `forks`. Flared roots are separate cylinders from the trunk's foot.
- **Bark colour.** `limb()` calls `Sink.bark()`, which lifts the colour with `pastel()` (lightness 52–88%) and then `deepen()`s each vertex toward a 50% floor. So `#4a3a30` (24% lightness) is drawn at about 61%, which reads as pale orange.
- **Breeze.** `motion.ts` `BREEZE` (`speed 1.9`, `tremorSpeed 3.73`, `tremor 0.39`) and `SWAY_AMOUNT 0.06` feed the shader in `scene.ts` `withSway()`. There `SWAY = { plant: 1.4×, tree: 0.12× }`. Leaf cards add `LEAF_FLUTTER 0.048 · size` at their tips, and lawn sprays add `LAWN_FLUTTER 0.05`. The flutter offset is `(w, 0.24w, −0.5w) · flutter`, and the bend is `w · amount · y^1.5 · (1, 0.6)`.
- **jx3d's tree** (`src/village/foliage-kit.ts`, `addTree()` and `branch()`, read 2026-12-22, no licence). The trunk is 9–12 short prisms stacked over the full height `h`. Each step goes up `h/steps` plus a fixed lean (±11.5% of `h` in total), plus a random sideways move of up to `±0.022·h`. The radius at step *i* is `radius · (1 − i/steps)^1.42`, and each piece runs from `1.17×` to `0.95×` it, so every joint bulges. From step `steps · (0.24–0.43)` up, each step sends out one branch at `side + i·2.4 rad (±0.26)`. Its length is `spread · (0.62–1.04) · sin(0.77 + 2.12·f)`, and it climbs `h · (1 − f) · (0.29–0.68)`. It is built in 3 pieces, with each joint scattered `0.07·h/3` and lifted by `arch · climb` (`arch` 0.14–0.38). Its radii are `rad·(4−s)·0.21 + 0.006 → rad·(3.5−s)·0.21 + 0.004`. Twigs grow from joints 2 and 3. Roots are 5–6 prisms from `2.5·radius` up the trunk to `(1.9–3.6)·radius` out on the ground, with radius `0.76·radius → 0.022`. The bark is a 5-brown palette × `0.82–1.4`, picked per side of each prism.
- Level 1 trees are built in `models.ts` and are not touched.

## Goals / Non-Goals

**Goals:** rebuild broadleaf trees from level 2 with jx3d's structure, and change bark colour and breeze amplitude and speed, all inside the existing pipeline: one merged geometry per tree, `limb()` for every piece of wood, the existing twig and leaf-card code, and one shader driven by `BREEZE`.

**Non-Goals:** no new shader paths, no change to leaf colours, card shapes or counts, no change to Thông, Dừa or Tre, and no change to the timer tree's stage scaling.

## Decisions

### 1. Trunk: `trunkSpine()`

New exported `trunkSpine(style, detail, rand)` returns `{ points: Vector3[], radii: number[], firstBranch: number }` with `n = at(detail, TRUNK_STEPS)` pieces, where `TRUNK_STEPS = [0, 8, 12, 14, 16]` (jx3d uses 9–12; 12 at level 3 gives enough branches to fill the crown, tried in the mockup):

- The base is `(0, 0.2·R, 0)` as today, and the top is `base + lean · style.height`, using today's `lean`.
- Point *k* at `t = k/n` lies on the base→top line, offset by `bendDir · bow · sin(πt)`, where `bendDir` is a random horizontal direction and `bow = height · (0.04 + 0.04·rand())`. Every point except the first and last then moves by a random horizontal jitter of up to `±0.022·height` on each axis. The jitter is per point, not a random walk, so the trunk wobbles at each joint but never drifts. The largest offset from the line is about `bow ± 0.031·height`, which keeps the spec's 2–15%.
- `radii[k] = R · (1 − t)^1.42`, so the top point has radius 0.
- `firstBranch = floor(n · range(style.start))` is the step where branches begin (see §2).
- `tree()` draws piece *k* with `limb(points[k], points[k+1], 1.17·radii[k], 0.95·radii[k])`, so each joint bulges as in jx3d. The 4% overrun stays.

*Alternatives:* a smooth swept tube along a curve. jx3d gets its knotty look from bulging joints, and a tube would need a ring builder separate from `limb()`, losing the groove columns and bark shading. Another option was keeping today's forking crown with only the trunk rebuilt. The user chose jx3d's full structure.

### 2. Branches from the trunk, in a spiral

`grow()`, `SPLITS`, `TWIG_REACH` and the `first` length go. After the trunk, the exported `branches(style, spine, rand)` returns one branch for each step `i` from `spine.firstBranch` to `n − 1`, and `tree()` draws them:

- `f = i/n`, `angle = side + 2.4·i + range(−0.26, 0.26)`, where `side` is random per tree.
- `size = style.spread · range(0.62, 1.04) · sin(0.77 + 2.12·f)`, and `climb = style.height · (1 − f) · range(style.rise)`.
- `dir = (cos(angle)·size, climb, sin(angle)·size)`, with its z scaled by `lateral = range(0.66, 1)` per tree (jx3d's 0.66–1.14, capped at 1 so no crown grows wider than its `spread`).
- 3 pieces from `points[i]`: joint `s` is `points[i] + dir·s/3`, scattered horizontally by `±0.07·height/3` and vertically by `±0.012·height`, and lifted by `dir.y · range(style.arch)` for `s < 3`. Piece `s` is a `limb()` with radii `radii[i]·(4−s)·0.21 + 0.006 → radii[i]·(3.5−s)·0.21 + 0.004`.
- Pieces 2 and 3 are pushed to `tips`, and their end joints to `forks`. From there the existing code runs unchanged: crown centre, twigs from tips at level ≥ 3, leaf nodes, leaf cards, and Đa's aerial roots from the outermost forks.

The branch count rises with `n` (about 4–5 at level 2, 7–8 at level 3 and 9–11 at level 5), so the triangle-growth check still holds. `2.4 rad ± 0.26` keeps consecutive branches at least 122° apart, inside the spec's 90°.

`TreeStyle` loses `reach`, `trunk`, `spread` (radians), `lift` and `ratio`, and gains:

| Species | `height` | `spread` (m) | `trunkRadius` | `start` | `rise` | `arch` |
|---|---|---|---|---|---|---|
| Phượng | 3.8 | 1.6 | 0.22 | 0.35–0.45 | 0.15–0.35 | 0.14–0.3 |
| Mai | 2.9 | 0.85 | 0.14 | 0.3–0.4 | 0.35–0.65 | 0.2–0.38 |
| Đào | 2.9 | 0.85 | 0.14 | 0.3–0.4 | 0.3–0.6 | 0.2–0.38 |
| Bằng lăng | 3.2 | 1.05 | 0.17 | 0.3–0.4 | 0.45–0.7 | 0.2–0.38 |
| Đa | 4.0 | 2.0 | 0.30 | 0.35–0.45 | 0.1–0.3 | 0.14–0.3 |

These values were tuned in the mockup so that variants 0–3 at level 3 fit their footprints with level-3 cards; the tests make the final call at every level: the footprint check caps `height` (crown top is about `height + 1 m` of twig and card) and `spread` (reach is about `1.04·spread` plus the trunk's lean and bow, a twig and a card). The crown-shape check keeps Phượng and Đa wider for their height. `start ≥ 0.3` keeps the taper at the lowest branch at `(0.7)^-1.42 ≈ 1.66×` or more, above the spec's 1.6×.

### 3. Roots and raw, streaky bark

**Flared roots** follow jx3d. There are `at(detail, ROOTS)` of them (unchanged, 4–6), each a `limb()` from `(0, 2.5·R, 0)` inside the trunk to `out · R·range(1.9, 3.6)` at height 0.05 m, with radius `0.76·R → 0.022`. The 0.05 m end keeps the 4% overrun and the end rim above the ground. Aerial roots are unchanged.

**Bark.** `Sink.bark()` gets a `raw` flag. When set, it skips `pastel()` and `deepen()` and writes `color × shadeAt(...)` directly. `limb()` gets a trailing `streak?: Rand`. When it is given, the bark is raw, each ring column `c` gets a gain `g[c] = 0.82 + 0.58·streak()` (the seam column reuses `g[0]`), and the shade is `g[c] · (0.5 + 0.5·k)`, where `k` is today's ground, underside and groove term (0.3–1). The 0.5 floor stops the base from going black. `tree()` passes its `rand` for every limb: trunk, branches, twigs and both kinds of root. Thông, Dừa, Tre and plants pass nothing.

The authored barks (`#4a3a30`, `#4e3826`, `#5a4636`, `#5e4e40`) are tried first. With gain ≤ 1.4 the brightest is `#5e4e40 × 1.4` ≈ 43% lightness, so most vertices stay under 45%. If they read near-black under the lights, they get lifted at approval. They are constants, so tuning them does not change the spec.

### 4. Calm breeze: constants only

| Constant | Was | Becomes | Effect |
|---|---|---|---|
| `BREEZE.speed` | 1.9 | 1.1 | wave period 3.3 s → 5.7 s |
| `BREEZE.tremorSpeed` | 3.73 | 2.2 | tremor period 1.7 s → 2.86 s |
| `BREEZE.tremor` | 0.39 | 0.25 | peak wind 1.39 → 1.25 |
| `SWAY_AMOUNT` | 0.06 | 0.03 | plant and trunk bend halved |
| `LEAF_FLUTTER` | 0.048 | 0.024 | leaf tip flutter halved |
| `LAWN_FLUTTER` | 0.05 | 0.025 | spray tip flutter halved |

Checking against the spec, with peak wind 1.25, `|(1, 0.24, −0.5)| = 1.14` and `|(1, 0.6)| = 1.17`:

- Lawn tip: 0.025 · 1.25 · 1.14 ≈ 3.6 cm, within 4 cm.
- Largest leaf card (level 2, 0.85 · 1.2 = 1.02 m): 0.024 · 1.02 · 1.25 · 1.14 ≈ 3.5 cm, within 4 cm.
- 1 m plant: 0.042 · 1.25 · 1.17 ≈ 6.1 cm, within 7 cm.
- 5 m tree top: 0.0036 · 11.2 · 1.25 · 1.17 ≈ 5.9 cm, within 7 cm.

The shader still prints `BREEZE` with `toFixed(2)`, so it follows these values with no edit. `SWAY` in `scene.ts` is exported so the amplitude test can read the plant and tree factors rather than copy them.

*Alternative:* add a global "wind strength" uniform. Rejected because no one asked for a control, and constants are the smallest change.

## Testing hooks

- **Trunk.** Tested on `trunkSpine()` output directly. Taper: `radii[0] / radii[firstBranch] ≥ 1.6` and `radii.at(-2) / radii[0] < 0.2`. Wobble: `points.length − 1 ≥ 7`, and the largest distance of a point from the base→top line is 2–15% of the height. Variety: the bend directions for variants 0–3 are not all within 30° of each other.
- **Branches.** `branches()` returns each branch's angle, start height and pieces. Checks: at least 4 branches, none starting below 30% of the height, consecutive angles at least 90° apart (mod 2π), and 3 pieces each.
- **Crown shape.** At level 3, averaged over variants 0–3, the leaf-card box's width over its height is larger for Phượng and Đa than for Mai, Đào and Bằng lăng.
- **Raw bark.** The pastel test in `models.test.ts` skips broadleaf trees from level 2 entirely, including in the timer-tree variant. A new test checks that more than half of a broadleaf tree's white-uv (bark) colours are under 45% lightness and all have a brown hue (15°–45°).
- **Breeze.** `motion.test.ts` checks the periods (`2π / speed ≥ 5`, `2π / tremorSpeed ≥ 2.5`), and the peaks computed from the constants plus the largest `flutter` attribute found across the broadleaf models at levels 2–5.
- **Unchanged guards.** The footprint, upright, root-flare, leaves-on-twigs, flutter, crown-normal, round-bark and triangle-growth checks run as they do today.

## Risks / Trade-offs

- [Footprint: a crown tuned to look like jx3d's may poke outside its circle] → `spread` and `height` are the knobs, and the footprint test fails before anything ships.
- [Species may lose their character in one shared algorithm] → Per-species `start`, `rise`, `arch`, `spread` and `height`, the crown-shape test, and the mockup and approval gates.
- [Raw dark bark next to pastel Thông and Dừa trunks may look inconsistent] → The user scoped this to broadleaf trees. Raised at approval, and the other trees can follow in another change.
- [Slower, smaller wind may look frozen] → The constants can be tuned at approval within the spec's limits.
- [The timer tree at stage 2 is scaled to 0.5] → Accepted. It is a sapling.
- [Saved trees change shape] → Their seeds and variants are kept, so each still draws the same way every time. Only the look changes, which is the point of the change.

## Migration Plan

No data migration. Rollback means reverting the commits. Level 1 is untouched.

## Changes

- 2026-12-22 (implementation, §1–§2):
  - `firstBranch` uses `ceil`, not `floor`, so no branch leaves the trunk below `start` (and so below the spec's 30%).
  - The wobble can tilt the first trunk piece by up to about 30°, which would sink its bulged foot rim below the ground. `trunkSpine()` raises every point by `1.17·R·sin(tilt)` of the first piece.
  - The ±0.26 jitter on each of two neighbouring branches makes the smallest gap `2.4 − 0.52 = 1.88 rad` (108°), not 122°. That is still inside the spec's 90°.
  - The species values were retuned against the real leaf cards so that every variant fits its footprint and the crown-shape check holds. Phượng: height 3.5, spread 1.75, start 0.45–0.55, rise 0.1–0.25, a shallower umbrella. Bằng lăng: spread 0.85, rise 0.5–0.75, narrower and more upright. Đa: spread 1.9.
- 2026-12-22 (implementation, §3): the bark streaks draw from their own seeded stream, `mulberry32(3000 + variant·97 + detail)`, not from the tree's `rand`. That way adding them doesn't reshape the trees that were just tuned against their footprints.
