# 157 — Conversation Turn Prompt

A lighter prompt for replying in a conversation.

## Implementation

1. Prompt `turn@1`: persona, relationship to the other person, known facts block, top 5 memories about them, and the last 6 turns.

2. Output `{ say: string (≤240); endConversation: boolean; thought: string (≤120) }`.

## Scope Limits

- no plan field (bodies stay still while talking)

## Check When Done

- snapshot test
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
