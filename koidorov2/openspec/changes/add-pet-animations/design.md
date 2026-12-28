# Design

## Context

- Pets are not rigs. Each pet brush is one `InstancedMesh`. `tick()` places every non-rig animal each frame from `wander(seed, t, reduced)` in `src/scene/motion.ts`, a continuous Lissajous loop that returns `{ dx, dz, heading }`.
- From Detail 2, once `loadPet` resolves, a pet's mesh uses the source geometry (about 20k vertices, normalised: nose at +x, feet at y = 0, centred on x/z, length `PET_LENGTH[id]`) and its own `MeshLambertMaterial({ map, side: DoubleSide })`. The draft uses the shared vertex-colour or leaf-atlas material. Avatars draw the same pet geometry with a separate `MeshLambertMaterial`.
- `motion.ts` already has `schedule(t, go, stop)`. The songbird uses it to stop and settle, with a moving clock that freezes while settled so the bird goes on from where it stopped. `withSway` in `scene.ts` shows the house pattern for shader motion. It patches `begin_vertex` in `onBeforeCompile`, keeps a TS twin (`sway`) built from the same constants, and `sway-shader.test.ts` checks that the GLSL carries those constants.
- A probe of the three slimmed GLBs (vertex positions, normalised, as fractions of length from the tail end) gives each body's layout:

  | Pet | Hind legs x | Front legs x | Leg top y | Tail | Head |
  |---|---|---|---|---|---|
  | corgi | 0.10–0.30 | 0.60–0.80 | 0.085 (short legs) | stub at the rear | x > 0.80, y up to 0.70 |
  | retriever | 0.15–0.30 | 0.60–0.75 | 0.21 | x < 0.12, y 0.46–0.67 | x > 0.75, y up to 0.83 |
  | shorthair | 0.25–0.40 | 0.65–0.80 | 0.17 | x < 0.22, y 0.28–0.37, held out level | x > 0.78, y up to 0.76 |

