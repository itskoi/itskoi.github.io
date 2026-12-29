# Tasks

- [x] 1.1 Test first in `src/App.test.tsx`: Work starts with one click and no tree choice is shown; the lowest and highest random draws at counts 0, 5, 36 and 80 grow the first and last unlocked timer tree; the tree survives a reload. Remove the picker and its state from `src/App.tsx` and draw the species in `startSession`. Verify: `bun run test koidorov2/src/App.test.tsx`.
- [x] 1.2 Run `bun run check`, `bun run lint`, `bun run test`, `bun run build` and the koidorov2 e2e suite.
  - Notes: `check`, `build` and `biome check koidorov2/src` pass; koidorov2 e2e passes 45 of 45. `test`: 3486 of 3487 pass; the one failure is the resume wording check in `src/data/portfolio.test.ts`, not touched here. Repo-wide `lint` fails outside this change's files.
