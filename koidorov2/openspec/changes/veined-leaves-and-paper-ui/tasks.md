# Tasks

Each task starts with a failing test and ends green with a commit: `feat(koidorov2): … (spec: koidorov2/openspec/changes/veined-leaves-and-paper-ui)`. Test paths are under `koidorov2/src/` unless noted.

## 1. Mockup (gate)

- [x] 1.1 Create an HTML artifact mockup from a throwaway spike: leaf close-ups before and after (veins, halves, fern, grass) at the texture and in the gallery at Detail 5; the five timer trees with their new greens; and the v2 sidebar restyled, in light and dark. Verify by **getting the user's approval before any later task starts**. Approved 2026-12-26 (https://claude.ai/artifact/9rbGK1PMsFAwfED1nKMWL1), with pale veins, lightened Đào, Đa and Bằng lăng greens, and a dark garden backdrop added at the user's request

## 2. Leaves

- [ ] 2.1 In `models/leaves.ts`, give sprig blades `veins` (midrib, side veins, halves) by the 10 px and 20 px rules, and draw them in `drawSprig`. Verify in `models/leaves.test.ts`: "Broad leaves", "Narrow leaves", "Tiny leaflets stay plain", with every side vein inside its blade's outline
- [ ] 2.2 Replace `frond` and `tuft` with pure layouts (`frondLayout`, `tuftLayout`) and draw from them. Verify "Fern frond" and "Grass blade" in `models/leaves.test.ts`, and that every shape still stays inside its texture cell
- [ ] 2.3 Replace `OAK` with five green sets in `models/detailed.ts`. Verify "Different greens" and "Character" in `models/models.test.ts`, with the existing "Deep leaves" and baked-shade tests still passing

## 3. Page

- [ ] 3.1 Override the v2 tokens and fonts in `styles.css` and `index.html`; style the pressed brush and mode buttons as ink pills; Delete in clay; dark block. Verify in `tests/e2e/koidorov2.spec.ts`: "Fonts", "Colours", "Delete in clay", "Pressed mode", "Dark theme" (by emulating the colour scheme), and "v1 unchanged" on `/pomo/`

- [ ] 3.2 Add `backdrop(dark)` to `palette.ts`, and have the scene and the growing tree follow `prefers-color-scheme` live for background, fog and grid. Verify in `palette.test.ts` (the two backdrops, with the grid's brightness difference within 15% on paper and 20% on dark paper), and in `tests/e2e/koidorov2.spec.ts`: "Dark background" and "Theme changes" by emulating the colour scheme

## 4. Checks and review

- [ ] 4.1 Run `bun run check`, `bun run test`, `bun run lint` and the koidorov2 e2e suite. All must pass, except for known failures unrelated to this change, which are named in the commit
- [ ] 4.2 Take before and after screenshots of the page in light and dark, and of the gallery at levels 3 and 5. Verify by **the user's approval** (page-look "Paper UI approval")
- [ ] 4.3 Delete the throwaway spike. Verify that `openspec validate veined-leaves-and-paper-ui --strict` passes

## Workflow follow-up

- Archive `veined-leaves-and-paper-ui` and sync specs (`garden-detail`, `garden-look`, new `page-look`).
- Later, not planned: detail by on-screen size, dense planting, seasons.
