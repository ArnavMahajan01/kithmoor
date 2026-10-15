# 171 — Journal Data Model

- **Spec:** [171-journal-model.md](../feature-specs/10-player-in-sim/171-journal-model.md)
- **Status:** ✅ Done
- **Date:** 2026-10-14

## What was done

- `WorldState.journal` and `src/sim/player/journal.ts`: `JournalSchema` `{ clues, rumors, notes }`, `addClue` (called by `learn` for the player, clue facts only), `addHeardRumor` (called by `spreadRumor` when the player is a listener), `addNote`.
- `KnowledgeSourceSchema` moved to `src/sim/knowledge/source.ts` to avoid a circular import between the journal and the knowledge map.
- The checker requires every journal clue to be a clue fact the player holds, and every rumor to exist.

## Verified

- `journal.test.ts`: empty at the start; a hallucinated claim goes to rumors, never clues (spec check); a valid clue goes to clues and a non-clue fact doesn't; a rumor heard twice is listed once; notes.
- `npm run check` passes.
