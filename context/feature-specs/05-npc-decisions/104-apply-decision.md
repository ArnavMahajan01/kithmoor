# 104 — Apply a Decision

Turn a validated decision into world changes.

## Implementation

1. Add `applyDecision(world, npcId, decision)` in `src/minds/decide/apply.ts`.

2. Store `lastThought` and `currentIntent`, emit a `thought` event.

3. If `say` is set, prepend a `say` action.

4. Set the valid plan prefix with `setPlan`.

## Scope Limits

- unmapped steps are ignored until the referee spec

## Check When Done

- a decision with a `say` produces a `said` event on the next advance
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
