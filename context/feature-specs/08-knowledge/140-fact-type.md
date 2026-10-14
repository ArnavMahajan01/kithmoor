# 140 — Fact Type

A statement about the world the game knows is true or false.

## Implementation

1. Create `src/sim/knowledge/facts.ts` with `interface Fact { id: FactId; statement: string; subjects: string[]; truth: boolean; importance: number; clue: boolean }`.

2. Zod schema.

## Scope Limits

- no knowledge mapping

## Check When Done

- schema tests
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
