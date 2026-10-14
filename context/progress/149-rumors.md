# 149 — Rumors

- **Spec:** [149-rumors.md](../feature-specs/08-knowledge/149-rumors.md)
- **Status:** ✅ Done
- **Date:** 2026-10-14

## What was done

- `WorldState.rumors` and `src/sim/knowledge/rumors.ts`: `Rumor { id, statement, origin, heardBy, category, factId, time }` (`factId` and `time` added beyond the spec's list, for extending and for reports) and `spreadRumor`, which starts a `rumor:N` or extends the same one (same fact, or same normalized statement) by adding listeners.
- `applyClaims` turns hallucinated, mistaken and unverified claims into rumors.

## Verified

- `rumors.test.ts`: a hallucinated claim is a rumor, not a known fact for any listener (spec check); mistaken and unverified claims become rumors; a repeat extends the rumor; the speaker is never in `heardBy`; normalization.
- `npm run check` passes.
