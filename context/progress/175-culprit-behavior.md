# 175 — Culprit Guardrails

- **Spec:** [175-culprit-behavior.md](../feature-specs/11-mystery/175-culprit-behavior.md)
- **Status:** ✅ Done
- **Date:** 2026-10-16

## What was done

- Mara's secret is `will_lie` and her pinned goal is "Keep the relic safe until you decide what's right" (both in the seed).
- `personaNotes` in the seed, kept in `world.mystery`, read with `personaNoteOf` (`src/sim/mystery/persona.ts`). `personaBlock` takes an optional note, added after the backstory: Mara's says the guilt sits heavy on her and grows when someone she trusts asks her directly.
- The note reaches the decision prompt (`decision@6`) and the turn and reply prompts (`turn@2`, `reply@2`). Versions bumped for the new persona line.

## Verified

- `src/minds/prompts/culprit.test.ts`: snapshots of Mara's decision and reply prompts show the deny-or-deflect mark on her secrets, the guilt line and her pinned goal; Tom's prompt has no note. Existing prompt snapshots are unchanged (no note without a mystery).
- No confession on day 1 is measured later by the phase 0 gate (197), as the spec says.
- `npm run check` passes.

## Notes

- No harness before/after run was possible for the three version bumps (the harness is phase 12); add them to the `prompt-change` comparison then.
