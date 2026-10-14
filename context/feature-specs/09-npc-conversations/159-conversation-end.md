# 159 — Ending a Conversation

Conversations must end.

## Implementation

1. End when a participant sets `endConversation`, after 8 turns (config), when one leaves, or when either is interrupted.

2. Release participants and schedule an immediate think.

## Scope Limits

- no summary yet

## Check When Done

- hard cap works with a mock that never ends
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
