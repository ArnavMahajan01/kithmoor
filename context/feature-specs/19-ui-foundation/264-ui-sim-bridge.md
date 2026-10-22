# 264 — UI Access to the Sim Client

UI reads snapshots and sends commands.

## Implementation

1. Provide the sim client via a Preact context from `mount.tsx`.

2. Add hooks `useSnapshot()` and `useSimEvents(filter)`.

## Scope Limits

- no direct worker access from components

## Check When Done

- a debug component shows the game time
- `npm run typecheck`, `npm run lint`, and `npm run build` pass.
