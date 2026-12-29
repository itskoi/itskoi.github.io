# Proposal

## Why

Choosing a tree before Work puts a decision between opening the timer and focusing. The tree only grows beside the timer and is never planted, so the choice isn't worth the step.

## What Changes

- The "Choose your tree, then start" row is gone. The sidebar goes from session type and clock straight to Start.
- Starting Work grows a random timer tree from those unlocked. It stays the same for the whole session, across reloads.
- A specific tree can no longer be chosen for a session.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `focus-timer`: *Picking a tree* is replaced by *A tree for each session*; *Growing tree* shows the session's tree.
- `brush-unlocks`: the *New trees in the timer* scenario is about which trees can grow, not which are offered.

## Impact

- Code: `src/App.tsx`. Tests: `src/App.test.tsx`.
- Saved timer state, session count, unlocks, garden and brushes: unchanged.
