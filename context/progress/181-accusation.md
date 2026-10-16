# 181 — Accusation

- **Spec:** [181-accusation.md](../feature-specs/11-mystery/181-accusation.md)
- **Status:** ✅ Done
- **Date:** 2026-10-16

## What was done

- `src/sim/mystery/accusation.ts`: `judgeAccusation(world, npc)` → `solved` (the culprit, and the player holds every required fact), `suspected` (the culprit, evidence missing) or `wrong`; `missingEvidence`.
- `accuse` in `applyPlayerCommand` judges it and records the `accused` event with its `result` (the spec's "accusation event"; the event existed since 164). `solved` and `wrong` set `world.outcome`; `suspected` doesn't. Once there is an outcome, accusing is refused with a new rejection, `settled` ("The matter is already settled.").

## Verified

- `accusation.test.ts`: solved, suspected (game goes on, can accuse again), wrong (however much is known), refused once settled, only recorded without a mystery.
- `npm run check` passes.

## Notes

- What decides it is the facts the player holds, not the ones they cite; the cited ids are kept on the event.
