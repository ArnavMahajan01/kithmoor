# 113 — Referee Output Schema

What the referee may return.

## Implementation

1. Create `src/minds/referee/schema.ts` with `{ possible: boolean; reason: string (≤160); steps: ProposedStep[] (≤3); propertyChanges: { object: string; property: PropertyName; value: boolean | number }[] (≤3); narration: string (≤160) }`.

2. `property` is an enum built from the vocabulary so the model cannot invent one.

## Scope Limits

- no prompt yet

## Check When Done

- unknown property names are rejected by the schema
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
