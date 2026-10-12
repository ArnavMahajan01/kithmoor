# 116 — Apply Referee Verdict

Turn a verdict into world changes safely.

## Implementation

1. If `possible`: map `steps` with `mapPlan` and pre-check them; apply `propertyChanges` only to objects that are here or held.

2. Emit `property_changed` events with source `referee` and a `narration` event line.

3. If not possible: emit `action_rejected` with the referee's reason.

## Scope Limits

- never create or delete objects
- never move actors except through mapped steps

## Check When Done

- a verdict touching an object elsewhere is ignored and logged
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
