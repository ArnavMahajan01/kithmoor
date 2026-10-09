# 029 — Location Graph

- **Spec:** [029-location-graph.md](../feature-specs/02-world-model/029-location-graph.md)
- **Status:** ✅ Done
- **Date:** 2026-09-27

## What was done

- Added to `src/sim/locations.ts`:
  - `LocationEdgeSchema` / `LocationEdge` (`from`, `to`, `minutes`); `LocationEdge` is derived from the schema, like `Location` in 028.
  - `Neighbor` (`to`, `minutes`) and `LocationGraph` (`locations` map by id, `neighbors` adjacency map).
  - `buildLocationGraph(locations, edges)` → `Result<LocationGraph, string[]>`.
- Edges are two-way: each one adds a neighbor on both ends.
- Every location gets a neighbor list, empty if unconnected. Lists are sorted by id so later pathfinding (031) breaks ties the same way every run.
- Validation collects every problem instead of stopping at the first:
  - The spec's rules: an edge to an unknown location, and negative minutes (fractional minutes too, since the clock counts whole minutes).
  - Added because they would break or confuse the graph: duplicate location ids, duplicate edges (either direction), and an edge from a location to itself.

## Verified

- `locations.test.ts`: a dangling edge (`loc:square <-> loc:chapel`) returns an error result naming the unknown location.
- Also covered: two-way adjacency sorted by id; an empty list for an unconnected location; negative and fractional minutes; duplicates; self-edges; inputs not mutated; `LocationEdgeSchema` accepts/rejects content data.
- `npm run check` passes (58 tests); Prettier passes.

## Notes

- No pathfinding (per the spec's scope limits); that's 031.
- Changed in 031: `locations` and `neighbors` are plain records instead of `Map`s, so the graph can live in JSON world state (spec 042).
