# 223 — Map/Sim Consistency Check

Every sim location has a zone and vice versa.

## Implementation

1. Add a Vitest test that reads the node names from `village.glb` (parsed with glTF Transform in Node, no rendering) and compares the zone ids to content locations.

## Scope Limits

- no auto-fix

## Check When Done

- test fails if a zone is missing
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
