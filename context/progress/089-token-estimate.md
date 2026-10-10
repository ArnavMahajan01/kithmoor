# 089 — Token Estimation

- **Spec:** [089-token-estimate.md](../feature-specs/04-brain/089-token-estimate.md)
- **Status:** ✅ Done
- **Date:** 2026-10-10

## What was done

- `src/brain/tokens.ts`: `estimateTokens(text)` (characters ÷ 4, rounded up) and `fitToBudget(blocks, budget)`. A block has a name, text and a priority (higher = more important). While the total is over budget, the lowest-priority block is dropped (among equal priorities, the later one); whole blocks only. The result lists what was kept (original order), what was dropped (in order), and the token total. One sort, so O(B log B).
- No tokenizer dependency.

## Verified

- `tokens.test.ts` (9 tests): the estimate, nothing dropped when it fits, priority order, original order kept, ties, a budget of zero, no mutation of the input, and bad budgets rejected.
- `npm run check` passes.

## Notes

- Nothing calls `fitToBudget` yet; the prompt builders in `05-npc-decisions` will.
