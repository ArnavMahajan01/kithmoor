# Recall: Choosing What a Villager Remembers Now

Covers: specs 126–130. Last updated: 2026-10-24.

A villager may hold 400 memories, and a prompt has room for about eight. Recall picks those eight.

## Three scores

| Score | How | Range | File |
|---|---|---|---|
| Recency | `0.995 ^ game hours since` | 1 now, about 0.89 a day later, 0.43 a week later | [recency.ts](../../src/sim/memory/recency.ts) |
| Importance | the memory's 1–10 | 1–10 | the record |
| Relevance | cosine similarity of the situation's vector and the memory's, below 0 counted as 0 | 0–1, and 0.5 when a vector is missing | [relevance.ts](../../src/minds/memory/relevance.ts) |

Recency is pure sim code. Relevance needs embeddings, so it lives in the minds layer.

## Memory vectors live outside the world

`createMemoryVectors(embedder)` ([vectors.ts](../../src/minds/memory/vectors.ts)) keeps one vector per memory id. It is not part of `WorldState`, for two reasons: vectors are model output that can always be rebuilt from the text, and a world must stay small plain data. It is saved separately (`serialize`, `restore`) and refuses vectors from a different embedding model.

- `ensure(memories)` embeds every memory that has no vector yet, in one request. The Ollama embedder waits in the shared queue at `background` priority.
- `embedQuery(text)` embeds a situation or a question without storing it.
- `keepOnly(ids)` forgets vectors of pruned memories.

Wrap the embedder in `createCachedEmbedder` (phase 04) so the same text is never embedded twice.

## Retrieval

`scoreMemories(memories, query, options)` ([retrieve.ts](../../src/minds/memory/retrieve.ts)) scales each of the three scores to 0–1 across the villager's memories (min-max; if they are all equal they all become 0), then adds them with weights from `RETRIEVAL_CONFIG.weights` (equal by default). Ties go to the newer memory, then the higher id, so the order never depends on how the list was built. `retrieveMemories(world, npcId, query, k)` returns the top `k` (8 by default). Cost O(M (D + log M)) for M memories with D-dimensional vectors.

Worked example (now is day 2, 10:00, no vectors):

| Memory | When | Importance | Recency | Scaled R | Scaled I | Sum |
|---|---|---|---|---|---|---|
| fresh | now | 2 | 1.00 | 1.00 | 0.00 | 1.00 |
| big | day 1, 00:00 | 10 | 0.84 | 0.00 | 1.00 | 1.00 |
| middle | day 2, 00:00 | 3 | 0.95 | 0.69 | 0.13 | 0.82 |

"fresh" and "big" tie, and "fresh" wins as the newer one.

## Recall for a decision

`recall(world, npcId, perception, names, options)` ([recall.ts](../../src/minds/memory/recall.ts)) is step 2 of the decision loop:

1. No memories means no work and no embedding.
2. With a vector store, missing vectors are embedded, and the situation is embedded as the query. The query text comes from `recallQueryText`: place, people, things, what they carry, what they heard and their current intent, in names only ("At The Chapel. With Tom. Seeing Candle, Prayer Book, Reliquary. Carrying Chapel Key. Trying to: light the candles.").
3. If embedding fails, a warning is logged and recall ranks by recency and importance alone. A decision is never blocked on it.

`decide` calls it and passes the result to the prompt. `runMindStep` takes `memory: { vectors, k }` and hands it on.

Note on replay: embeddings are not in the call log, so an exact replay needs the same embedder. The mock embedder is deterministic, so tests replay exactly.

## The memory block

`memoryBlock(memories, now)` ([memories.ts](../../src/minds/prompts/blocks/memories.ts)) lists them oldest first, with times in words (`relativeTime`): "just now" (30 minutes or less), "this morning", "at midday today", "tonight", "last night" (also for today's small hours), "yesterday evening", then "2 days ago" and so on. A merged run ends with "(4 times)".

```
## What you remember
- 2 days ago: Tom is hiding something about the relic.
- Yesterday evening: The newcomer said to you: "Who keeps the keys?"
- This morning: Tom waited 20 minutes, fishing. (4 times)
```

It sits after the goals and before "What is around you", and it is the first block dropped when a prompt is over budget. Adding it made the prompt `decision@2`.

## The model scores some memories

The heuristic can't judge what a conversation meant or how big a belief is, so conversation and reflection memories are scored by the model too ([importance.ts](../../src/minds/memory/importance.ts)):

- `memoriesToScore(world, npcId)` is up to 10 of a villager's unscored conversation and reflection memories, oldest first.
- `scoreImportance` asks once, at `background` priority, with the `importance@1` prompt: one line on who the villager is, the memories numbered, and the scale (1 everyday, 5 worth telling a friend, 10 life-changing). The reply is `{ "importance": [9, 2, 4] }`. The wrong number of scores counts as invalid output.
- `applyImportanceScores` writes the scores and marks each memory `scoredBy: "model"` so it is never scored twice.
- `runImportanceScoring` does one batch for each villager in id order. A failure is logged and the memories keep their old score until next time.

None of this ever holds up a decision. It runs inside `runBackgroundWork` ([03](03-reflection.md)).

## Inspector observation

`decide` optionally reports the recalled records through `onMemories` after fitting the prompt budget. If fitting dropped the memories block it reports an empty list. The graphical worker stores this transient observation for the Mind Inspector, without retrieving again, changing world state or changing the prompt.
