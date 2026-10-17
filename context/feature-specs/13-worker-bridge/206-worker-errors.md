# 206 — Worker Error Handling

Errors never kill the game silently.

## Implementation

1. Catch errors in the worker loop; post `error` with a message; keep running if possible.

2. Main thread logs and shows a toast later.

## Scope Limits

- no crash reporting service

## Check When Done

- a thrown test error is reported and the loop continues
- `npm run typecheck`, `npm run lint`, and `npm run build` pass.
