# 093 — Decision Output Schema

The exact JSON shape the mind returns.

## Implementation

1. Create `src/minds/decide/schema.ts` with `DecisionSchema`: `{ thought: string (≤200), intent: string (≤200), say: string | null (≤280), plan: ProposedStep[] (≤5) }`.

2. `ProposedStep` mirrors the action primitives but uses **names**, not ids (`{ type: 'pick_up', object: 'rope' }`), because the model only sees names.

3. Export the inferred type.

## Scope Limits

- no prompt yet

## Check When Done

- the schema converts to JSON Schema without errors
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
