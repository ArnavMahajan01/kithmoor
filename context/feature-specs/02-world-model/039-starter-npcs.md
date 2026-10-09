# 039 — Three Starter Villagers

The phase 0 cast.

## Implementation

1. Create `src/content/npcs/` with one file per villager:
   - `mara.ts` — chapel keeper, careful, proud, soft-spoken
   - `tom.ts` — fisherman, chatty, early riser, notices things
   - `elda.ts` — tavern owner, sharp-tongued, hears every rumor

2. Export `STARTER_NPCS` from `src/content/npcs/index.ts`.

3. Validate with a test.

## Scope Limits

- no secrets yet (mystery seed adds them)

## Check When Done

- all three profiles pass the schema
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
