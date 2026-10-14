# 162 — Overhearing

Third parties at the location hear the conversation.

## Implementation

1. Everyone at the location (including the player) perceives each `said` event.

2. Non-participants get an observation memory "Overheard Tom telling Elda: …" (deduped per conversation).

## Scope Limits

- no stealth

## Check When Done

- overhearers can learn valid facts through fact transfer
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
