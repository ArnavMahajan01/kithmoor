# 114 — Referee Prompt

- **Spec:** [114-referee-prompt.md](../feature-specs/06-referee/114-referee-prompt.md)
- **Status:** ✅ Done
- **Date:** 2026-10-11

## What was done

- `src/minds/prompts/referee.ts`: `buildRefereePrompt`, `REFEREE_PROMPT_VERSION = "referee@1"`, a 1,500-token budget with block priorities, and `vocabularyLines()` (one line per property: name, kind, meaning, generated from `PROPERTY_VOCABULARY`).
- System message: the referee's role (strict about physics, fair about ordinary effort, never invent things), what it may decide (the closed property list; no creating, destroying, or moving), and the reply format. User message: who is trying and where; the surroundings (written from the villager's point of view, with a line saying "you" means them); what they want; the step the rules could not settle and why; the question.
- `src/minds/referee/request.ts`: `RefereeRequest { intent, step, problem }` and `refereeRequestFor(decision, trigger)`.

## Verified

- `referee.test.ts` (9 tests) with three file snapshots (`__snapshots__/referee.test.ts.snap`): wading in the river, flying over the chapel, digging with bare hands. Each fits the budget with nothing dropped. Other tests: the system message has the role and the format; every vocabulary property is listed and nothing else; the user message names who, where, what they want, and why; the prompt is the same every time; a tight budget drops the surroundings before the attempt.
- `npm run check` passes.

## Notes

- Writing the snapshot first showed the surroundings said "You carry: nothing" to a reader who is the referee, not the villager. A line saying "you" means the villager was added before the snapshots were accepted.
