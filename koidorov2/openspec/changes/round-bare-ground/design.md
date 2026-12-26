# Design

## Context

The garden is a `GRID`×`GRID` (64×64) array of 0.5 m cells spanning `-HALF..HALF` (16 m) on x and z (`src/garden.ts`). Each cell holds an index into `GROUNDS` (`soil, grass, path, water, gravel, stones`); a new garden is all grass and the eraser writes grass. The scene draws one `PlaneGeometry` square with a `DataTexture` built by `groundPixels` (`src/scene/ground.ts`: 1 px a cell below Detail 3, 8 px a cell with blended curved borders from 3), a soil-tan `BoxGeometry` slab under it (`SLAB`), and a 240 m `GridHelper` (2 m lines) on the paper 0.22 m below, recoloured by `backdrop()` on theme change. Saves store the ground as base64 bytes and `decodeGround` rejects any code `>= GROUNDS.length`. The gallery builds its own `Garden` with a soil floor and items placed by `galleryLayout`, whose rows reach 19.4 m from the centre.

## Goals / Non-Goals

**Goals:**
- Keep the 64×64 grid, the cell size and the save format, so the change stays in the shape code, the ground texture and a load-time trim.
- Make bare a ground code like any other, so painting, undo, saving and the smooth-border blend handle it without special paths.

**Non-Goals:**
- Shadows or shade drawn on bare cells (see Decisions).
- Changing the garden's size, cell count or the paper grid outside the circle.
- A circular brush bar cursor or any UI change.

## Decisions

**1. Bare is a seventh ground code, appended to `GROUNDS`.** `GROUNDS` becomes `[..., 'stones', 'bare']`, so bare is code 6 and codes 0–5 keep their meaning in every existing save; `decodeGround`'s `c < GROUNDS.length` check accepts it with no edit. No brush uses `'bare'`; `blankGarden()` fills with it and the eraser writes it. *Alternative:* a sentinel like 255 outside `GROUNDS`. Rejected: `groundPixels` indexes colour tables and a weights array by code, and `decodeGround` would need a special case.

**2. One shared circle test in `garden.ts`.** `inside(p)` becomes `Math.hypot(p.x, p.z) < HALF`; `setCells` skips cells whose centre fails it; `move` clamps the point onto a circle of radius `HALF - 0.01` instead of the square. The scene's pointer hit test and camera-target clamp use the same radius check (export a small `inGarden(x, z)` and reuse it there). *Alternative:* a cell mask array. Rejected: the circle is fixed, so a distance test is one line and needs no storage.

**3. Old saves trimmed in `parseGarden`.** After decoding, set every cell whose centre is outside the circle to bare and filter out items whose `(x, z)` is outside. This runs on every load, is idempotent, and leaves `serialize` and `v: 1` alone. *Alternative:* a `v: 2` migration. Rejected: nothing else in the format changes.

**4. Round ground plane, bare pixels see-through.** `PlaneGeometry(2·HALF, 2·HALF)` becomes `CircleGeometry(HALF, 128)`; its UVs map the disc onto the same square texture, so `groundPixels` keeps its layout. Bare gets a colour entry in each table (unused) and its pixels are written with alpha 0; the material gets `alphaTest: 0.5`, so bare pixels are discarded and the grid under them shows. At Detail 3+ bare joins the existing weighted blend, so the edge of painted ground against bare is curved like any border; alpha follows the winning ground, so the curve is a crisp cut-out edge. The `cellColours` path (Detail 1–2) writes alpha 0 for bare cells and keeps square steps. Grass blades and stepping stones already only grow on their own codes, so bare needs nothing there.

**5. Garden grid as one `LineSegments`, under the ground plane.** Built once from the cell borders: for each line `x = -HALF + k·CELL` (k = 1…GRID−1), a segment from `z = -√(HALF²−x²)` to `+√(HALF²−x²)`, the same for z, plus the rim as a 128-segment loop. It sits at `y = -0.01`, so painted ground (at y = 0, opaque where painted) hides it and bare cells (discarded pixels) show it. Its `LineBasicMaterial` colour is set in `showBackdrop()` from `backdrop(dark).grid[0]` alongside the paper grid, so theme changes recolour it. *Alternative:* draw the lines into the ground texture. Rejected: the Detail 1–2 texture is 1 px a cell and cannot hold a line.

**6. Slab removed.** Delete the `BoxGeometry` mesh, `SLAB` and `scene/slab.test.ts`. The paper grid stays at its height.

**7. No shade or shadows on bare cells.** Shade lives in the ground texture and shadows land on the ground mesh; discarded bare pixels receive neither. Accepted so a new garden reads as plain grid paper. *Alternative:* a `ShadowMaterial` disc just under the ground to catch shadows on bare cells. Deferred: not asked for, and easy to add later without touching the specs' other requirements.

**8. Gallery: ground patches on the floor, big trees on the paper.** The gallery keeps its row layout and soil floor, which the round plane now clips. After centring, the whole layout moves back just far enough that every 2 m ground patch (with room for snapping to cells) lies whole inside the circle; the biggest trees at the back then stand on the paper beyond the rim. *Alternatives:* fitting rows to the circle's chord (tried: the 48 footprints do not fit in a 16 m circle even with no gap), a square floor for the gallery only, or shrinking gallery models. The user chose the spill (2026-12-26).

## Risks / Trade-offs

- [The gallery's models do not fit inside a 16 m circle at any gap] → Resolved by Decision 8: trees at the back stand on the paper; the layout test keeps every ground patch whole on the floor and no row wider than the garden.
- [Trees on bare cells have no shadow from Detail 4 and can look like they float] → Accepted per Decision 7; the `ShadowMaterial` disc is the ready follow-up if the look is rejected at review.
- [`alphaTest` with linear filtering and mipmaps can fray the cut-out edge at a distance] → The 8 px/cell texture already blends borders over a narrow band; check the edge at Detail 3 and 5 in the e2e screenshot step, and raise the threshold if it frays.
- [Users who open an existing square garden lose the corners] → Chosen by the user; only cells and items outside a 16 m radius go, the middle of every garden is untouched.
- [E2E tests assume a fresh garden is all grass (`AQEB` base64) and heavy at first load] → Update the fixture to the bare code; a bare first load also makes those tests faster (no grass blades).

## Migration Plan

Ships with the next deploy. Load-time trimming is the only data change; saves written afterwards are already trimmed. Rollback: revert the commit; trimmed saves still load in the old code (code 6 would fail `decodeGround` there, so a rollback must keep the `'bare'` entry, or accept that bare saves read as unreadable and are backed up as the existing corrupt-save path does).

## Changes (2026-12-26, after implementation)

- The 0.5 m cell grid inside the circle is removed at the user's request: over the paper's own grid it read as a double grid. Bare cells now show the paper and its grid, and the garden draws only its rim. "Bare cells show the garden grid" became "Bare cells show the paper".
