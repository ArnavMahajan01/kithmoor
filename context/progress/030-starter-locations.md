# 030 — Starter Village Locations

- **Spec:** [030-starter-locations.md](../feature-specs/02-world-model/030-starter-locations.md)
- **Status:** ✅ Done
- **Date:** 2026-09-27

## What was done

- `src/content/locations.ts`:
  - The 10 phase 0 locations, each with a name, a one-sentence description, tags, and `indoors`.
  - An exported id constant per location (`SQUARE`, `RIVER`, …), so edges and later content can't mistype an id.
  - 11 two-way edges of 5–20 minutes.
- The village layout, with the square as the hub:
  - Square ↔ tavern 5, well 5, chapel 8, farm 15
  - Well ↔ river 10, Tom's cottage 8; river ↔ Tom's cottage 5, forest edge 12
  - Farm ↔ forest edge 10
  - Chapel ↔ Mara's cottage 5; tavern ↔ Elda's cottage 5
- The content file imports only `@shared/ids` and sim *types*, per the content boundary rule. The validation test lives in `src/sim/starter-locations.test.ts`, because content can't import sim values (the schemas).

## Verified

- `starter-locations.test.ts`:
  - Exactly the 10 ids.
  - Every location and edge passes `LocationSchema` / `LocationEdgeSchema`.
  - Each description is one sentence, and every edge is 5–20 minutes.
  - The graph builds without errors, and every location is reachable from `loc:square` (breadth-first search).
- `npm run check` passes (64 tests); lint, including the boundary rules, passes; Prettier passes.

## Notes

- Changed in 039: the cottages were first placed before the cast existed. They now match the villagers' roles: Mara (chapel keeper) lives beside the chapel, Tom (fisherman) on the riverbank, and Elda (tavern owner) behind the tavern. Descriptions and paths were updated; the river → chapel route is unchanged at 23 minutes, and the tests still pass.
- For 031: the hand-computed shortest route river → chapel is river → well → square → chapel = 10 + 5 + 8 = **23 minutes**. The alternative via forest edge and farm is 45.
- Location tags are free-form strings for now; the closed vocabulary in 032 covers object properties.
- No objects yet (per the spec's scope limits).
