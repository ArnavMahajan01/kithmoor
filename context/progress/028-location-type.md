# 028 — Location Type

- **Spec:** [028-location-type.md](../feature-specs/02-world-model/028-location-type.md)
- **Status:** ✅ Done
- **Date:** 2026-09-27

## What was done

- `src/sim/locations.ts` with `LocationSchema` (Zod strict object: `id`, `name`, `description`, `tags`, `indoors`) and `LocationIdSchema` (reusable for edges in 029).
- `Location` is derived with `z.infer<typeof LocationSchema>` instead of a hand-written interface (the `zod` skill: one source of truth). It has exactly the spec's fields, and `id` is typed as the branded `LocationId`.
- Ids are checked with `isId("loc", …)` from `@shared/ids`, so the rules match `locationId()`.
- Strings are trimmed and must be non-empty; unknown keys are rejected so typos in content data fail validation.

## Verified

- `locations.test.ts`: the schema rejects `square`, `obj:square`, and `loc:Square`; rejects missing/blank/wrongly typed fields and unknown keys; accepts a valid location; `Location["id"]` is `LocationId` (`expectTypeOf`).
- `npm run check` passes (50 tests); Prettier passes. `zod` in `src/sim` passes the boundary lint.

## Notes

- `Location` also names the DOM's built-in `Location` type. Importing it from `@sim/locations` shadows the global, so it's safe, but a file that forgets the import gets the DOM type.
- No map coordinates (per the spec's scope limits).
