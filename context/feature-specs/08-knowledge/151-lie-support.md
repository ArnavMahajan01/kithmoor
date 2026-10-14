# 151 — Intentional Lies

Guarded NPCs may lie; the game tracks it.

## Implementation

1. For `will_lie` secrets, the decision prompt tells the NPC they may deny or deflect about it.

2. Lies (from claim validation) are recorded in a `lies` log with speaker, listener, and fact.

3. Relationship rule: if a listener later learns the truth, trust in the liar −3.

## Scope Limits

- NPCs don't know they were lied to until then

## Check When Done

- the trust drop happens in a scripted test
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
