# 149 — Rumors

Unverified or invented claims become rumors, never facts.

## Implementation

1. Add `rumors: Rumor[]` to world state: `{ id; statement; origin; heardBy: ActorId[]; category }`.

2. Hallucinated, mistaken, and unverified claims create or extend a rumor.

## Scope Limits

- rumors never enter the knowledge map

## Check When Done

- a hallucinated claim is a rumor, not a known fact for listeners
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
