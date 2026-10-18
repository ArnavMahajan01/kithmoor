# 236 — Input Abstraction

Prepare for gamepad and touch later.

## Implementation

1. Wrap movement and interact in an `InputState` interface so later specs can add sources.

## Scope Limits

- no new devices now

## Check When Done

- keyboard still works through the abstraction
- `npm run typecheck`, `npm run lint`, and `npm run build` pass.
