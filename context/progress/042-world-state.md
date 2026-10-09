# 042 — World State Aggregate

- **Spec:** [042-world-state.md](../feature-specs/02-world-model/042-world-state.md)
- **Status:** ✅ Done
- **Date:** 2026-10-10

## What was done

- `src/sim/world.ts`: `WorldState { time, graph, objects, placements, npcs, player, events, counters, rngState }`, all readonly.
- `locations` and `graph` from the spec are one field, `graph` (a `LocationGraph`, which holds the locations and their connections), so locations aren't stored twice.
- Everything is plain data: records and arrays, no Maps, Sets, classes, or functions. `src/shared/plain-data.ts` adds `ContainsNonPlain<T>`, a type-level check for that.
- `WorldState` refers to the `WorldEvent` type, so 045's event types were written first.

## Verified

- `world.test.ts`: `ContainsNonPlain<WorldState>` is `false`; a world round-trips through `JSON.parse(JSON.stringify(world))` unchanged; the fields are exactly the listed ones.
- `plain-data.test.ts` checks the checker itself: it reports functions, Maps, Sets, Dates, symbols, and bigints at any depth, but not branded ids or id-keyed records.
- `npm run check` passes.

## Notes

- No creation logic in this spec; that is 043.
