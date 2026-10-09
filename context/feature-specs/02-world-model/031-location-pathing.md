# 031 — Location Pathfinding

Shortest route between two places on the graph.

## Implementation

1. Create `src/sim/pathing.ts` with `findRoute(graph, from, to)` using Dijkstra.

2. Return `{ steps: LocationId[]; minutes: number }` or an error when unreachable.

3. Add tests on the starter village.

## Scope Limits

- no tile-level pathing (that is the game layer)

## Check When Done

- route from river to chapel matches the hand-computed shortest time
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
