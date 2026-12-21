# Koidoro v2 — design your own 3D garden

Date: 2026-12-21 · Status: draft, awaiting approval (builder check done)

## Intent

Koidoro today is a focus timer whose garden grows itself: each Work session adds a tree, and the app places it on an isometric cube-art island, with animals and decorations arriving at set tree counts. You watch the garden; you don't make it.

v2 turns the garden into something you make. Inspired by Dreamscape (dreamscape.garden, a three.js garden designer), the garden becomes a 3D scene you paint with brushes. Focus is what pays for the tools: completed Work sessions are counted, and milestones unlock new brushes.

## Goals

1. **3D plants.** Trees, grasses, flowers, decorations and animals are 3D models in a 3D scene you can orbit, tilt and zoom.
2. **You design the garden with brushes.** Everything you put in the garden is laid down with a brush.
3. **Focus unlocks brushes.** The count of completed Work sessions crosses milestones; each milestone unlocks one or more brushes.

## Non-goals

- Seasons, sun-path simulation, plant care calendars, planting-mix analysis (all Dreamscape features not asked for).
- Photoreal rendering (approach C below; may come later).
- Changing or removing v1. `/pomo/` stays exactly as it is.
- Migrating the v1 island layout into v2.
- Sharing, exporting or syncing a garden across devices.

## Anti-goals

- **Unlocks that run out.** An unlocked brush is permanent and unlimited. Sessions buy choice, not supplies; you never ration a tree.
- **Auto-placement.** Nothing appears in the garden that you didn't paint, except animals moving about after you painted them.
- **A garden that stutters.** A big painted garden must stay smooth on a laptop; if it can't, cap it rather than ship a slideshow.

## Decided with the user

- Count completed Work sessions; milestones unlock brushes and plants.
- v2's garden starts **blank**. Everything already earned is unlocked on day one.
- **Everything is a brush**, decorations included. There is no separate placement mode.
- 3D models are **built in code** (approach A).
- The new version lives in a base folder named **`koidorov2`**.
- **First release is a starter set**; the rest of v1's content and more plants arrive in later rounds as new milestones.
- **The garden can be painted any time, Work sessions included**, with a button that switches between **Edit** and **View** mode.

## Approaches considered (for the 3D plants)

| | How | Gains | Costs |
|---|---|---|---|
| **A. Built in code — picked** | Each plant/decoration generated from simple 3D shapes in code, varied by a seed, like v1's cube art | Keeps Koidoro's own trees (Phượng, Mai, Đào, Đa…); no downloads; fast with thousands of plants via instancing; one consistent look | Stylized and soft-shaded, not photoreal |
| B. Model packs | Free glTF low-poly nature packs | Fastest to many plants | No Vietnamese species; packs clash; every model is a download |
| C. Dreamscape-like | Textured grass cards, detailed generated trees, soft shadows | Closest to the reference | Most work; heavy on laptops in a full garden; every Koidoro plant still hand-made |

A was picked because it is the only one that keeps Koidoro's own trees and stays smooth with a big painted garden. Grass and lighting can move toward C later without a rewrite.

## The design

### Where it lives

- Page: `koidorov2/index.html`, served at `/koidorov2/`, added as a third Vite build input next to `pomo`, with the same trailing-slash redirect `pomo` gets.
- Code: `src/koidorov2/`.
- Reused from v1 by import, not copied: timer and session logic (`src/pomo/session.ts`, `storage.ts`), alerts (`alert.ts`), settings (`settings.ts`, `SettingsPanel.tsx`), to-dos (`todos.ts`, `TodoList.tsx`).
- New dependency: `three` (the only one).

### Session count and unlocks

- v2 reads and writes the same saved timer state as v1 (`koidoro.state`). The **session count** is the number of fully grown trees in it, which is exactly the number of completed Work sessions. Sessions finished in either version count toward the same milestones.
- An abandoned session counts for nothing (it already leaves only a young tree). This differs from v1, whose pets and tower count every tree, young ones included, so a few v1 arrivals may unlock a little later in v2. *(Builder's call: the user's rule is "completed sessions".)*
- Every completed Work session counts, whatever length it was set to (1–180 min). *(Builder's call: a personal app; a minimum length can be added later as one filter.)*
- Unlocks never re-lock. v2 stores the highest count it has seen in `koidorov2.garden` and uses `max(stored, live count)`, so a reset or unreadable timer save can't take brushes away. *(Builder's call, follows the anti-goal.)*
- Milestones live in one data table: `count → brushes unlocked`. Early milestones are close together and later ones further apart, following v1's rhythm (a pet at 3, 5, 8…; the tower at 25; new decorations at 50–57; the torii at 77). Exact numbers are tunable data, not design.
- When a session pushes the count past a milestone, the end-of-session screen shows what was unlocked, and the new brush appears in the brush bar (marked new until first used).
- Locked brushes show in the bar greyed out, with the session count that unlocks them, so there's something to aim for.

