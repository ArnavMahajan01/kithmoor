# 293 — End Conversation

Leave politely.

## Implementation

1. "Goodbye" button and `Esc` end the session (sends a sim command); NPC may say a closing line if the call finishes quickly.

## Scope Limits

- no penalties

## Check When Done

- NPC resumes its plan
- `npm run typecheck`, `npm run lint`, and `npm run build` pass.
