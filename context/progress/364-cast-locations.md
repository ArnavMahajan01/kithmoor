# 364 — Locations for the Full Cast

Spec: [364](../feature-specs/30-full-cast/364-cast-locations.md)
Status: Done
Date: 2026-10-26
Branch: feature/30-full-cast

## What was done

Added smithy, herb hut, farmhouse, Pip/Cass cottages and market stall with stable IDs, descriptions, unique aliases, indoor flags and11 new bidirectional paths. ALL_LOCATIONS/ALL_LOCATION_EDGES compose the original arrays into16 places without changing the starter graph, map geometry or default cast. Added guide/story/scene/walkthrough with real graph validation.

## Verified

Typecheck/lint pass. Full deterministic suite316 files/2418 tests. A BFS reaches all16 places and verifies reverse paths, content schemas and aliases. Two-day starter mock remains healthy:153 calls, no fallbacks/stalls, hash0095eb5579acde at runs/2026-10-25-42-cab699. New map/runtime activation follows365; the harness cannot yet visit those areas. Initial content-folder test location violated dependency lint rules, so validation moved into src/sim/full-locations.test.ts, matching the existing starter-content tests. No local model run.
