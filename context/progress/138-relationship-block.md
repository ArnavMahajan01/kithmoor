# 138 — Relationship Block

- **Spec:** [138-relationship-block.md](../feature-specs/07-memory/138-relationship-block.md)
- **Status:** ✅ Done
- **Date:** 2026-10-12

## What was done

- `src/minds/prompts/blocks/relationships.ts`: `feelingWords` and `relationshipBlock(relationships, presentActorIds, names)`, one line per person present ("- Tom: You trust them and you like them. Pours a fair drink."), words only.
- In the decision prompt after "What is around you", dropped after memories. `PROMPT_VERSION` → `decision@3`.

## Verified

- `relationships.test.ts` (prompt block, 4 tests, inline snapshot, no digits in the block) and a `decision.test.ts` snapshot with Tom and the newcomer present (spec check); only people present are described.
- `npm run check` passes.

## Notes

- The spec writes the signature as `relationshipBlock(npc, presentActorIds)`; it takes the villager's relationships and the names instead, so the block stays a pure text builder.
