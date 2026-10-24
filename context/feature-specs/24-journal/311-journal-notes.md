# 311 — Player Notes

Write your own notes.

## Implementation

1. Free-text notes saved in sim state `journal.notes` (max 50, 500 chars each).

## Scope Limits

- notes are never sent to the model

## Check When Done

- notes persist across saves later
- `npm run typecheck`, `npm run lint`, and `npm run build` pass.
