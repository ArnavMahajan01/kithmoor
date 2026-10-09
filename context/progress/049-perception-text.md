# 049 — Perception to Text

- **Spec:** [049-perception-text.md](../feature-specs/02-world-model/049-perception-text.md)
- **Status:** ✅ Done
- **Date:** 2026-10-10

## What was done

- `src/sim/perception-text.ts`: `renderPerception(perception, names)` writes labelled lines: `Time`, `Place`, `Here with you`, `You see`, `You carry`, and `You heard` (one line per speech).
- `buildNames(world, villagers)` builds the `NameLookup` (locations and objects from the world, villagers from their profiles). The player is "the newcomer".
- An id with no name becomes "someone", "something", or "somewhere", so a raw id never reaches a prompt. Activities show in brackets unless idle.
- Speech is written JSON-escaped on one line, so a line can't start a new line of instructions or close its quotes.

## Verified

- `perception-text.test.ts`: inline snapshots for a busy chapel and for the quiet river (where the only object is hidden).
- Output for the starter world stays under 120 words: checked for every villager at the start, a crowded tavern, and the busy chapel.
- A speech line with quotes and newlines stays on one line and cannot add a fake `You carry:` line. No output contains `npc:`, `obj:`, `loc:`, or `evt:`.
- `npm run check` passes.

## Notes

- The minds phase's `quotePlayerText` (spec 094) should take over quoting of player lines when prompts are built.
