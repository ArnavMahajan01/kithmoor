# 200 — Sim Worker Bootstrap

Start the simulation in a worker.

## Implementation

1. Create `src/bridge/sim-worker.ts`: on `init`, create world + brain (mock by default in the browser), reply `ready`.

2. Validate every incoming message.

## Scope Limits

- no loop yet

## Check When Done

- `ready` arrives in the browser console
- `npm run typecheck`, `npm run lint`, and `npm run build` pass.
