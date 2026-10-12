# 123 — Observations from Events

- **Spec:** [123-observation-creation.md](../feature-specs/07-memory/123-observation-creation.md)
- **Status:** ✅ Done
- **Date:** 2026-10-12

## What was done

- `src/sim/memory/observe.ts`: `recordObservations(world, names)` turns every event since the cursor `WorldState.observedUpTo` into memories for its witnesses, worded with `describeEvent` from each witness's point of view. `witnessesOf`: everyone now at the event's place plus whoever did it. `observationFor` builds one memory; a villager's own refusal is kind `rejection`.
- Skipped: `think_started`, `think_finished`, and also `thought` (see notes).
- `runMindStep` calls `recordObservations` at the start and end of every round.
- The checker rejects an `observedUpTo` past the last event handed out.

## Verified

- `observe.test.ts`: Tom witnessing Mara pick up the rope creates exactly one observation for Tom, "Mara picked up the rope." (spec check); Mara remembers "You picked up the rope." and Elda (elsewhere) nothing; each event is handled once; thoughts and thinking events are skipped; own refusals are `rejection`s; the actor is a witness after leaving; scores for speech to the villager and mystery objects.
- `npm run check` passes.

## Notes

- `thought` events are skipped too, though the spec lists only the two thinking events. A thought is private reasoning, not something witnessed, and remembering each one would put a different memory between every two identical observations, so 124's merge could never happen.
- Default importance is the 125 heuristic rather than a flat 3, since 125 was built in the same pass.
- Witnesses are worked out when `recordObservations` runs. The game loop should call it after every tick to keep that exact; the harness (phase 12) will.
