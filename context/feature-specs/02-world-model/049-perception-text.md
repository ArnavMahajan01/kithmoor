# 049 — Perception to Text

Turn perception into short plain text for prompts.

## Implementation

1. Add `renderPerception(perception, names)` in `src/sim/perception-text.ts`.

2. Output is a few short lines: place, time, who is here, what is here, what you carry, what you heard.

3. Use display names, never raw ids.

4. Snapshot test against a fixed world.

## Scope Limits

- no memories or goals (minds phase adds those)

## Check When Done

- output for the starter world stays under 120 words
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
