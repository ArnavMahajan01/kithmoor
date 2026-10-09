# 043 — Create World from Content

- **Spec:** [043-world-create.md](../feature-specs/02-world-model/043-world-create.md)
- **Status:** ✅ Done
- **Date:** 2026-10-10

## What was done

- `createWorld({ seed, locations, edges, objects, placements, npcs, playerStart? })` in `src/sim/world.ts`.
- The world starts at Day 1, 06:00 (`START_TIME`), with every villager at home (idle, due to think now) and the player at `loc:square` (`PLAYER_START`, overridable).
- Counters start at `{ evt: 0, mem: 0, fact: 0, conv: 0 }`; `rngState` comes from `createRng(seed).state()`.
- Inconsistent content throws one error listing every problem: a bad graph, duplicate objects or villagers, an unknown home or player start, a placement pointing at something missing, an object with no placement, or a non-integer seed. That is a bug in the data, not something to recover from.
- The result is a deep copy (`structuredClone`), so it shares nothing with the content constants.
- `src/sim/test-world.ts` builds the starter village world for tests; it isn't used by production code.

## Verified

- `world.test.ts`: two worlds created with the same seed are deep-equal; different seeds differ only in `rngState`.
- Also covered: start time, homes, player start, graph/objects/placements, counters, the RNG state restoring, no sharing with the input, and each kind of bad content.
- `npm run check` passes.

## Notes

- No mystery seed yet (per the spec's scope limits).
