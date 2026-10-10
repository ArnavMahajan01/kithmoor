# 099 — Decision Prompt Builder

Assemble the full decision prompt.

## Implementation

1. Create `src/minds/prompts/decision.ts` exporting `PROMPT_VERSION = 'decision@1'` and `buildDecisionPrompt(ctx)`.

2. System: role-play framing + world rules + JSON-only instruction.

3. User message: persona, goals, perception, (memories placeholder), "What do you do next?"

4. Fit to a token budget with `fitToBudget`.

5. Snapshot test.

## Scope Limits

- memories and facts are added by later specs

## Check When Done

- prompt fits the default budget for all starter NPCs
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
