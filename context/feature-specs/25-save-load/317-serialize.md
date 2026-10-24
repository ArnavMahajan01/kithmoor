# 317 — Serialize and Deserialize

World to save and back.

## Implementation

1. `serializeSave(world)` and `deserializeSave(json)` → `Result`.

2. Round-trip test: hash before == hash after.

## Scope Limits

- no compression

## Check When Done

- round trip preserves the hash
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
