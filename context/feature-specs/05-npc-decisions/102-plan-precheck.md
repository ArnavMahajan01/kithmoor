# 102 — Pre-Check the Mapped Plan

Catch impossible plans before execution.

## Implementation

1. Simulate the mapped actions on a copy of the world with the check functions only.

2. Return the first failing step and its rejection.

3. Keep the valid prefix.

## Scope Limits

- no model involvement

## Check When Done

- "pick up rope" at the wrong location fails at step 1 with `not_here`
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
