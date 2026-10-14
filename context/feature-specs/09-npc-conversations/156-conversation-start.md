# 156 — Starting a Conversation

An NPC decides to talk to someone.

## Implementation

1. A `say` with `to` set to another NPC who is free starts a session (or joins an existing one at that location).

2. Both participants are marked `inConversation` and their plans are paused.

## Scope Limits

- no player conversations yet

## Check When Done

- a `say` to Tom starts a session in tests
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
