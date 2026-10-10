# 116 — Apply Referee Verdict

- **Spec:** [116-referee-apply.md](../feature-specs/06-referee/116-referee-apply.md)
- **Status:** ✅ Done
- **Date:** 2026-10-11

## What was done

- `src/minds/referee/apply.ts`: `applyVerdict` and `verdictActions`. A possible verdict adds a `narrated` event (if there is narration) and one `property_changed` event with `source: "referee"` per change that is allowed (the named thing exists, is carried or visible where the villager is, has a value of the right kind, and really changes). Others are returned as `ignored` with a reason. A "no", or no verdict, adds an `action_rejected` event with the referee's reason, or "You can't quite manage that.". Steps from a possible verdict are mapped and pre-checked after the steps already kept and limited to the room in the five-step plan.
- Sim: `property_changed` has an optional `source` (`rule` or `referee`; rules leave it out); a new `narrated` event (`text`), described by `describeEvent` the same for everyone; `isWithin` is exported from `use.ts`.
- `applyDecision(world, npcId, decision, cast, options)` takes `options.referee` (the answer, or `{ verdict: null }`) and `options.onIgnored`. The answer is used only if the plan really has a step for the referee. The judged step shows in the transcript as ✓ "judged possible: …" or ✗ with the referee's reason, and later steps as "left until the judged step is done". `analyzeDecision` gives the mapping, pre-check, and trigger without changing anything.

## Verified

- `referee/apply.test.ts` (22 tests): narration then a referee-sourced change (spec: events, object updated, invariants clean); a held thing can change wherever the villager is; a change to something elsewhere is ignored and reported (spec check) while an allowed one in the same verdict still applies; unknown names and wrong-kind values are ignored; a change that changes nothing makes no event; a "no" and a missing verdict become `action_rejected`; objects, placements, and villagers are never created, deleted, or moved; the given world is not mutated. `verdictActions` keeps only the steps that work and respects the room left. `applyDecision` with an answer: a yes adds steps after the kept ones and skips later steps, a no keeps the steps before it, no answer says "can't quite manage", an answer is ignored when the plan has nothing for the referee, a say reduces the room.
- `events.test.ts` and `event-text.test.ts` cover `narrated` and the list of event types; the two inline snapshots that list every event type gained only the narrated line.
- `npm run check` passes.

## Notes

- **The referee judges the situation as it is now.** The villager's surroundings, and which things count as "here or carried", are taken when the question is asked, not at the place the unsettled step would be reached. A property change to something at a place the villager has not reached yet is ignored and logged.
- Steps from the verdict are pre-checked against the world before its property changes, not after. A change such as `open` or `hidden` that would alter what is reachable is not taken into account for those steps.
- Wiring into `runMindStep` (asking, counting, and logging ignored changes) is in the 117 record.
