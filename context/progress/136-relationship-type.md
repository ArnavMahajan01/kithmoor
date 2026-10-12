# 136 — Relationship Scores

- **Spec:** [136-relationship-type.md](../feature-specs/07-memory/136-relationship-type.md)
- **Status:** ✅ Done
- **Date:** 2026-10-12

## What was done

- `src/sim/relationships.ts`: `RelationshipSchema` (`trust`, `affection` whole numbers −10 to 10, `note` ≤ 120), `WorldState.relationships` (every villager towards every other villager and the player), `createRelationships`, `relationshipProblems`, `relationshipOf`, `adjustRelationship`.
- `NpcProfile.relationships` (optional, by actor id); `createWorld` refuses unknown targets and oneself.
- Content: light starting feelings for Mara, Tom and Elda from their backstories.
- The checker rejects bad targets and scores out of range.

## Verified

- `relationships.test.ts`: every starter villager has an entry for the other two and the player, and all three profiles pass `NpcProfileSchema` (spec check); neutral and stranger defaults; bad profiles refused; clamping; the checker.
- `npc-profile.test.ts` updated (relationships are now accepted). `npm run check` passes.

## Notes

- The starting feelings are small (−1 to 3) and come from the backstories: Tom and Elda are friendly, Mara finds Elda nosy. Change them in `src/content/npcs/`.
