# 101 — Map Proposed Plan to Actions

- **Spec:** [101-plan-mapping.md](../feature-specs/05-npc-decisions/101-plan-mapping.md)
- **Status:** ✅ Done
- **Date:** 2026-10-10

## What was done

- `src/minds/decide/map-plan.ts`: `mapPlan(proposed, world, npcId, cast)` returns `{ actions, unmapped, problem }`. Names are resolved against a `NameBook` built once per call (`buildNameBook`: existing objects with aliases, places, villagers by name and role, the player). Mapping stops at the first step that cannot be understood; that step and all after it are `unmapped`, and `problem` says why (`nothing called "sword"`).
- Friendly rules: "home" and "my cottage" mean the speaker's own home; `use … on` accepts a thing, a person, "myself", or a place (meaning the place they are in). `describeProposedStep` writes a step in words for the transcript.

## Verified

- `map-plan.test.ts` (18 tests). The spec's check: a fully mapped plan and one with a bad name (the first step maps, the rest are unmapped). Also order mattering, aliases, home, ambiguity, people by role, drop with a container, bad say, every `use` target, objects that are gone being skipped, and the world being unchanged.
- `npm run check` passes.

## Notes

- The signature gained `cast`, because villagers' names live in their profiles, not in the world state.