- The approved mockup (https://claude.ai/artifact/LbaZsJTepbiYkPxcZ9GDE4) runs this design on the real models. The leg tops above are the values it settled on, just under each belly. Its starting amplitudes are swing 0.4 rad, bob 2 %, dog wag 0.5 rad (the corgi at 0.35 of that), and look up to 35°.

## Goals / Non-Goals

**Goals:**
- A gait and idle motion for the three source models, made by bending the static mesh in the vertex shader.
- All motion values worked out on the CPU in one pure function of pet, seed and time, so they are unit-tested the way `behave` is. The shader only applies them.
- No new draw calls, assets or dependencies.

**Non-Goals:**
- Sitting, lying down, running or any pose that needs more than a small bend.
- Feet pinned to the ground (IK). Steps follow the distance walked, so feet barely slide, but they are not locked in place.
- Bending the drafts, the avatars or the ground shade.
- Relighting the bent parts. Normals are not rotated. The angles are small, and Lambert on a painted coat hides it.

## Decisions

### 1. One pure `petPose` drives position and gait
`motion.ts` replaces `wander` with:
```
petPose(id: PetId, seed, t, reduced): { dx, dz, heading, stride, walk, tail, head }
```
- **Schedule:** `schedule(t, go, stop)` with `go` 6 to 12 s and `stop` 3 to 6 s, both from the seed. The Lissajous loop runs on the moving `clock`, so position and heading freeze during a stop and carry on from there, as the songbird's do. `walk = 1 − rest` eases in and out over 0.6 s. The loop runs at `PACE = 2.5` times its current rate (a mean of about 0.3 m/s instead of 0.12 m/s), because at the current pace a gait without foot slip has to step about once every 3 s. The radius is unchanged.
- **stride** is the phase in 0..1: `(distance(clock) / reach) mod 1`. `reach = 4 × swing × legTop × L` is the ground one stride covers. `distance` is the arc length walked along the loop. The loop repeats after `20π / w` of clock, so its cumulative arc length is sampled once per seed (every 0.05 s of clock, memoised) and read by interpolation, plus whole loops times the loop's length. This keeps `petPose` a pure function of seed and time. Small pets get the most steps because their `reach` is shortest. The mod keeps the value small, so the shader never takes `sin` of a large float.
- **tail** is a yaw in radians: `walk × carry(stride) + rest × idle(t)`. For dogs, idle is a wag at about 3 Hz and ±0.5 rad, scaled by 0.35 for the corgi's stub. For the cat it is a flick at about 0.4 Hz and ±0.35 rad. The rate and phase come from the seed.
- **head** is a yaw: `rest × look(t)`, a sum of two slow sines clamped to ±35° (0.61 rad), so the pet looks around while stopped and faces ahead while walking.
- Under reduced motion it returns everything zero, with `heading` left to the caller's `i.turn` as today.

The per-pet table `GAIT` (idle kind, tail scale) and `BODY` (regions, from the probe table above) sit next to `PET_LENGTH` in `pets.ts`, since they describe the model.
*Alternatives:* A stride on the moving clock at a fixed cadence was simpler, but the feet slid wherever the loop sped up or slowed down. The user chose distance walked after seeing both in the mockup. Computing gait in the shader from a time uniform was rejected. It would duplicate the schedule in GLSL and leave pauses untestable. Keeping `wander` and adding a second function was also rejected: one function means the draft and the model cannot disagree on where a pet is.

### 2. Per-instance attribute `gait` (vec4: stride, walk, tail, head)
The scene builds each pet's mesh geometry as a new `BufferGeometry` that shares the loaded `position`, `normal`, `uv` and index by reference, and adds an `InstancedBufferAttribute` `gait` sized to the mesh capacity. The loaded geometry itself is never mutated, so avatars keep a plain mesh. `tick()` writes `gait` alongside each instance matrix and flags `needsUpdate`, which is one small upload per pet mesh per frame. Drafts get no attribute and no patch.
*Alternatives:* Uniform arrays indexed by `gl_InstanceID` would cap the pet count and need WebGL2 handling. One mesh per pet would undo instancing.

### 3. `withGait(material, body)` bends by region in `begin_vertex`
Like `withSway`, it patches the pet material in `onBeforeCompile`. Constants come from `BODY[id]` and are written into the GLSL as fractions of length, scaled by `PET_LENGTH`. In object space, before the instance matrix:
- **Legs** (`y < legTop`): front or hind by `x` against the midpoint between hips and shoulders, and side by the sign of `z`. Diagonal pairs share a phase: front-left with hind-right at 0, and front-right with hind-left at 0.5. Each leg is sheared fore and aft by `walk × swing × sin(2π(stride + phase)) × (legTop − y)`, blended out toward the body with `smoothstep`, so the foot moves most and the hip not at all.
- **Body bob:** `y += walk × 0.02·L × (1 − cos 4π·stride)/2 × smoothstep(0, legTop, y)`. Feet stay planted, and the bob stays under the spec's 3 %.
- **Head** (`x > headX`): a yaw by `head` about `(headX, ·, 0)`, plus a nod in pitch of `walk × 0.05 × sin 4π·stride`, with the weight ramping in over 0.08·L.
- **Tail** (`x < tailX`): a yaw by `tail` about `(tailX, ·, 0)`, weighted by `(tailX − x) / tailX`. The corgi's stub gets a small `tailX`, so its wag reads as a wiggle of the rump.

A TS twin `bend(p, gait, body, length)` in `pets.ts` applies the same maths to one point. Unit tests use it for the spec's foot, bob, head and tail scenarios, and a shader test checks that the GLSL carries the `BODY` constants, as `sway-shader.test.ts` does for the breeze.
*Alternatives:* Skinning the mesh with a generated skeleton (auto-weights by region) would give real rotations and normals. But it costs a `SkinnedMesh` per pet, breaks instancing, and the region weights would be the same guesswork.

### 4. Scene wiring
- `askForPet` resolves to `{ geometry, material }`, and the material is `withGait(new MeshLambertMaterial(...), BODY[id])` with a shared time-free patch, since all motion arrives through `gait`.
- In `setItems`, a pet mesh is built from a gait-carrying geometry made for its capacity. When the mesh is rebuilt (capacity grows, level changes), that geometry wrapper is disposed. The shared attributes are not, because the loaded model still owns them.
- `tick()` calls `petPose` for every non-rig animal, draft or model, so they share position and pauses. It writes `gait` only when the mesh has the attribute.
- Under reduced motion `time` is frozen and `petPose` returns zeros, so `gait` is all zero and the mesh is drawn exactly as loaded.

## Risks / Trade-offs

- [Region guesses cut through the wrong part, e.g. a leg shear catches the belly] → `legTop` sits below the belly line from the probe, and the blend fades to zero at `legTop`. Constants are checked visually on the M4 in a task, with close-ups at the three pets' sizes.
- [Tail yaw stretches the rump instead of turning the tail] → The weight is zero at `tailX` and grows toward the tip, so the join bends rather than tears. For the corgi's stub, a small amplitude reads as a wiggle.
- [The arc-length table costs memory and start-up time] → About 6k to 10k floats per placed seed, built once on first use. If a garden ever holds hundreds of pets, sample more coarsely.
- [Existing e2e "show and move" relies on movement within one second] → Every schedule starts with a walk of at least 6 s, so pets are walking when the test looks. A paused model still wags, and the draft-fallback test also falls in the first walk.
- [Normals not rotated] → Bends are at most about 0.5 rad on thin parts (tail, lower legs), so the shading error is small. To fix it, rotate `objectNormal` in `beginnormal_vertex` with the same weights.

## Migration Plan

Additive and visual only. Saved gardens, brushes and assets are unchanged. To roll back, revert the commit.

## Changes (2026-12-28, during implementation)

- **Step order:** with steps tied to distance walked, step rate follows leg length, so the cat (short legs) steps more often than the retriever at the same pace. The user chose that order over giving the cat a slower pace: corgi, then cat, then retriever. The spec's "Pace follows size" and the gait requirement are updated to match.
- **Pace:** each seed's loop rate is set from its radius, `w = v / (0.823 · r)`, with `v` = 0.25 to 0.35 m/s from the seed (`PACE` = 0.3 ± 0.05). Multiplying the old `w` by 2.5 would have let small, slow loops fall under the spec's 0.2 m/s floor. 0.823 is a loop's mean speed over `r·w`.
- **Foot lift:** as in the mockup, a foot lifts by up to 3.5 % of the length while it swings forward and stays at y = 0 while it pushes back. The task's "a foot point stays at y = 0" became "on the ground as it pushes back".
- **Tests of standing:** a pet's body freezes for its whole stop, but `walk` only reaches 0 in the stop's middle (the eases take 0.6 s at each end). The idle tests sample windows where `walk < 0.5`.
- **Keep out of water (added at the user's request):** `roomToRoam(ground, x, z, id, seed)` in `motion.ts` returns how much of its loop a pet may walk, from 0 to 1. It samples 360 points of the loop and walks a ray from home out to each point, stopping at the first spot within the pet's clearance (half its length plus 0.1 m) of a water cell. The smallest fraction wins, and a home that is already in clearance of water gives 0. `petPose` takes it as an optional fifth argument `room` and scales the loop and the stride by it, so steps still match the ground covered and the pet walks more slowly round a smaller loop. The scene works out `room` per pet whenever the ground or the items change, so painting water in a pet's way moves it onto its smaller loop at once. *Alternatives:* easing `room` over a second would hide that jump, but the stride is the distance walked times `room`, so the legs would race while it eased. Steering round the water would make the path depend on history, not just seed and time.
- **Leave the water (added at the user's request):** a pet's home is now `dryHome(ground, x, z, id)`: its placed spot if that is dry, or else the nearest point within 8 m, searched in rings 0.25 m apart, that is clear of water and inside the garden. With no such point it stays put. Since the home comes from the ground alone, a reload starts the pet on dry ground. While a visit goes on, a small per-pet state in `motion.ts` (`Roam`, stepped by `follow`) carries the pet from where it is to where it should be. Its home slides toward `dryHome` at 0.6 m/s, and the loop scale eases toward 0 while the home moves and toward `room` once it arrives, at 0.5 a second. So the pet never jumps: not when water is painted under it, not when it is placed in water, and not when water is painted in its way. During that, the gait is worked out from the distance actually moved: walking, facing its way, with the stride counted from that distance. Once the move is over, `petPose` takes over again, with a stride offset that keeps the legs in phase. The jump noted above for painting water in a pet's way is gone. Pets seen when the garden first loads start settled. Pets placed later start at their placed spot with no loop and ease out into it.
- **Room enough to walk (2026-12-28, bug fix):** `dryHome` first picked the nearest point that was merely dry. For a pet placed at the bank, that point sits right on it, so `roomToRoam` there is close to 0. The user's corgi, 0.3 m from water, "walked" in place and seemed only to stop and idle. `dryHome(ground, x, z, id, seed)` now keeps the placed spot only if at least `ENOUGH = 0.75` of the loop fits there. Otherwise it takes the nearest point, in rings 0.25 m apart out to 8 m inside the garden, with no water within `ENOUGH · r·√2 + clearance`. That bounding circle guarantees the room. If there is no such point it falls back to the nearest merely dry point, and then to the spot itself. A pet near water may now roam up to about 2 m from where it was placed, while its ground shade stays at the placed spot.

