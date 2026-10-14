# 152 — Claims in the Transcript

- **Spec:** [152-claims-in-transcript.md](../feature-specs/08-knowledge/152-claims-in-transcript.md)
- **Status:** ✅ Done
- **Date:** 2026-10-14

## What was done

- New event `claim_checked` (`saidEventId`, `category`, `factId`, `rumorId`, `statement`), emitted by `applyClaims` after the speech, at the place it was said.
- `describeEvent` prints `  ✓ fact:x`, `  ≈ rumor: "…"`, `  ✗ lie: fact:x` on its own indented line, the same from every viewpoint. Memories skip it (`UNREMEMBERED_EVENTS`).
- `WorldState.claimCounts` counts each category.

## Verified

- `claims.test.ts`: an inline snapshot of a speech followed by ✗, ✓ and ≈ lines (spec check) and the counts; `event-text.test.ts`: the three marks and the same text from every viewpoint; `events.test.ts` covers the new event type.
- `npm run check` passes.

## Notes

- The spec said "world counters"; the counts are a separate `claimCounts` record because `counters` holds id counters.
