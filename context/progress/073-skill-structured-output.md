# 073 — Skill: Structured Output from Small Models

- **Spec:** [073-skill-structured-output.md](../feature-specs/04-brain/073-skill-structured-output.md)
- **Status:** ✅ Done
- **Date:** 2026-10-10

## What was done

- `.claude/skills/structured-output/SKILL.md`: keep schemas small and flat with length limits, build enums from game data, validate every reply, retry once with the validation error and then fall back, and measure the schema pass rate before and after a change. Points at the files that implement each step.
- Listed in `.claude/skills/README.md`. Searched `npx skills find llm structured output json`: two generic community skills turned up (`shipshitdev/skills@llm-structured-output`, `patricio0312rev/skills@structured-output-extractor`); both are aimed at cloud function-calling and multi-retry designs, so neither was kept (recorded in the skills README).

## Verified

- The skill appears in the session's skill list.
- All three `## Links` URLs return 200.
- Nothing in it contradicts the context files (invariants 2, 3 and 4 are cited).

## Notes

- Writing it showed that the older `zod` skill (022) was wrong that `.transform`/`.refine` make Zod throw when converting to JSON Schema: with `io: "input"` they do not throw, they are simply invisible to the model. Both skills now say that, and the `zod` skill points at `toJsonSchema`.
- The `bench:models` and harness eval tools it mentions arrive in later phases; until then the skill says to read the call log (`attempts`, `raw`, `error`).
