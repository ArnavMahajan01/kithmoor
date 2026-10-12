# 137 — Relationship Updates from Events

- **Spec:** [137-relationship-events.md](../feature-specs/07-memory/137-relationship-events.md)
- **Status:** ✅ Done
- **Date:** 2026-10-12

## What was done

- `RELATIONSHIP_RULES`: gift +2 affection, lied −3 trust, helped +1 trust and +1 affection; `applyRelationshipRule`.
- `execGive` applies `gift` for a villager who receives something.
- Insights may return up to 3 `relationshipChanges` (`person`, `trust`, `affection`, `note`). `applyReflection` resolves names, adds up nudges per person and keeps each within ±2, and logs names it can't find.

## Verified

- `relationships.test.ts`: a gift raises affection by 2 and only the recipient's (spec check); a gift to the player changes nothing. `reflect.test.ts`: a −5 trust nudge plus −1 for "the fisherman" ends at −2; unknown "Bob" is reported.
- `npm run check` passes.

## Notes

- `lied` and `helped` exist as rules but nothing reports a lie or help yet (the knowledge phase and later).
