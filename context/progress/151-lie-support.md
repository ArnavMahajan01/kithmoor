# 151 — Intentional Lies

- **Spec:** [151-lie-support.md](../feature-specs/08-knowledge/151-lie-support.md)
- **Status:** ✅ Done
- **Date:** 2026-10-14

## What was done

- The known-facts block marks a `will_lie` secret with "(you keep this to yourself; if anyone asks, you may deny it or change the subject)". `decision@5`.
- `WorldState.lies` and `src/sim/knowledge/lies.ts`: `recordLie` (one per listener, not twice while undiscovered), `discoverLies` (called by `learn`: a lie whose false fact contradicts what the listener just learned is discovered and `RELATIONSHIP_RULES.lied` applies, trust −3), `undiscoveredLiesTo`.

## Verified

- `lies.test.ts`: a lie is logged per listener and teaches nothing; trust is unchanged until the truth is learned; scripted test: Tom learns the truth later and his trust in Mara drops by 3 while Elda's doesn't (spec check); learning it again costs nothing more; the same lie twice costs trust once. `decision.test.ts` snapshot shows the deny instruction.
- `npm run check` passes.

## Notes

- The `lied` relationship rule from spec 137 now has a caller. No harness comparison for the prompt change (no harness yet).
