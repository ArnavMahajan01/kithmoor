# 031 — Location Pathfinding

- **Spec:** [031-location-pathing.md](../feature-specs/02-world-model/031-location-pathing.md)
- **Status:** ✅ Done
- **Date:** 2026-09-28

## What was done

- `src/sim/pathing.ts`: `findRoute(graph, from, to)` → `Result<Route, string>`, where `Route = { steps: LocationId[]; minutes: number }`.
- `steps` includes both ends; a route to the same place is `{ steps: [from], minutes: 0 }`.
- Dijkstra with a small binary min-heap: time O((L + E) log E), space O(L + E).
- The heap orders by minutes, then id, and neighbor lists are sorted (029), so equal-length routes are always resolved the same way.
- Errors: `unknown location <id>` and `no route from <a> to <b>`.
- Prerequisite change to 029's `LocationGraph`: `locations` and `neighbors` are now plain records instead of `Map`s, because spec 042 puts the graph in world state, which must be JSON data with no Maps or Sets. Lookups are still O(1).
- Added `idSchema(prefix)` in `src/shared/id-schemas.ts` so every id kind gets its Zod schema from the same rules as the `ids.ts` constructors. `LocationIdSchema` now uses it.

## Verified

- `pathing.test.ts`: river → chapel is `[river, well, square, chapel]`, **23 minutes**, matching the hand-computed value from 030.
- Every pair of starter locations matches an independent Floyd–Warshall check.
- Also covered:
  - Routes are symmetric.
  - Each step is a real edge, and the edges add up to the total.
  - Same-place routes, unreachable and unknown locations.
  - Ties resolve identically whatever the edge order.
- `locations.test.ts` checks the graph round-trips through JSON.
- `npm run check` passes; Prettier passes.

## Notes

- No tile-level pathing (per the spec's scope limits); that's the game layer.
