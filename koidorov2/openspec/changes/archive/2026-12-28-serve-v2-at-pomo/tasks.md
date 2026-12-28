# Tasks

## 1. Serve v2 at /pomo/

- [x] 1.1 Point the e2e suite at `/pomo/` and drop the v1 look and v1 page tests. Verify: "/pomo/ renders the Koidoro v2 timer" and "/pomo without a slash redirects to v2" in `tests/e2e/koidorov2.spec.ts` fail before 1.2.
- [x] 1.2 Move `koidorov2/index.html` to `pomo/index.html` and remove `koidorov2` from Vite's app entries. Verify: the two tests from 1.1 pass, the rest of `tests/e2e/koidorov2.spec.ts` passes, and `bun run build` emits `dist/pomo/index.html` and no `dist/koidorov2/`.
- [x] 1.3 Update `openspec/config.yaml` context to the new address.
