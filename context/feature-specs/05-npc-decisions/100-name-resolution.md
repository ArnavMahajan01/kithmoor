# 100 — Name to ID Resolution

Turn names the model writes into world ids.

## Implementation

1. Create `src/minds/resolve-names.ts` with `resolveObject(name, candidates)`, `resolveActor`, `resolveLocation`.

2. Match by exact name, then case-insensitive, then simple aliases from content ("the pub" → tavern), then a small edit-distance threshold.

3. Return `null` when ambiguous.

## Scope Limits

- no model-based resolution

## Check When Done

- "Rope", "the rope", and "rope " all resolve to `obj:rope`
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
