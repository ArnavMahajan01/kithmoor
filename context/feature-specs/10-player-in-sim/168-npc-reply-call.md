# 168 — NPC Reply Call

Generate the reply at player priority.

## Implementation

1. After a player line, call `reply@1` at `player` priority.

2. Emit the reply as a `said` event; run claim extraction as usual.

3. Handle `offer` by queuing a `give` action if the NPC holds that item.

## Scope Limits

- no quick replies

## Check When Done

- mock test covers a reply with an offer
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
