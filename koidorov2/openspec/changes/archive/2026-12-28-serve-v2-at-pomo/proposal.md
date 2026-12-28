# Proposal

## Why

Koidoro v2 is ready to replace v1. The public address people already know is `/pomo/`, so v2 should be served there and the v1 page retired.

## What Changes

- `/pomo/` serves Koidoro v2; `/pomo` still redirects to `/pomo/`.
- The `/koidorov2/` page is removed. No redirect is kept (constitution: no backwards-compat shims); it was only a preview address.
- v1's page is retired. Its saved timer state, settings and to-dos stay in the same localStorage keys, so people opening `/pomo/` keep their running session and their count of grown trees (and so their unlocks).

Out of scope:
- Deleting v1-only source in `src/pomo/` (its App, Garden, Sky and sprite art). v2 still imports v1's timer modules from there.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `focus-timer`: v2 is served at `/pomo/`; the shared-timer requirement now speaks of progress v1 left behind.
- `page-look`: drops "v1 keeps its look".
- `brush-unlocks`: the dev unlock-all scenarios use `/pomo/`.

## Impact

- `pomo/index.html` becomes v2's page (moved from `koidorov2/index.html`).
- `vite.config.ts`: only `pomo` is an extra app entry.
- `tests/e2e/koidorov2.spec.ts` and `koidorov2-demo.ts` open `/pomo/`; the v1 look test and `tests/e2e/pomo.spec.ts` go.
- `openspec/config.yaml` context updated.
- No change to saved data.
