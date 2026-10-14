# 171 — Journal Data Model

The player's automatic record, stored in sim state.

## Implementation

1. Add `journal: { clues: { factId; source; time }[]; rumors: { rumorId; source; time }[]; notes: string[] }`.

2. Clues are added only for known facts with `clue: true`.

3. Rumors are added when the player hears one.

## Scope Limits

- no UI

## Check When Done

- a hallucinated claim goes to rumors, never clues
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
