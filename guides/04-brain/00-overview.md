# Brain: Overview

Covers: specs 071–092 (the whole `04-brain` phase). Last updated: 2026-10-10.

## In one paragraph

The **brain** is how the game talks to a language model. Everything else in the game (later, the villagers' minds) asks one question in one way: *"here is some context and the shape I want the answer in; please think."* The brain takes care of everything that makes that hard in practice: which model server to talk to, waiting your turn, giving up when a model is too slow, checking that the reply really has the shape you asked for, asking once more when it doesn't, and writing down every exchange so a run can be inspected or replayed. Nothing in this phase decides *what* a villager does; it only delivers answers safely.

Think of it as a **switchboard operator** between the game and the model. The game hands over a question and says how urgent it is. The operator puts it in line (the player's questions go first), makes the call, listens to the answer, makes sure it makes sense (asking again once if it doesn't), notes the call in a logbook, and hands back either a good answer or a clear explanation of why there isn't one. The game never has to know which phone line (Ollama, a test double, an old recording) was used.

## Why it is built this way

Three rules from [the architecture](../../context/architecture-context.md) shape all of it:

- **Model output never changes the world directly** (invariant 2). The brain only returns *validated data*. Code elsewhere decides what to do with it.
- **Every reply is checked, and bad output is never a crash** (invariant 3). Small local models often get the format wrong; the brain checks every reply and returns an error value when it can't be fixed.
- **The game never waits on a model** (invariant 4). Every call has a time limit and can be cancelled; a slow or failed call is just an error the caller handles by letting the villager idle.

## The picture

```
 the game / villager minds
        │   brain.think({ purpose, system, messages, schema, priority })
        ▼
 ┌─ queue ──────────── orders by priority, one at a time, keeps statistics        [04]
 │   ┌─ call log ───── writes one record per call                                  [04]
 │   │   ┌─ adapter ── Ollama  |  mock (tests)  |  replay (an old run)             [02, 03]
 │   │   │     ├─ turns the schema into JSON Schema for the model                  [02]
 │   │   │     ├─ one HTTP request, with a timeout and a cancel switch             [02]
 │   │   │     ├─ finds and checks the JSON in the reply                           [02]
 │   │   │     └─ one retry if it is wrong                                         [02]
 ▼   ▼   ▼
 a validated answer, or a typed error
```

The bracketed numbers are the guide files that explain each layer. `createBrain` builds this whole stack from the settings in `.env` ([starting up](05-starting-up.md)).

## What is built

| Specs | What | Guide |
|---|---|---|
| 071–073 | Three Claude Code skills (`ollama`, `openai-compatible-api`, `structured-output`) so future sessions work with models the same way | [07](07-trying-it-out.md) |
| 074 | The `Brain` contract and its types, and the typed errors | [01](01-the-brain-contract.md) |
| 075 | The mock brain (scripted answers for tests) | [03](03-mock-and-replay.md) |
| 076, 077 | The HTTP client and the schema-to-JSON-Schema conversion | [02](02-asking-a-model.md) |
| 078 | The Ollama adapter and `npm run brain:ping` | [02](02-asking-a-model.md), [07](07-trying-it-out.md) |
| 079, 080, 081 | Checking the reply, one retry, timeouts | [02](02-asking-a-model.md) |
| 082, 083 | The priority queue and its statistics | [04](04-queue-and-logs.md) |
| 084, 085 | The call log and the replay brain | [04](04-queue-and-logs.md), [03](03-mock-and-replay.md) |
| 086, 087, 088, 089 | The factory, the health check, warm-up, and token budgeting | [05](05-starting-up.md) |
| 090, 091, 092 | Embeddings: the interface, the Ollama embedder, and the cache | [06](06-embeddings.md) |

## What is *not* built

- **Nothing asks the brain anything real yet.** The prompts, the decision format, and the mind loop are the next phases (`05-npc-decisions` onwards). Until then the only callers are tests, `npm run brain:ping`, and a throwaway "toy mind" used to test replay.
- **No cloud provider** (`BRAIN_PROVIDER=cloud` says so and stops), no llama.cpp or WebLLM adapters, and no streaming of replies.
- **Only the two check scripts have run against a real model** (`qwen2.5:1.5b` and `nomic-embed-text`): both work. Everything else was tested with a stubbed `fetch` and a small fake server on this computer. Ollama itself runs only while a wrapped command does, and stops with it: see [trying it out](07-trying-it-out.md).

## The files

All in [src/brain/](../../src/brain), each with a `.test.ts` beside it. Tools are in [tools/brain/](../../tools/brain) and [tools/](../../tools).

| File | Job | Guide |
|---|---|---|
| [types.ts](../../src/brain/types.ts) | `Brain`, `ThinkRequest`, `ThinkResult`, `Priority`, `ChatMessage`, `TokenCounts` | [01](01-the-brain-contract.md) |
| [errors.ts](../../src/brain/errors.ts) | `BrainError`, the closed error kinds, `brainError`, `abortError` | [01](01-the-brain-contract.md) |
| [schema.ts](../../src/brain/schema.ts) | `toJsonSchema` | [02](02-asking-a-model.md) |
| [parse.ts](../../src/brain/parse.ts) | `parseModelOutput` | [02](02-asking-a-model.md) |
| [timeouts.ts](../../src/brain/timeouts.ts) | `resolveTimeoutMs`, `combineSignals` | [02](02-asking-a-model.md) |
| [http.ts](../../src/brain/http.ts) | `postJson`, `joinUrl`: the only place HTTP requests to a model are sent | [02](02-asking-a-model.md) |
| [openai-compatible-client.ts](../../src/brain/openai-compatible-client.ts) | `chatCompletion` | [02](02-asking-a-model.md) |
| [adapter-base.ts](../../src/brain/adapter-base.ts) | `createAdapterBrain`: schema, timeout, parse, retry once | [02](02-asking-a-model.md) |
| [adapters/ollama.ts](../../src/brain/adapters/ollama.ts) | `createOllamaBrain`, `warmUp` | [02](02-asking-a-model.md), [05](05-starting-up.md) |
| [adapters/mock.ts](../../src/brain/adapters/mock.ts) | `createMockBrain`, `mockRaw`, `mockFailure` | [03](03-mock-and-replay.md) |
| [adapters/replay.ts](../../src/brain/adapters/replay.ts) | `createReplayBrain` | [03](03-mock-and-replay.md) |
| [queue.ts](../../src/brain/queue.ts) | `createBrainQueue`, `createQueuedBrain`, `stats()` | [04](04-queue-and-logs.md) |
| [call-log.ts](../../src/brain/call-log.ts) | `CallLogEntry`, the memory log, `withCallLog`, `parseCallLog` | [04](04-queue-and-logs.md) |
| [call-log-file.ts](../../src/brain/call-log-file.ts) | `createFileCallLog`, `readCallLogFile` (Node only) | [04](04-queue-and-logs.md) |
| [factory.ts](../../src/brain/factory.ts) | `createBrain` | [05](05-starting-up.md) |
| [health.ts](../../src/brain/health.ts), [warmup.ts](../../src/brain/warmup.ts) | `checkBrainHealth`, `warmUpBrain` | [05](05-starting-up.md) |
| [tokens.ts](../../src/brain/tokens.ts) | `estimateTokens`, `fitToBudget` | [05](05-starting-up.md) |
| [embeddings/](../../src/brain/embeddings) | `types.ts`, `mock.ts`, `similarity.ts`, `ollama.ts`, `cache.ts` | [06](06-embeddings.md) |
| [fake-ollama.ts](../../src/brain/fake-ollama.ts) | A tiny pretend Ollama for tests (Node only) | [03](03-mock-and-replay.md) |
| [test-support.ts](../../src/brain/test-support.ts) | Helpers for brain tests only | |
| [tools/brain-ping.ts](../../tools/brain-ping.ts), [tools/embed-ping.ts](../../tools/embed-ping.ts), [tools/brain/ping.ts](../../tools/brain/ping.ts) | The two manual check scripts and their logic | [07](07-trying-it-out.md) |
| [tools/brain/toy-mind.ts](../../tools/brain/toy-mind.ts) | A throwaway stand-in for the minds phase | [03](03-mock-and-replay.md) |
| [src/shared/hash.ts](../../src/shared/hash.ts) | `hashNumber`, `hashText` (used by the mock embedder and the embedding cache) | [06](06-embeddings.md) |

## A few words you will meet

| Word | Meaning |
|---|---|
| **Brain** | The one interface for asking a model something. `think` is its only method |
| **Adapter** | The part that knows one kind of model backend: Ollama, the mock, a replay |
| **Schema** | A Zod description of the shape of the answer wanted. It is also sent to the model (as **JSON Schema**) so the model can be steered towards it |
| **Structured output** | Asking a model to reply in a fixed JSON shape instead of free text |
| **Priority** | How urgent a call is: `player`, `near`, `far`, `background` |
| **Call log** | A record of every model call (what was asked, what came back, how long it took) |
| **Replay** | Feeding the answers from an old call log back in, so a run can be reproduced |
| **Token** | A piece of text a model reads or writes (roughly 4 characters). Models have limits on how many fit |
| **Embedding** | A list of numbers that stands for the meaning of a text; similar texts get similar lists |
| **`keep_alive`** | How long Ollama keeps a model loaded in memory after a request |
