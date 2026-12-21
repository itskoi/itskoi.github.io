# Proposal

## Why

The garden is a little too bright, and with so much ambient light the tree trunks and branches read as flat, single-colour tubes rather than round wood. The collection is also thin once a user passes 30 sessions: four trees, five plants, one kind of rock and one path, with nothing left to earn.

## What Changes

- **Softer default light and a Light slider.** The default light is turned down a little, with less ambient light relative to the sun so forms show their shape. A Light slider (50–150%) sits next to the Detail slider in the garden and the gallery, is saved on the device like Detail, and also lights the growing tree beside the timer. Changing it never touches the saved garden or undo.
- **Round, shaded bark (levels 2–5).** Trunks and branches get smooth shading around their girth, darken toward the base and the underside of each limb, and from level 3 show bark grooves, so they read as 3D wood. Level 1 stays the low-poly draft.
- **Four new trees**, all tree kinds the v1 timer already knows, so they can be picked and grown in a Work session too: Thông (pine), Bằng lăng (purple blossom), Dừa (coconut palm), Đa (banyan with hanging roots).
- **Three new plants:** Fern, Lavender, Hydrangea.
- **Two new rock decorations:** Boulder and Cairn (stacked stones).
- **Two new grounds:** Gravel (a speckled grey path) and Stepping stones (flat 3D stones set into the ground, from level 2).
- **Unlocks continue after 30**, one new brush every 2 sessions, from Gravel at 32 to Đa at 52.
- **Dev-only unlock-all:** on the dev server, opening the page with `?unlock=all` unlocks every brush for that visit without saving a higher count.
- **Gallery shows every new brush**, and its rows wrap so the longer tree row still fits inside the gallery's ground.

## Capabilities

### New Capabilities

None. Every change belongs to an existing capability.

### Modified Capabilities

- `garden-look`: Soft light gets a lower default and an adjustable, remembered Light slider; the growing tree follows it; bark is shaded as round wood.
- `garden-detail`: Trees requirement adds the new species' looks and the bark shading; new grounds' behaviour per level (stepping stones grow 3D stones from level 2; gravel is speckled at smooth levels).
- `garden-painting`: Ground brushes gain Gravel and Stepping stones.
- `brush-unlocks`: Milestone table extends past 30; dev-only unlock-all.
- `model-gallery`: Gallery page names this change's brushes and shows 3D stepping stones; Gallery offers the Light slider; grouped layout wraps a row that would not fit.

## Impact

- `src/palette.ts` (light constants), `src/scene/scene.ts` (light level, stepping-stone field), `src/GrowingTree.tsx`, `src/App.tsx`, `src/gallery/Gallery.tsx`, new `src/light.ts` + `src/LightSlider.tsx` (mirroring `detail.ts` / `DetailSlider.tsx`).
- `src/models/detailed.ts` (bark shading in `limb`, new tree styles and builders, new plants, rocks), `src/models/models.ts` (level-1 builders, `FOOTPRINT`, `variants`).
- `src/brushes.ts` (new brushes and grounds), `src/scene/ground.ts` (two more ground colours, gravel speckle), new stepping-stone layout beside `src/scene/grass-field.ts`.
- `src/unlocks.ts` / `src/App.tsx` (dev unlock-all), `src/gallery/layout.ts` (row wrapping).
- Saved gardens stay valid: new grounds take the next ground indices (4, 5), so old saves decode unchanged. The new `koidorov2.light` key is a viewing preference only.
- `/pomo/` is untouched: the new trees use species v1 already defines.
- E2E in `../tests/e2e/koidorov2.spec.ts`: the soft-shadow check must still pass at the new default light.
