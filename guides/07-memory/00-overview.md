# Memory and Reflection: Overview

Covers: specs 120–139 (the whole `07-memory` phase). Last updated: 2026-10-25.

## In one paragraph

Villagers now **remember**. Whatever happens where a villager is becomes a short memory in their own words ("Tom picked up the rope."). Before each decision they **recall** the eight memories that fit the moment best, scored by how recent, how important and how relevant each one is, and those go into the prompt. Each night they **reflect**: three small background model calls turn the day's memories into a few beliefs, nudge how they feel about people, set tomorrow's goals and update a one-line opinion of the newcomer. Everything that changes the world is pure sim code; the model only proposes.

This follows the [Generative Agents paper](https://arxiv.org/abs/2304.03442), cut down for a small local model and a 2,000-token prompt.

## The flow

```
 events happen (walking, speech, gifts, refusals…)
        │
        ▼
 recordObservations: each witness gets a memory in their own words      [01]
        │   same dull thing again within 60 min → merged, "(4 times)"
        │   importance by a cheap heuristic; stream capped at 400
        ▼
 a villager is due to think
        │
        ▼
 recall: score every memory (recency × importance × relevance), take 8  [02]
        │
        ▼
 decision prompt (decision@3): + "What you remember" + feelings about    [02], [04]
 the people here
        │
        ▼
 at bedtime (asleep in the evening, or 23:00) a reflection job is queued [03]
        │
        ▼
 runBackgroundWork: questions → insights → tomorrow's goals and opinion  [03]
        │              then the model scores new reflection memories
        ▼
 beliefs are memories too, so they come back in tomorrow's decisions
```

## What each spec added

| Spec | What | Guide |
|---|---|---|
| 120 | The `agent-memory` Claude Code skill | [skill](../../.claude/skills/agent-memory/SKILL.md) |
| 121 | `MemoryRecord` and its schema | [01](01-memories-and-observations.md) |
| 122 | Memory streams in the world | [01](01-memories-and-observations.md) |
| 123 | Observations from events | [01](01-memories-and-observations.md) |
| 124 | Merging repeats | [01](01-memories-and-observations.md) |
| 125 | The importance heuristic | [01](01-memories-and-observations.md) |
| 126 | The model scores conversation and reflection memories | [02](02-recall.md) |
| 127 | Recency | [02](02-recall.md) |
| 128 | Memory vectors and relevance | [02](02-recall.md) |
| 129 | Retrieval | [02](02-recall.md) |
| 130 | The memory block in the decision prompt (`decision@2`) | [02](02-recall.md) |
| 131 | The 400-memory cap and pruning | [01](01-memories-and-observations.md) |
| 132 | The nightly reflection trigger | [03](03-reflection.md) |
| 133 | Reflection questions | [03](03-reflection.md) |
| 134 | Reflection insights | [03](03-reflection.md) |
| 135 | Tomorrow's goals, pinned goals kept | [03](03-reflection.md) |
| 136 | Relationship scores | [04](04-relationships.md) |
| 137 | Gifts and reflection change feelings | [04](04-relationships.md) |
| 138 | The relationship block (`decision@3`) | [04](04-relationships.md) |
| 139 | The opinion of the player | [04](04-relationships.md) |

## What is not built

- **Who calls the background work.** The harness calls `runBackgroundWork` at every 10-minute stop, and the game's worker calls `runBackgroundWorkOn` every 10 game minutes on the live world ([worker bridge](../13-worker-bridge/01-worker-and-client.md)). `runMindStep` also records observations at the start and end of each round.
- **Conversation memories** come with the conversation phase (09). Their kind exists and the model already scores them.
- **Being helped** (+1 trust and affection) is a rule in code, but nothing reports help yet. **Being lied to** (−3 trust) is reported since phase 08, when a villager learns the truth ([08-knowledge](../08-knowledge/02-checking-claims.md)).
- **No summarizing.** Old memories are dropped, never summed up.
- **Real-model quality is untested.** All of this runs on scripted answers. Whether a 1.5B model asks good questions or reaches sensible beliefs is unknown.

## Every file

| File | What it holds |
|---|---|
| [sim/memory/types.ts](../../src/sim/memory/types.ts) | `MemoryRecord`, `MemoryRecordSchema`, kinds, importance limits |
| [sim/memory/config.ts](../../src/sim/memory/config.ts) | `MEMORY_CONFIG`: cap, decay, dedupe window |
| [sim/memory/store.ts](../../src/sim/memory/store.ts) | `memoriesOf`, `addMemory`, `updateMemory`, `setModelImportance` |
| [sim/memory/observe.ts](../../src/sim/memory/observe.ts) | `recordObservations`, `rememberObservation`, `witnessesOf` |
| [sim/memory/importance.ts](../../src/sim/memory/importance.ts) | `heuristicImportance`, `eventSubjects` |
| [sim/memory/recency.ts](../../src/sim/memory/recency.ts) | `recencyScore` |
| [sim/memory/prune.ts](../../src/sim/memory/prune.ts) | `pruneMemories`, `isProtectedMemory` |
| [sim/memory/reflection-jobs.ts](../../src/sim/memory/reflection-jobs.ts) | `queueDueReflections`, `reflectionDay`, job steps |
| [sim/relationships.ts](../../src/sim/relationships.ts) | Relationship scores, `RELATIONSHIP_RULES`, `adjustRelationship` |
| [sim/goals.ts](../../src/sim/goals.ts) | `setGoals`, `pinGoals`, `setOpinionOfPlayer` |
| [minds/memory/vectors.ts](../../src/minds/memory/vectors.ts) | `createMemoryVectors`: embeddings by memory id, outside the world |
| [minds/memory/relevance.ts](../../src/minds/memory/relevance.ts) | `relevanceScore` |
| [minds/memory/retrieve.ts](../../src/minds/memory/retrieve.ts) | `scoreMemories`, `retrieveMemories`, `RETRIEVAL_CONFIG` |
| [minds/memory/recall.ts](../../src/minds/memory/recall.ts) | `recall`, `recallQueryText` |
| [minds/memory/importance.ts](../../src/minds/memory/importance.ts) | Model importance scoring |
| [minds/reflection/schema.ts](../../src/minds/reflection/schema.ts) | The three reflection reply schemas |
| [minds/reflection/reflect.ts](../../src/minds/reflection/reflect.ts) | `reflect`, `applyReflection`, `runReflections`, `runBackgroundWork` |
| [minds/prompts/blocks/memories.ts](../../src/minds/prompts/blocks/memories.ts) | `memoryBlock`, `relativeTime` |
| [minds/prompts/blocks/relationships.ts](../../src/minds/prompts/blocks/relationships.ts) | `relationshipBlock`, `feelingWords` |
| [minds/prompts/importance.ts](../../src/minds/prompts/importance.ts) | `importance@1` |
| [minds/prompts/reflection.ts](../../src/minds/prompts/reflection.ts) | `reflect-questions@1`, `reflect-insights@2`, `plan-day@2` |

Safety spec 338 checks reflection questions, insights and next-day plans before storage. A blocked later step keeps only earlier accepted partial work and uses the existing reflection failure path.

Phase 28 routine mode can add a short code-authored observation tied to an actual waited event. It records starting the routine activity, without a model summary or claim that the full interval completed.

Game-hour budget deferral (352) keeps importance scores pending and retains partial reflection stages in a worker runtime map. Only a completed or ordinarily failed outcome applies its accumulated results once. Save restoration clears runtime stages; the saved queued job can run again.
