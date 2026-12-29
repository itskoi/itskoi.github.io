# Design

## Context

A finished Work session is saved as a grown tree with a species, and the unlock count reads those trees. Every Work session therefore still needs a species.

## Goals / Non-Goals

- Goal: open the page and press Start, with no tree step.
- Non-goal: changing the saved state, the count, the unlocks or the garden.

## Approaches

- **Random unlocked tree (chosen, approved 2026-12-29):** varied, and newly unlocked trees still show up. Costs the ability to choose one.
- **Last tree used:** the smallest change, but with no picker the tree could never change again.
- **No tree:** calmest, but loses the growing visual, and the count would need a new source.

## Decisions

- The species is drawn in `startSession`, not on render, and saved with the session, so it can't change while running.
- `lastSpecies` stays in the saved state: the loader requires it, and dropping it would invalidate existing saves.
