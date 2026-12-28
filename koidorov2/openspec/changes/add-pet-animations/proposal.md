# Proposal

## Why

The corgi, golden retriever and black British shorthair now have detailed models, but they glide around their loop like statues on a track: no legs move, no tail moves, and they never stop. Next to the songbird, which hops, pecks and flies, the pets read as props. The models are unrigged, so they need motion that works without a skeleton.

## What Changes

- From Detail 2, each pet **walks with a gait**: its legs swing in a walk (diagonal pairs, like a trot), its body bobs a little with each step, its head nods and its tail sways. The mesh is bent in the vertex shader by body region (legs, tail, head). There is no rig and no new asset.
- Pets now **walk and pause**. Each walks for a while, stops for a few seconds, then carries on from where it stopped. While stopped it keeps its heading, its legs are still, and it idles: the dogs wag their tails and look around, and the cat flicks its tail slowly and turns its head now and then.
- Pace follows size: the corgi takes quick short steps, the retriever slower long ones, and the cat moves slowly and smoothly.
- The Detail 1 drafts are not bent. They follow the same walk-and-pause schedule, so a pet goes where it would go at every level.
- Under reduced motion nothing changes from today: each pet stands still at its placed spot, legs straight, tail and head at rest.
- Avatars stay in the resting pose.

## Capabilities

### New Capabilities

None. Pet movement belongs with the other animal movement in `garden-view`.

### Modified Capabilities

- `garden-view`: *Breeze and wandering* says pets walk and pause rather than wander continuously, and *Animals stay near their spot* says a pet faces the way it last moved while paused. A new requirement, *Pets walk, pause and idle*, sets out the gait, the pauses and the idle motion, in the same way the songbird and butterfly have their own requirements.

## Impact

- Code: `src/scene/motion.ts` (`wander` gains the pause schedule and returns the gait and idle values), `src/scene/scene.ts` (a per-instance gait attribute on pet meshes, written each frame, and an `onBeforeCompile` bend on the pet material), and a small per-pet table of body regions next to `PET_LENGTH` in `src/models/pets.ts`.
- Tests: `src/scene/motion.test.ts` (pauses, gait phase, idle, reduced motion), a pure test for the region bend, and the e2e `pets` block in `../tests/e2e/koidorov2.spec.ts`.
- Performance: the bend is a few lines of vertex shader on about 20k vertices per pet, and one small attribute upload per pet mesh per frame. No new draw calls.
- Dependencies, assets and saved gardens: unchanged.
