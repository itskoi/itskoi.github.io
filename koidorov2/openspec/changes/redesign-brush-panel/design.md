# Design

## Context

- `src/BrushBar.tsx` renders all seven groups at once, each brush a 68 px button with a 24 px colour dot (`swatch()`, a conic gradient for mixes). App mounts it only in Edit, so it mounts fresh each time Edit starts.
- `src/GrowingTree.tsx` already draws one model on its own WebGL canvas. It uses the garden's lights (`SKY_LIGHT`, `GROUND_LIGHT`, `SUN_LIGHT` and their intensities), a `MeshLambertMaterial` with vertex colours plus `leafTexture()` above level 1, and `NeutralToneMapping` above level 1. Avatars need exactly this setup.
- `model(id, detail)` in `src/models/models.ts` builds any model's geometry, baked shade included. Mix brushes name plant ids in `low`, `mid` and `tall`.
- Only the gallery uses `GardenView`'s `labels` prop, `spreadLabels()` and `scene.toScreen()`. Two e2e tests (the light grid and the dark grid on the paper) use the gallery page only to get paper in view.
- jsdom has no WebGL, so unit tests cannot draw real avatars.

## Goals / Non-Goals

**Goals:**
- Avatars come from the same models and lights as the garden, so they can never drift from it.
- At most one WebGL context for all avatars, and no long freeze when a tab with 19 trees opens.

**Non-Goals:**
- Avatars do not follow the Detail or Light sliders, and do not sway or spin. They are drawn once per visit at the default level (3) and Light 100%.
- No search, favourites or recently-used row in the panel.
- No redirect from `/koidorov2/gallery/`.
- The past approval requirements that mention the gallery (in `garden-look`, `garden-detail` and `page-look`) stay as written. They record approvals already given.

## Decisions

### One shared offscreen renderer, cached data URLs
`src/avatars.ts` creates a single `WebGLRenderer` the first time it is needed, with `alpha: true` and a 128×128 canvas (2× for a 56 px avatar). For each id it builds the model, frames it, renders once, saves `canvas.toDataURL()` in a `Map<string, string>`, and frees the geometry. The button shows `<img alt="" src=…>`.
- *Alternative: a canvas per button.* Rejected: browsers allow about 16 WebGL contexts, and the Plants tab alone has 30 brushes.
- *Alternative: PNGs baked at build time.* Rejected: it needs headless GL in the build, the PNGs go stale whenever a model changes, and it breaks the "new brush gets an avatar for free" rule.

### Share GrowingTree's lights and material
The light rig and material setup move out of `GrowingTree.tsx` into one exported helper (for example `studio(scene, detail, light)` that returns the material), and both callers use it. Then a change to the garden's look reaches the growing tree and the avatars together. That is a small refactor, not a copy.

### Framing
From the geometry's bounding box, the camera looks from the garden camera's direction (normalised `(20, 18, 20)`) at the box centre. Its distance is set so the box's bounding sphere fills about 85% of the frame. Every model, from a 0.3 m fescue to a 12 m Đa, fills its avatar the same way. Avatar size does not show real height, and that is deliberate: the name and the garden show scale.

### Mix avatars
A mix adds three meshes to the avatar scene: `low[0]` in front, `mid[0]` in the middle and `tall[0]` at the back, spaced by their `FOOTPRINT` radii. They are framed together. The cache keys on the mix id.

### Drawing one avatar per frame
`requestAvatar(id): Promise<string | null>` puts the id on a queue. The queue draws one model per `requestAnimationFrame`, so the browser paints and handles input between models. The hook `useAvatar(id)` returns the cached URL, or null until it is ready. On unmount (a tab switch) it takes an undrawn id off the queue, so a closed tab's avatars are never drawn. If the renderer fails to start (no WebGL), every request resolves to `null` and stays that way. The button then shows its old colour dot. For tests, the queue logic takes the draw function as a parameter (`avatarQueue(draw)`), and the module exports one instance wired to the real WebGL draw.
- *Alternative: draw a whole tab in one go when it opens.* Rejected: the Trees tab is 19 detailed trees, which could stall the timer display for a noticeable moment.

### Tabs
The tabs are hand-built to the WAI-ARIA tabs pattern: `role="tablist"`, a `role="tab"` button per kind with `aria-selected` and `aria-controls`, and one `role="tabpanel"`. Left and Right move between tabs and Home and End jump to the ends, with roving `tabIndex`. The open tab is local state, set to `brush(picked).kind` when the panel mounts. Because App mounts the panel only in Edit, that covers "opens on the picked brush" with no effect. `GROUPS` keeps its kinds and names, so the tab order equals today's group order. A tab shows a small New dot when any of its brushes is in `fresh`.
- *Alternative: a tabs library.* Rejected: about 30 lines do the job, and the project adds no dependency for a few lines.

### Tool icons and the picked mark
Eraser, Select and Move get three inline 24 px SVGs with `stroke="currentColor"`. The picked brush gets `outline: 2px solid var(--fg)` and keeps the panel background, replacing the dark pill so the avatar shows. The open tab takes the dark pill style.

### Gallery removal
Delete `gallery/index.html`, `src/gallery/`, the `.gallery*` and `.garden-labels` CSS, the `koidorov2/gallery` entry in `../vite.config.ts`, the gallery link in App, the `labels` prop, `spreadLabels`, and `scene.toScreen`. The two paper-grid e2e tests move to the garden page. A new garden is bare, so after zooming out with the wheel the paper and its grid show around the rim.

## Risks / Trade-offs

- [Some models take tens of milliseconds to build at level 3] → Drawing one per frame keeps each pause short. Task 3.4 measures the Trees tab on the M4. If any single model blocks for more than 100 ms, draw that kind at level 2 instead. Measured 2026-12-27 on the M4 (Chromium, three runs, `?unlock=all`): all 19 tree avatars show 381 to 388 ms after the Trees tab opens, and no task runs longer than 50 ms, so every level stays at 3.
- [`toDataURL` can return a blank image if the drawing buffer was cleared] → Read it straight after `render()` in the same task, and check in e2e that an avatar has non-transparent pixels.
- [A thin plant may read poorly at 56 px] → Framing fills the frame. The mockup step lets the user reject the look before any code is written.
- [Old links to `/koidorov2/gallery/` now show not-found] → Accepted: the gallery was a dev and review page, not a user feature.
- [The e2e tests that click brushes by name break once brushes hide behind tabs] → Add one `pickBrush(page, tab, name)` helper and send every such click through it.

## Migration Plan

Static site, one deploy. To roll back, revert the commits. No saved data changes, so a rollback leaves gardens and unlocks intact.

## Changes

- 2026-12-27: The "Shorter panel" limit went from 320 px to 460 px. 320 px was a guess written before the mockup. The approved mockup has the Plants tab in three rows of 30 plants, with Size, Spacing, Undo and Redo wrapping under the tabs. Built that way, it measures 444 px at 1280×800.
- 2026-12-27: Avatars are framed by a sample of each model's vertices, not its bounding sphere or box corners. With either of those, round crowns filled only about half the frame. The camera centres on the vertices' projected extent and backs off until they span 92% of the frame.
- 2026-12-27: The shared studio helper uses the garden's cut-out leaf material and sun position, so the growing tree now lights its crown as the garden does (garden-look: Growing tree matches).
