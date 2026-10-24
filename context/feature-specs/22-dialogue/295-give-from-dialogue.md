# 295 — Give from Dialogue

Offer an item mid-conversation.

## Implementation

1. Button opens slot picker → `give`; the NPC's next reply sees the gift in its prompt (add a "just received" line).

## Scope Limits

- no trading UI

## Check When Done

- reply mentions the gift
- `npm run typecheck`, `npm run lint`, and `npm run build` pass.
