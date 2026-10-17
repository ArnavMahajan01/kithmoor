# 202 — Main-Thread Sim Client

A small API the game and UI use.

## Implementation

1. Create `src/bridge/sim-client.ts` with `start()`, `send(command)`, `onSnapshot(cb)`, `onEvents(cb)`, `onThinking(cb)`.

2. Typed; validates incoming messages.

## Scope Limits

- no Phaser imports

## Check When Done

- a test page logs snapshots
- `npm run typecheck`, `npm run lint`, and `npm run build` pass.
