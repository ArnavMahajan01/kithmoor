# 070 — Needs Decay

Energy and hunger change over time so villagers have reasons to act.

## Implementation

1. In `tick`, lower energy and raise hunger at fixed rates per hour (config values).

2. Waiting with activity `sleeping` restores energy.

3. Eating via the bread rule lowers hunger.

## Scope Limits

- no death, sickness, or penalties

## Check When Done

- an NPC who never sleeps reaches 0 energy after the configured time
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
