# 118 — Referee Test Fixtures

A fixed set of odd intents to check referee behavior across prompt versions.

## Implementation

1. Create `tools/fixtures/referee-cases.json` with ~20 cases: intent, world setup, expected possible/not possible. Include:
   - wade into the river to look for the ring (possible, gets `wet`)
   - fly over the chapel (not possible)
   - dig by the old oak with bare hands (possible but slow)
   - break the reliquary lock with the shovel (possible, `broken`)

2. Add `npm run eval:referee` that runs the cases against the configured brain and prints agreement %.

## Scope Limits

- not part of `npm test` (it calls a real model)

## Check When Done

- the eval prints a per-case table and a score
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
