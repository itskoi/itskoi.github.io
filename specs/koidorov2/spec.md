# Spec: Koidoro v2 — paint your own 3D garden

> A new Koidoro at `/koidorov2/` where completed Work sessions unlock brushes, and you paint a 3D garden with them. Design: `docs/superpowers/specs/2026-12-21-koidorov2-design.md`. Mockup: https://claude.ai/artifact/6DWuM6GpboNu3Mi7oeoyWi

## User stories

- As a **Koidoro user**, I want **to design my garden myself with brushes** so that it's something I make, not only watch.
- As a **Koidoro user**, I want **completed sessions to unlock new brushes** so that focusing gives me more to design with.
- As a **Koidoro user**, I want **3D plants I can turn and zoom around** so that the garden feels like a place.

## Acceptance criteria

### Page and timer

- [ ] `/koidorov2/` shows the Koidoro v2 timer and garden; `/koidorov2` redirects to it. `/pomo/` is unchanged — `tests/e2e/koidorov2.spec.ts`, `tests/e2e/pomo.spec.ts`.
- [ ] The timer works as in v1 (kinds, start, abandon, finish, alerts, settings, to-dos), sharing v1's saved state — `src/koidorov2/App.test.tsx`, `src/pomo/App.test.tsx` (still green after the timer moves into a hook).
- [ ] Before Work, only unlocked trees can be picked. During Work, the picked tree grows beside the timer through four stages. Nothing is planted when the session ends — `src/koidorov2/App.test.tsx`.

### Count and unlocks

- [ ] The session count is the number of fully grown trees in the saved state — `src/koidorov2/unlocks.test.ts`.
- [ ] The starter milestones are: 0 Soil, Grass, Feather grass, Phượng, Eraser, Select · 1 Path · 2 Allium · 3 Mai · 5 Rocks · 7 Corgi · 9 Water · 12 Blue fescue · 15 Đào · 18 Lantern · 21 Coneflower · 25 Bench · 27 Fountain grass · 30 Tre — `src/koidorov2/unlocks.test.ts`.
- [ ] Unlocks never re-lock: the highest count seen is saved with the garden and used when the live count is lower — `src/koidorov2/unlocks.test.ts`, `src/koidorov2/garden-store.test.ts`.
- [ ] The sidebar shows the count and how many sessions until the next unlock — `src/koidorov2/App.test.tsx`.
- [ ] A session that crosses a milestone opens a dialog naming what unlocked, with "Start break" and "Paint with it" (which switches to Edit with that brush picked). The new brush is marked New until first used — `src/koidorov2/App.test.tsx`.

### Garden and brushes

- [ ] The garden starts as bare soil — `src/koidorov2/garden.test.ts`.
- [ ] An Edit / View button switches modes; the page opens in View. In View the brush bar is hidden and dragging only moves the camera — `src/koidorov2/App.test.tsx`, `tests/e2e/koidorov2.spec.ts`.
- [ ] The brush bar groups Ground, Plants, Trees, Decorations, Animals, Tools. Locked brushes are disabled and say the count that unlocks them — `src/koidorov2/BrushBar.test.tsx`.
- [ ] Ground brushes set every cell the stroke covers; the eraser returns cells to soil and removes items under the stroke — `src/koidorov2/garden.test.ts`.
- [ ] Plant brushes scatter a drift along the stroke, varied in size, angle and tint, by density — `src/koidorov2/garden.test.ts`.
- [ ] Tree and decoration brushes place one item on a click and a spaced row on a drag, never closer than the spacing — `src/koidorov2/garden.test.ts`.
- [ ] Animal brushes place one animal per click — `src/koidorov2/garden.test.ts`.
- [ ] Size and spacing apply to every brush — `src/koidorov2/garden.test.ts`.
- [ ] Undo and redo work per stroke — `src/koidorov2/history.test.ts`, `src/koidorov2/App.test.tsx`.
- [ ] Select picks one tree, decoration or animal to move, turn or delete — `src/koidorov2/garden.test.ts`, `tests/e2e/koidorov2.spec.ts`.
- [ ] The garden is saved on the device under `koidorov2.garden`. An unreadable save is backed up and never overwritten silently, as in v1 — `src/koidorov2/garden-store.test.ts`.
- [ ] The garden holds at most a fixed number of items; a stroke past the cap paints what fits and says the garden is full — `src/koidorov2/garden.test.ts`.

### 3D

- [ ] Every starter brush has a 3D model built in code that fits its footprint, and seeded variation makes no two plants in a drift identical — `src/koidorov2/models/models.test.ts`.
- [ ] The garden renders in WebGL; you can orbit, tilt and zoom (right-drag / wheel; two fingers on touch). A drag in Edit paints and is saved — `tests/e2e/koidorov2.spec.ts`.
- [ ] Plants sway in a breeze and animals wander near where they were placed. Reduced motion stops both — `src/koidorov2/scene/motion.test.ts`.

## Out of scope

- Seasons, sun path, care calendars, photoreal rendering.
- Trees and decorations beyond the starter set (later rounds).
- Migrating the v1 island into v2; sharing, export or sync.
- Any change to how `/pomo/` looks or behaves.

## References

- Design: `docs/superpowers/specs/2026-12-21-koidorov2-design.md`
- v1 specs: `specs/koidoro/`, `specs/koidoro-*`
