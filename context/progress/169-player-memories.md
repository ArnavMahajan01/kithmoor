# 169 — NPCs Remember the Player

- **Spec:** [169-player-memories.md](../feature-specs/10-player-in-sim/169-player-memories.md)
- **Status:** ✅ Done
- **Date:** 2026-10-14

## What was done

- Conversation memories with the player are at least importance 6 (`playerMemoryMinImportance`) and quote up to 2 of the player's lines (cut to 60 characters, carried on `conversation_ended`).
- `setModelImportance` keeps the floor when the model scores the memory.

## Verified

- `player.test.ts` (minds): importance ≥ 6 and the text with two quotes; the model's score of 2 becomes 6; the next day's decision prompt includes the memory (spec check).
- `npm run check` passes.
