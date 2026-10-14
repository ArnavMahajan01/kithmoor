# 145 — Known Facts Block

- **Spec:** [145-known-facts-block.md](../feature-specs/08-knowledge/145-known-facts-block.md)
- **Status:** ✅ Done
- **Date:** 2026-10-14

## What was done

- `src/minds/prompts/blocks/known-facts.ts`: `knownFactsBlock(world, npc)` lists believed facts (at most `KNOWN_FACTS_MAX` = 10, most important first), secrets marked "(you keep this to yourself)".
- `GROUNDING_RULE` ("Only state things you know or remember. If unsure, say so.") is added to the decision prompt's opening line, so it is present even when the villager knows nothing.
- `buildDecisionPrompt` takes `knownFacts` (priority 55); `decide` builds it. `decision@4`.

## Verified

- `known-facts.test.ts`: empty when nothing is known; an inline snapshot with a `will_lie` and a `guarded` secret and an unbelieved fact left out; a `shame` secret; the cap of 10. `decision.test.ts`: the rule is in every system message, and a snapshot of Mara's prompt with a secret (spec check).
- `npm run check` passes.

## Notes

- No harness exists yet, so the `prompt-change` before/after comparison was not run (same as the earlier prompt changes; see the tracker's follow-ups).
