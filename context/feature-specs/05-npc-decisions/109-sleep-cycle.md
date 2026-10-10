# 109 — Night and Sleep

NPCs should sleep at night without being forced.

## Implementation

1. At night, add a line to perception: "It is late; you are tired." when energy < 40.

2. If an NPC is at home, it's night, and the decision fails, fall back to `wait` with activity `sleeping` until dawn.

## Scope Limits

- no forced teleport home

## Check When Done

- in a harness run most NPCs sleep most of the night
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
