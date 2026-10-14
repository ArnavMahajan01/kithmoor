# 140 — Fact Type

- **Spec:** [140-fact-type.md](../feature-specs/08-knowledge/140-fact-type.md)
- **Status:** ✅ Done
- **Date:** 2026-10-14

## What was done

- `src/sim/knowledge/facts.ts`: `Fact` and `FactSchema` with `id`, `statement` (≤200 chars), `subjects` (actor, object or place ids, at least one), `truth`, `importance` (1–10), `clue`.
- Two optional fields beyond the spec's list, used by later specs in this phase: `contradicts` (the true facts a false fact denies, needed by 148/151) and `witnessedBy` (spec 144).
- `FactIdSchema`, `FactSubjectSchema`, `FACT_STATEMENT_MAX_CHARS`.

## Verified

- `facts.test.ts`: the sample facts parse unchanged; a bad id, no subjects, a blank statement, importance 0/11/2.5, a non-boolean truth, a missing `clue`, an extra field, a bad `contradicts` id and bad witness patterns are rejected (spec check: schema tests).
- `npm run check` passes.

## Notes

- The `rumor:` id prefix (`RumorId`, `rumorId`) was added to `src/shared/ids.ts` for spec 149.
