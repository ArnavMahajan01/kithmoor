# 133 — Reflection Questions

- **Spec:** [133-reflection-questions.md](../feature-specs/07-memory/133-reflection-questions.md)
- **Status:** ✅ Done
- **Date:** 2026-10-12

## What was done

- `src/minds/prompts/reflection.ts`: `reflect-questions@1` (the day's memories with relative times; at most 3 questions; `[]` if nothing is worth it).
- `src/minds/reflection/schema.ts`: `ReflectionQuestionsSchema`.
- `src/minds/reflection/reflect.ts`: `dayMemories` (the reflection day's 30 most important memories, reflections left out, oldest first) and step 1 of `reflect`. Skipped when the day left no memories. `applyReflection` stores the questions on the job.

## Verified

- `reflect.test.ts` (mock brain): the call is `background` with the right version; no memories means no call; the questions end up on the job (spec check); `dayMemories` picks the right day. `reflection.test.ts`: prompt snapshot.
- `npm run check` passes.
