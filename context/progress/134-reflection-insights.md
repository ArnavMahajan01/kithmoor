# 134 — Reflection Insights

- **Spec:** [134-reflection-insights.md](../feature-specs/07-memory/134-reflection-insights.md)
- **Status:** ✅ Done
- **Date:** 2026-10-12

## What was done

- `reflect-insights@1` → `@2` (with 137): each question with its 5 best memories (by its own embedding when there are vectors), up to 3 `{ text, about }` insights.
- `applyReflection` stores each as a `reflection` memory with importance 7 at the current time, about the people and things it names that can be resolved.
- `ReflectionInsightsSchema`, `InsightSchema`.

## Verified

- `reflect.test.ts`: the insight is a reflection memory with importance 7 and subjects `npc:tom`, `obj:relic` ("the moon" dropped); after it, a decision prompt shows "- Just now: Tom keeps a close eye on the chapel and the relic." (spec check: "reflections appear in memories and later prompts").
- `mind-memory.test.ts`: over two days, the second day's decision prompts include the first night's reflections.
- `npm run check` passes.
