# 096 — World Rules Block

- **Spec:** [096-world-rules-block.md](../feature-specs/05-npc-decisions/096-world-rules-block.md)
- **Status:** ✅ Done
- **Date:** 2026-10-10

## What was done

- `src/minds/prompts/blocks/world-rules.ts`: `worldRulesBlock(placeNames)` describes what a body can do (walk to a named place, pick up, put down, give, say, use one thing on another, wait doing an activity), says that anything may be intended and the plan is how the body does it, and lists the place names so plans use valid names.

## Verified

- `world-rules.test.ts` (7 tests). The spec's check: 105 words with all ten starter places, under 120. Also every kind of action is named, the "intend anything" line is present, there is no example of a particular decision, and a snapshot.
- `npm run check` passes.

## Notes

- The function takes the place names as an argument (the spec shows no argument but also asks for the place list).