### One screen: timer and garden

- The timer and the 3D garden share one screen at all times, breaks and Work alike. The scene runs throughout.
- A button switches **Edit** and **View**:
  - **Edit:** the brush bar and brush controls show; strokes paint.
  - **View:** the brush bar hides; dragging only moves the camera, and nothing can be changed by accident. A clean look at the garden.
- The page opens in View. *(Builder's call.)*

### During a Work session

- The timer works as in v1. Before Work you pick a tree from your unlocked tree brushes; while the session runs, a 3D version of it grows beside the timer through v1's four stages.
- When the session ends, nothing is planted automatically. You get the new count and any unlock.

### The garden

- A fixed square of ground, empty at start except bare soil. Big enough to keep designing for a long time, small enough to stay fast. It can grow later if it feels small.
- Camera: orbit, tilt, zoom around the square. Mouse: left-drag paints, right-drag orbits, wheel zooms. Touch: one finger paints, two fingers orbit/zoom.
- A gentle wind sways plants and trees. Animals wander over what you painted. Reduced motion stops wind and wandering; everything is still shown.
- Saved on the device under its own key (`koidorov2.garden`), separate from the timer state. Saving follows v1's safety rules: an unreadable save is backed up, never silently overwritten.

### First release: the starter set

| Kind | Brushes |
|---|---|
| Ground | grass, path, water, soil |
| Plant | three grasses, two flowers |
| Tree | Phượng, Mai, Đào, Tre |
| Decoration | rocks, lantern, bench |
| Animal | corgi |
| Tools | eraser, select (always unlocked) |

Some start unlocked (soil, grass, one grass plant, Phượng) and the rest spread across milestones. Later rounds add v1's other trees (Đa, Dừa, Bằng lăng, Thông, Bàng, Chuối), its other animals and decorations, and more plants, each as new milestones. The milestone table must accept new rows without changing what's already unlocked.

### Brushes

One brush bar holds every brush: unlocked ones usable, locked ones greyed. Each brush has a kind that decides how a stroke paints:

| Kind | What a stroke does | Examples |
|---|---|---|
| **Ground** | Covers the ground under the stroke | grass, path, gravel, soil, water |
| **Plant** | Scatters a drift along the stroke; each plant varies in size, angle and tint | grasses, flowers, reeds, shrubs |
| **Tree** | Click plants one; drag plants a row or grove, spaced | Phượng, Mai, Đào, Đa, Tre, Dừa, Bằng lăng, Thông, Bàng, Chuối |
| **Decoration** | Click stamps one; drag stamps copies, spaced so they don't pile up | rocks, lantern, bench, bridge, tower, torii, pond… |
| **Animal** | Click places one; it then wanders nearby | corgi, shiba, buffalo, elephant… |
| **Eraser** | Removes whatever the stroke covers (ground returns to soil) | — |
| **Select** | Picks one placed tree, decoration or animal to adjust | — |

- Every brush has **size** and **spacing/density** controls.
- **Undo/redo** works per stroke.
- **Select and adjust:** a **Select** tool in the brush bar (always unlocked, like the eraser) picks a placed tree, decoration or animal to move, turn or delete. Painting brushes never select, so a tree brush clicking on an existing tree plants another next to it. *(Builder's call: keeps one finger = one action on touch.)* Plants and ground are adjusted by painting or erasing.
- A tree or decoration painted onto water or a path is allowed; the brush doesn't judge the design.

### What's left to the builder

- Garden size, item cap, and the exact milestone table (keep them as data).
- How each model is built in code, and how variation is seeded.
- Rendering technique (instancing, wind in a shader, shadows or not), as long as a full garden stays smooth on a laptop. Phones and tablets must work, but the laptop sets the item cap. *(Builder's call.)*
- UI layout of the brush bar, size/spacing controls, and the timer panel, consistent with v1's look where it applies.
- Test split: pure logic (unlocks, stroke-to-items, save parsing, undo) in Vitest; painting a stroke and seeing it saved in Playwright.
