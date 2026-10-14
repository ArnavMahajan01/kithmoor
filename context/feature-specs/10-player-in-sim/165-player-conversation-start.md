# 165 — Player Starts a Conversation

Talk to an NPC.

## Implementation

1. `talk { to }` opens a conversation session with the player and the NPC if they are at the same place.

2. The NPC's plan pauses; it is marked `inConversation`.

## Scope Limits

- no reply generation yet

## Check When Done

- session created in tests
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
