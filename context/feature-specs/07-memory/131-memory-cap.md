# 131 — Memory Cap and Pruning

Keep memory stores bounded.

## Implementation

1. Cap each NPC at 400 memories.

2. When over, drop the lowest `importance × recency` observations first; never drop reflections or mystery-related memories.

## Scope Limits

- no summarization

## Check When Done

- the cap holds in a 30-day harness run
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
