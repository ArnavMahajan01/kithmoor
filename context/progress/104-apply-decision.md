# 104 — Apply a Decision

- **Spec:** [104-apply-decision.md](../feature-specs/05-npc-decisions/104-apply-decision.md)
- **Status:** ✅ Done
- **Date:** 2026-10-10

## What was done

- `src/minds/decide/apply.ts`: `applyDecision(world, npcId, decision, cast)` maps and pre-checks the plan and keeps the valid prefix; sets `lastThought` and `currentIntent` and remembers the intent; adds a `thought` event; puts a `say` action first when there are words to say; and sets the plan. An empty result makes the villager think again after 30 minutes.
- The `thought` event now carries `intent` and `steps` (each `{ text, ok, reason? }`): how every planned step fared, in the world's own words. Unmapped steps are ignored (the referee, a later phase, will judge them).

## Verified

- `apply.test.ts` (15 tests). The spec's check: a decision with a `say` produces a `said` event on the next advance of the clock (also with an empty plan). Also the stored thought and intent, the event's actor, place, and time, the valid prefix with reasons, a step the world would refuse, a blank say ignored, the five-step cap, next-think timing, and the world staying sound.
- `npm run check` passes.

## Notes

- The plan holds five steps in all, so a spoken line leaves room for four planned steps; a fifth is reported as "no room left in the plan".
