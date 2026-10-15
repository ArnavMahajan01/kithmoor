# 153 — Encounter Detection

- **Spec:** [153-encounter-detection.md](../feature-specs/09-npc-conversations/153-encounter-detection.md)
- **Status:** ✅ Done
- **Date:** 2026-10-14

## What was done

- `src/sim/conversation/encounters.ts`: `findEncounters(world)` returns every pair of villagers at the same place who are both free (`isFreeToTalk` in `free.ts`: not busy, not walking, not in a conversation, not waiting on a model call), sorted by id.
- From spec 154, pairs still cooling down are left out.

## Verified

- `encounters.test.ts`: nobody at home, every pair in id order, busy/walking/thinking/talking villagers skipped, pairs at different places skipped, the cooldown respected.
- `npm run check` passes.

## Notes

- Nothing calls it yet: conversations start from speech (156). It is ready for whatever later nudges villagers to talk.
