# 316 — Save Schema

What a save contains.

## Implementation

1. Create `src/persistence/save-schema.ts`: `{ version: 1; savedAt (real time allowed here); world: WorldState; rngState; embeddingCache?; meta: { day; location; mysteryId } }` as a Zod schema reusing sim schemas.

## Scope Limits

- no storage

## Check When Done

- a created world validates
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
