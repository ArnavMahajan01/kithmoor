# Reflection: Thinking Over the Day

Covers: specs 132–135, plus the relationship part of 137 and the opinion part of 139. Last updated: 2026-10-25.

## When: the trigger

Reflection jobs are plain data in the world, `WorldState.reflections`, one per villager: their latest job ([reflection-jobs.ts](../../src/sim/memory/reflection-jobs.ts)).

```
{ npcId: "npc:mara", day: 1, status: "queued" | "done" | "failed", questions: [] }
```

`tick` calls `queueDueReflections` after everything else. It queues a job for a villager when:

- they are asleep (`isSleeping`) from the evening (18:00) on, or
- it is 23:00 or later, or before dawn, and they are still up,

and they have no job for this **reflection day** yet. A reflection day runs dawn to dawn (`reflectionDay`), so the small hours belong to the night before. A daytime nap doesn't count, so it can't use up the night's reflection. A finished job is never run again, so there is exactly one per villager per day.

## How: three background calls

`reflect(world, job, brain, options)` ([reflect.ts](../../src/minds/reflection/reflect.ts)) only reads the world. Each call is at `background` priority:

1. **Questions** (`reflect-questions@4`). The day's memories that matter most (`dayMemories`: importance, then newest, at most 30, earlier reflections left out) go in with relative times. The reply is `{ "questions": [...] }`, at most 3. If the day left no memories, this step and the next are skipped.
2. **Insights** (`reflect-insights@5`). Each question goes in with the 5 memories that fit it best (its own embedding when there are vectors). The reply is up to 3 `{ "text", "about": [names] }`, and optionally up to 3 relationship nudges ([04](04-relationships.md)). If there were no questions, this is skipped.
3. **Plan the day** (`plan-day@5`). Who they are, today's goals, the goals they must keep, the last 3 earlier reflections plus tonight's insights, and their opinion of the newcomer so far. The reply is `{ "goals": [...], "opinionOfPlayer": "..." }`.

An ordinary model failure ends the reflection and applies earlier accepted steps. Budget deferral leaves the job queued; the worker retains accepted stages in a runtime continuation map, and later resumes without spending each hour repeating questions. Accumulated results apply once when the sequence completes or ordinarily fails. Restoring a save clears transient continuations.

## Writing it back

`applyReflection(world, outcome, cast)` is pure and does all the writing:

- the questions go on the job (spec 133);
- each insight becomes a `reflection` memory with importance 7, at the current time, about the people and things it names that can be found (`resolveActor`, `resolveObject`); names that aren't found are dropped (spec 134);
- relationship nudges, added up per person and kept within ±2 ([04](04-relationships.md));
- tomorrow's goals replace today's through `setGoals`, which always keeps **pinned goals** first (spec 135);
- the opinion of the newcomer; if there is still none (a failed step), the villager's note on the player is used, so every villager has one after their first night (spec 139);
- finally the job is `done`, or `failed` if a step failed.

Because reflections are ordinary memories, they come back in later decisions through recall.

## Pinned goals

`NpcState.pinnedGoals` holds goals that reflection can't remove, such as the mystery's (the mystery seed sets them with `pinGoals`, and the director pins one for a day, [11-mystery](../11-mystery/02-timeline-and-director.md)). `mergeGoals` puts pinned goals first, then the new ones, drops blanks and repeats (ignoring case and spacing), cuts each to 120 characters and keeps at most 5 ([goals.ts](../../src/sim/goals.ts)). The checker rejects a pinned goal missing from the goals.

## Running it

- `runReflections(world, brain, options)` runs every queued job, one villager at a time in id order, applying each before the next. The same replies always give the same world.
- `runBackgroundWork(world, brain, { cast, vectors })` is what a game loop calls when it has time: checking new speech for claims (`runClaimChecks`, [08-knowledge](../08-knowledge/02-checking-claims.md)), reflections, then one batch of importance scoring per villager, then forgetting vectors of pruned memories.

The harness calls it at every 10-minute stop, and the worker every 10 game minutes. Spec 353 gates reflection and importance batches to 00:00–05:00 (start inclusive, end exclusive), or an explicit `sleepTransition: true`. Claims stay available during the day, pending heavy work remains queued, and vector pruning is inexpensive local work. Low-level runners remain available to tools. As `runBackgroundWorkOn` on the live world: each reflection is asked from the world as it was and applied to the world as it is when it finishes ([worker bridge](../13-worker-bridge/01-worker-and-client.md)).

## The prompts

Snapshots are in [reflection.test.ts](../../src/minds/prompts/reflection.test.ts). The system message for all three starts: "You are Mara, a villager in a small village, thinking quietly at the end of the day. Stay in character. You know only what is written below." The fixed "Who you are" block is now in the system prefix; each user message carries the step's changing material (350).
