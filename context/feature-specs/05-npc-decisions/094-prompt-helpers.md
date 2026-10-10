# 094 — Prompt Building Helpers

Shared utilities every prompt builder uses.

## Implementation

1. Create `src/minds/prompts/helpers.ts` with `block(title, lines)` producing a titled text section.

2. Add `quotePlayerText(text)` that wraps text in clear delimiters and escapes any delimiter inside it (used for all player input later).

3. Add tests.

## Scope Limits

- no model calls

## Check When Done

- a player string containing the delimiter cannot break out of the quote
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
