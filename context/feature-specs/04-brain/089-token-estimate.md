# 089 — Token Estimation

Keep prompts inside the model's context window.

## Implementation

1. Add `estimateTokens(text)` (characters / 4 is fine) in `src/brain/tokens.ts`.

2. Add `fitToBudget(blocks, budget)` that drops lowest-priority blocks first.

3. Add tests.

## Scope Limits

- no tokenizer dependency

## Check When Done

- over-budget prompts are trimmed in priority order
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
