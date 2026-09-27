# 029 — Location Graph

Connections between places and travel time.

## Implementation

1. Add `interface LocationEdge { from: LocationId; to: LocationId; minutes: number }` (edges are two-way).

2. Add `buildLocationGraph(locations, edges)` returning an adjacency structure.

3. Validate: no edge to an unknown location, no negative minutes.

4. Add tests.

## Scope Limits

- no pathfinding yet

## Check When Done

- building a graph with a dangling edge returns an error result
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
