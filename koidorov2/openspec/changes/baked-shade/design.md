# Design

## Context

Trees and plants from level 2 are built once per id, variant and level (`model()` in `src/models/models.ts`; the scene caches the geometries in `scene.ts`). They are drawn with MeshLambert using vertex colours. `tree()` already darkens cards toward the crown's centre (`depthShade`) and by height (`sun`), but every clump is lit about the same, and nothing darkens at the ground. Colours held to the botanical band go through `deepen()` (`src/palette.ts`), which moves lightness toward the 20% floor. Exempt parts (`raw` in `Sink`) are multiplied instead. A throwaway spike, saved as a patch outside the repo, proved the look; the mockup's strong setting was picked.

## Goals / Non-Goals

**Goals:**
- Build the spike's four shade terms properly, at the strong values, with each spec scenario tested.
- Keep the band floor without special cases, by reusing the existing `deepen` versus multiply split.

**Non-Goals:**
- A screen-space AO pass, or shade cast between separate items. Ground shade under items already exists from level 3.
- Shading rocks, features, water or grounds.
- Any change to level 1, to card counts or to the scene.

## Decisions

- **Bake into vertex colours at build time, not a render pass.** The colours are built once per level, so there is no per-frame cost. It works the same in swiftshader and on phones. An SSAO or GTAO pass was rejected: it costs every frame, and it sees only the depth buffer of cut-out cards, so it would speckle.
- **The clump term lives in `tree()`; everything else is one `bake()` step after the build.** Only `tree()` knows each card's clump (centre, radius, squash), so the underside, crease and cover terms stay there, as in the spike. The ground, depth and bark terms need only the finished geometry: positions, colours, and bark found by the atlas `white` uv, which bark and solids already use. One step can therefore serve every tree and plant builder, without touching each one.
- **Darkening method by model kind.** Ids whose colours are exempt from the band (`TREE_STYLES` broadleaf, Thông, Scots pine) are multiplied. Every other tree and every plant goes through `deepen`. This matches the band test's own exempt list, so "Floor kept" holds by construction. Per-vertex `deepen` was chosen over clamping after a multiply: clamping would flatten every dark part onto the floor.
- **A `shade` flag, default on**, on `model()` and `tree()`. With it off, both build exactly what they build today. Tests use it to build "without shade" for the ratio scenarios, the shape-unchanged check and the birch bark rule. A URL or global switch, as in the spike, was rejected: the strengths become constants.
- **Strong strengths as constants:** clump 0.15, ground 0.35, depth 0.4, under-crown 0.45. The ground band is the lowest `min(0.5 m, 0.6 × height)`, eased with smoothstep. The bark term applies above the lowest leaf, easing out from 30% to 90% of the crown's reach.
- **The depth term applies to every crown except the broadleaf `TREE_STYLES`.** Those get the clump term instead, and stacking both made them muddy in the spike.
- **Fingerprints:** the timer-broadleaf and Dừa snapshots build with `shade` off and stay as recorded. They guard the unshaded build; the shade tests guard the shade. Re-recording them would have hidden any drift in shape behind the colour change.

## Risks / Trade-offs

- [The strong shade is still modest next to the sun and cast shadows] → The user saw this in the mockup and picked strong. Darker leaf colours belong to `veined-leaves-and-paper-ui`.
- [Per-vertex `deepen` (an HSL round trip) on models of about 30k vertices] → It runs once per level change, not per frame. If the slider stutters, the e2e level-change test will show it.
- [Birch bark greys under its crown] → The spec now checks bark colour without shade. The mockup showed the grey trunk, and the user accepted it with strong.
- [Shade thresholds sit near what strong gives: about 0.06 against the required 0.05 for Katsura's underside gap] → The thresholds were measured from the spike at strong. If a term is retuned, the test shows it before the look drifts.

## Migration Plan

None. Geometry is built at runtime, and no saved state changes. To roll back, revert the commits.
