# 160 — Conversation Memory

Remember conversations as one memory, not eight.

## Implementation

1. At end, create one `conversation` memory for each participant: a code-built summary of who, where, and each claim category (no model call).

2. Store the raw turns in the event log only.

## Scope Limits

- no model summarization

## Check When Done

- each participant gets exactly one memory per conversation
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
