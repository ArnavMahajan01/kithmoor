# 064 — Use Execution

Apply a matched rule.

## Implementation

1. Add `checkUse` (object held or here, target here) and `execUse`.

2. Apply effects, emit `used` plus one `property_changed` per effect.

3. No matching rule → rejection `nothing_happens` (the referee may handle it later).

## Scope Limits

- no referee call here

## Check When Done

- effects change properties and emit events
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
