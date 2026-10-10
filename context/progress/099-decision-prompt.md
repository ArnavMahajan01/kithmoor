# 099 — Decision Prompt Builder

- **Spec:** [099-decision-prompt.md](../feature-specs/05-npc-decisions/099-decision-prompt.md)
- **Status:** ✅ Done
- **Date:** 2026-10-10

## What was done

- `src/minds/prompts/decision.ts`: `PROMPT_VERSION = "decision@1"` and `buildDecisionPrompt(context)`. The system message holds the role-play framing, the world rules, and the reply format (one JSON object, with the seven step shapes). The user message holds the persona, goals, memories (a placeholder, left out when empty), perception, any notices, and "What do you do next?".
- The whole prompt is fitted to `DEFAULT_PROMPT_BUDGET_TOKENS` (2,000) with `fitToBudget`. Blocks have priorities (memories 30, goals 60, notices 70, persona 85, world rules 90, perception 95, framing, format, and question 100) and the lowest go first. It returns `{ system, messages, tokens, dropped }`.
- `fitToBudget` in `src/brain/tokens.ts` became generic over the block type so the extra `part` field survives.

## Verified

- `decision.test.ts` (13 tests). The spec's checks: the prompt fits the default budget with nothing dropped for all three starter villagers (about 600 tokens), and a snapshot of the full prompt for each.
- Also: the system and user contents and order, the habit shown, memories and notices appearing only when given, determinism, and dropping in priority order under a tight budget without ever exceeding it.
- `npm run check` passes.

## Notes

- A prompt change must bump `PROMPT_VERSION` and be compared on the same seed (the `prompt-change` skill). Nothing has been compared against a real model yet.
