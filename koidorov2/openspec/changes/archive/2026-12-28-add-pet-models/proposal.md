# Proposal

## Why

The garden has one pet, a corgi built from a few soft boxes. It reads as a placeholder next to the detailed trees, pond and wildlife. Mint.gg offers three free CC0 models: a corgi, a golden retriever and a British shorthair cat. Each is about 20k triangles and has a painted coat. With them the garden's pets match the rest of the garden, and the user gets two more pets to unlock.

## What Changes

- From Detail 2, the Corgi is drawn from Mint.gg's corgi model (orange-and-white coat) in place of the soft-box corgi. The level-1 draft stays exactly as it is.
- New animal brush **Golden retriever**, drawn from Mint.gg's golden retriever model from Detail 2, with a box-built level-1 draft.
- New animal brush **British shorthair**, drawn from Mint.gg's British shorthair model **recoloured to black fur** (the model ships blue-grey). The copper eyes are kept. Like every colour in the garden, the black sits at the palette's lightness floor (HSL L 0.2), so it is a soft black, not pure black.
- All three pets wander around their spot like the corgi does today: the same sliding Lissajous walk facing the way they move, standing still under reduced motion. There are no leg animations, because the free downloads are unrigged.
- The pets are scaled to real sizes: corgi about 0.75 m long, retriever about 1.1 m, cat about 0.55 m including its tail.
- The models load only when a pet is needed: one is in the garden at Detail 2 or above, or its avatar is drawn. Until a model arrives, or if it fails to load, the pet shows its level-1 draft.
- Unlocks: the two new pets come after Butterfly, one every two sessions: **120 Golden retriever, 122 British shorthair**. (This is an assumption that follows the wildlife pattern. Change it at review if you want them earlier.)
- The three GLB files are committed under `koidorov2/src/models/pets/` with a note of their source and CC0 dedication. Each is slimmed once at download: base-colour texture only, at most 1024 px.

## Capabilities

### New Capabilities

None. The pet models belong with the other models in `garden-detail`, their movement in `garden-view` and their unlocks in `brush-unlocks`.

### Modified Capabilities

- `garden-detail`: adds the pet-model requirements (source models from Detail 2, real sizes, the black cat recolour, fallback to the draft while loading) and extends the ground-shade rule to the retriever and cat.
- `garden-view`: Breeze and wandering names the golden retriever and the British shorthair as wanderers alongside the corgi.
- `brush-unlocks`: adds the pet milestones at 120 and 122.

## Impact

- Code: `src/brushes.ts` (two brushes), `src/models/models.ts` (drafts, footprints), a new `src/models/pets.ts` (load, normalise, recolour), `src/scene/scene.ts` (pet material and the swap from draft to model), `src/avatars.ts` (wait for a pet's model before drawing it).
- Assets: about 3 to 5 MB of GLB once slimmed. Vite emits them as hashed assets, and they are fetched only when needed, never in the main bundle.
- Dependencies: no new runtime or dev dependency. `GLTFLoader` ships with `three`. The one-off texture slimming runs through `bunx @gltf-transform/cli` and is not added to `package.json`.
- Saved gardens: unchanged. The `corgi` id stays the same, and the new ids are additions.
- Licence: CC0 1.0, so no attribution is required. The source note is kept so the provenance is known.
