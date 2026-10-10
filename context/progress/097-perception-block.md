# 097 — Perception Block

- **Spec:** [097-perception-block.md](../feature-specs/05-npc-decisions/097-perception-block.md)
- **Status:** ✅ Done
- **Date:** 2026-10-10

## What was done

- `src/minds/prompts/blocks/perception.ts`: `perceptionBlock(perception, names)` wraps the sim's `renderPerception`. At night, a villager with energy below 40 also gets "It is late; you are tired." (spec 109).
- `renderPerception` now labels its lines **People here** and **Things here** and says "nobody" and "nothing notable" when they are empty, so the lines are always there. Before, they were "Here with you", "You see", and "nothing of note" (spec 049). The sim tests, the demo test, and the guides were updated to match.

## Verified

- `perception.test.ts` (5 tests): the snapshot, the always-present lines for an empty room, who and what is listed, and the late line (only at night, only below energy 40).
- `perception-text.test.ts` and the wait/demo tests that quote the labels pass with the new wording.
- `npm run check` passes.

## Notes

- This changes the wording from spec 049. The record `049-perception-text.md` still shows the old words because it describes what was done then.
