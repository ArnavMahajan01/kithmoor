# 291 — Quick Replies: Generation

Suggested player lines.

## Implementation

1. Prompt `quick-replies@1` at `player` priority after each NPC reply: `{ options: string[] (3, ≤60 chars) }` based on the conversation and player journal (never secrets the player doesn't know).

## Scope Limits

- generation only

## Check When Done

- mock test returns 3 options
- `npm run typecheck`, `npm run lint`, and `npm run build` pass.
