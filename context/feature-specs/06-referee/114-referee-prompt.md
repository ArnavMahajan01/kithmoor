# 114 — Referee Prompt

A strict judge of physical possibility.

## Implementation

1. Create `src/minds/prompts/referee.ts` with `PROMPT_VERSION = 'referee@1'`.

2. Include: the intent, the location, objects here with properties, what the actor carries, the vocabulary, and rules (be conservative, prefer "not possible", never create objects).

3. Snapshot test.

## Scope Limits

- no memories or personality

## Check When Done

- prompt stays under 500 tokens for the starter world
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
