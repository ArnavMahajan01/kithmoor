# Embeddings

Covers: specs 090, 091, 092. Files: [embeddings/types.ts](../../src/brain/embeddings/types.ts), [embeddings/mock.ts](../../src/brain/embeddings/mock.ts), [embeddings/similarity.ts](../../src/brain/embeddings/similarity.ts), [embeddings/ollama.ts](../../src/brain/embeddings/ollama.ts), [embeddings/cache.ts](../../src/brain/embeddings/cache.ts), [src/shared/hash.ts](../../src/shared/hash.ts). Tests beside each. Last updated: 2026-10-12.

## What it is for

Villagers will have many memories, and each decision should recall only the few that matter. To find "the memories most like this situation" the game turns text into **vectors** (lists of numbers) that stand for meaning: texts about similar things get vectors that point in similar directions. This phase builds the tools; the memory phase uses them through the memory vector store ([07-memory](../07-memory/02-recall.md)).

## The interface (spec 090)

```ts
interface Embedder {
  readonly model: string;
  embed(texts: readonly string[], signal?: AbortSignal): Promise<Result<number[][], BrainError>>;
}
```

One vector per text, in the same order, or a [`BrainError`](01-the-brain-contract.md), like every other model call. An empty list gives an empty result with no request. The `model` name matters because **vectors from different models can't be compared**; it is used to keep saved vectors from being mixed up.

### Comparing: `cosineSimilarity`

`cosineSimilarity(a, b)` measures the angle between two vectors: **1** means the same direction (very similar), **0** unrelated, **-1** opposite. It is 0 when either vector has no length, and throws if the lengths differ (vectors from two models, which would be a bug).

### The mock embedder

Tests need vectors that are the same on every run and every machine, with no model. `createMockEmbedder()` uses the **hashing trick**: lowercase the text, split it into words, and let each word choose one of 32 slots and a sign (+1 or -1) from a hash of the word. Add those up and scale the vector to length 1.

Texts that share words land on the same slots, so they score higher than texts that share none:

```
"who baked the bread in the square"  vs  "Mara baked bread in the square"   → fairly high
"who baked the bread in the square"  vs  "Tom dug a ditch by the river"     → much lower
```

It knows nothing about *meaning* (it can't tell "bread" from "loaf"), which is fine for testing retrieval code but not a substitute for a real embedding model. The hash is [hash.ts](../../src/shared/hash.ts): `hashNumber(text)` is a 53-bit number (the cyrb53 algorithm) and `hashText(text)` the same as 14 hex characters. It is not secure; it only has to be stable and well spread.

## The Ollama embedder (spec 091)

`createOllamaEmbedder({ url, model })` calls Ollama's OpenAI-style `POST /v1/embeddings` with `EMBED_MODEL` (for example `nomic-embed-text`).

- **At most 16 texts per request.** Forty texts become three requests (16, 16, 8), sent one after another and stitched back together in order. The first failed batch ends the whole call.
- **Through the queue.** Pass the brain's `run` as `schedule` and every batch waits in the same [queue](04-queue-and-logs.md) as chat calls at `background` priority, so memory work never delays a villager's decision or the player. A batch whose signal aborts while waiting is dropped.
- Each request has a timeout (20 seconds by default) and the reply is checked for the right number of vectors and the right shape (`bad_response` if not).

## The cache (spec 092)

Embedding the same sentence twice is wasted work, so `createCachedEmbedder(embedder)` remembers vectors, keyed by `hashText(text)`.

- `embed` finds which texts are new, asks the real embedder **once** for just those (each distinct text once, even if repeated), and fills in the rest from memory. If everything is known, there is **no request at all**.
- A failed request caches nothing.
- At most 10,000 vectors are kept (the oldest dropped first) so memory can't grow without limit.

### Saving and restoring

`serialize()` returns plain JSON: `{ version: 1, model, vectors: { <hash>: [numbers…] } }`. The keys are hashes, so the text of a villager's thoughts is **not** copied into the save. `restore(data)` checks the data with Zod first and refuses it, changing nothing, if it is malformed or was made by a **different model**. It returns how many vectors were added; ones already cached are kept. Writing the data into a save file is the job of the save system, not this module.
