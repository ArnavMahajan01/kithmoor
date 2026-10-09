# 038 — NPC Profile Type

- **Spec:** [038-npc-profile-type.md](../feature-specs/02-world-model/038-npc-profile-type.md)
- **Status:** ✅ Done
- **Date:** 2026-10-10

## What was done

- `src/sim/npc-profile.ts`: `NpcProfileSchema` (Zod strict object: `id`, `name`, `age`, `role`, `traits`, `speechStyle`, `backstory`, `homeId`, `startingGoals`); `NpcProfile` is derived from it.
- `backstory` is limited to 600 characters (`BACKSTORY_MAX_CHARS`) and `traits` to 6 (`TRAITS_MAX`); the limits are exported constants. Text is trimmed first, so padding doesn't count.
- `age` is a whole number from 1 to 120. Other text fields can't be blank. Unknown keys are rejected, so `secrets` or `relationships` can't sneak in before they exist.

## Verified

- `npc-profile.test.ts`: an overlong backstory (601 characters) is rejected and 600 is accepted; seven traits are rejected and six accepted.
- Also covered: bad ids, a non-location home, bad ages, blank text, and `secrets` / `relationships` keys; derived types.
- `npm run check` passes.

## Notes

- There is no minimum number of traits or goals; the spec only sets the maximum for traits.
