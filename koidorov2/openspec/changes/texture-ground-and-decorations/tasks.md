# Tasks

- [x] 1. Mockup approved by the user on 2026-12-30 (https://claude.ai/artifact/6G8Tx6Txz6XbGjQY2YN9SC).
- [x] 2. `scene/relief.ts`: the five tiles. Verify in `relief.test.ts`: "Colour kept", "No seam", "Gravel at level 3".
- [x] 3. `scene/ground.ts`: the mask; gravel's old speckle goes. Verify in `ground.test.ts`: "Each ground its own surface", "Level 2".
- [x] 4. `scene/stones.ts`: flagstones and loose pebbles. Verify in `stones.test.ts`: "Flagstone shapes", "Loose pebbles".
- [x] 5. `models/decor.ts`: the decorations. Verify in `models/decor.test.ts`: "What each is made of", "Rounded rocks"; footprints, colours and triangle counts in `models.test.ts`.
- [x] 6. `scene/glow.ts`: lantern light. Verify in `glow.test.ts`: "Dimmer garden", "Reduced motion", "Moved lantern".
- [x] 7. `scene/surfaces.ts`, the worker and `scene.ts`. Verify in the real page: every shader compiles at Detail 1 to 5 with no console errors (e2e), and by screenshots against the mockup.
- [x] 8. Measure: frame rate at Detail 3 before and after, and the longest freeze on opening. Measured 2026-12-30 (1440×900 at 2×, median ms a frame with the GPU waited for): Detail 3 a small garden 3.0 → 3.4, a full one (21 lanterns, 42 other decorations, wide bands of every ground) 2.8 → 4.8; Detail 5 a full one 3.5 → 6.2. The longest freeze on opening goes from about 960 to 1005 ms.
- [x] 9. Type check and the garden's unit and e2e tests pass; lint is clean for `koidorov2/src` and `tests`. Failing before this change and left alone: lint in the brainstorming skill's `helper.js`, and one résumé-wording test in `src/data/portfolio.test.ts`.
