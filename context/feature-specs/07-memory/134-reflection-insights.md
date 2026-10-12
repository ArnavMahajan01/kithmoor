# 134 — Reflection Insights

Step 2: answers become beliefs.

## Implementation

1. Prompt `reflect-insights@1`: for each question, retrieve memories and return `{ insights: { text; about: string[] }[] (≤3) }`.

2. Store each insight as a `reflection` memory with importance 7.

## Scope Limits

- no goal updates here

## Check When Done

- reflections appear in memories and later prompts
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
