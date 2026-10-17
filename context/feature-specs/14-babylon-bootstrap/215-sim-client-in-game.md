# 215 — Connect Game to Sim

The world state starts the worker.

## Implementation

1. The world state creates the sim client and waits for `ready` before loading the village.

2. Store the client on a state-level service object, not a global.

## Scope Limits

- no rendering of sim state yet

## Check When Done

- snapshots are received in the world state
- `npm run typecheck`, `npm run lint`, and `npm run build` pass.
