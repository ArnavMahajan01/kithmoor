# 100 — Name to ID Resolution

- **Spec:** [100-name-resolution.md](../feature-specs/05-npc-decisions/100-name-resolution.md)
- **Status:** ✅ Done
- **Date:** 2026-10-10

## What was done

- `src/minds/resolve-names.ts`: `resolveObject`, `resolveActor`, `resolveLocation` (all over `resolveName`). Order: the exact name; the same ignoring case, spacing, end punctuation and a leading the/a/an/some/my/your; an alias; the closest name or alias within a typo allowance (none up to 4 letters, one up to 8, two beyond, counted with edit distance). If more than one thing fits at a level the answer is `null` and later levels are not tried.
- Places and objects gained optional `aliases` (schema and starter content: "the pub" for the tavern, "key" for the chapel key, and so on). Villagers are also matched by role ("the fisherman"), and the player as "the newcomer", "the player", or "the stranger".

## Verified

- `resolve-names.test.ts` (17 tests). The spec's check: "Rope", "the rope", and "rope " all resolve to `obj:rope`. Also aliases, typos in long but not short names, a swapped-letter name needing two edits, blank names, ambiguous names (two candidates, a shared alias, a tie on distance), and a closer match winning.
- `starter-locations.test.ts` and `starter-objects.test.ts` check no name or alias is shared by two places or two objects. Schema tests cover `aliases`.
- `npm run check` passes.

## Notes

- "Home" phrases depend on who is speaking, so they are handled in `mapPlan`, not as a content alias.
