# Starting Up: Factory, Health, Warm-Up, Token Budget

Covers: specs 086, 087, 088, 089. Files: [factory.ts](../../src/brain/factory.ts), [health.ts](../../src/brain/health.ts), [warmup.ts](../../src/brain/warmup.ts), [adapters/ollama.ts](../../src/brain/adapters/ollama.ts) (`warmUp`), [tokens.ts](../../src/brain/tokens.ts). Tests beside each. Last updated: 2026-10-25.

## The factory: one place that builds "the brain" (spec 086)

```ts
const brain = createBrain(loadEnv(), { runId, logger, callLog });
```

`createBrain` reads the settings and builds the whole stack from [the overview picture](00-overview.md): the adapter for `BRAIN_PROVIDER`, wrapped in the call log, wrapped in the queue.

| `BRAIN_PROVIDER` | What you get | Needs |
|---|---|---|
| `mock` *(default)* | No network. Answers only the health check; everything else is a `config` error | nothing |
| `ollama` | The Ollama adapter at `OLLAMA_URL` using `OLLAMA_MODEL` | `OLLAMA_MODEL` set |
| `replay` | The replay brain over a log you pass in (`replayEntries`) | a log |
| `cloud` | Not built yet: stops with a clear message | |

Mistakes in these settings **throw a clear error at startup** ("BRAIN_PROVIDER=ollama needs OLLAMA_MODEL to be set"). That is deliberate: it's a setup bug, found at once, not an expected failure like a slow model.

What comes back (`ConfiguredBrain`) is a normal `Brain` plus: `provider`, `model`, `stats()` (the queue's), `run()` (to put other work in the same queue), and, for Ollama only, `warmUp()`.

Options: `callLog` (default: in memory; Node tools pass a file log), `timeoutsMs` (per priority), `maxConcurrent` (option overrides the active provider environment limit; default one), `logger`, and for tests `fetch` and `now`.

The settings come from `.env` (copy [.env.example](../../.env.example)); browser builds read the same names with a `VITE_` prefix. They are only read through `loadEnv()`.

## The health check (spec 087)

*"Does the model work, before the game starts?"* `checkBrainHealth(brain)` sends a tiny request (purpose `health`, schema `{ ok: boolean }`, at most 16 tokens, temperature 0, `player` priority so a busy queue doesn't delay it) and returns:

- `{ ok: true, model, latencyMs }`, or
- `{ ok: false, model: null, latencyMs, error }`.

It never throws. `describeHealth(health)` turns it into one line such as `ok: llama3.2 answered in 412 ms` or `failed: network: could not reach the model server: fetch failed`.

## Warm-up (spec 088)

A local model sits on disk until the first request, then takes seconds to load. If that first request is a villager's decision, the first decision is the slowest. Warm-up moves the cost to startup.

For Ollama, `warmUp()` posts the model name and a long `keep_alive` (30 minutes) to Ollama's own `/api/generate` endpoint with **no prompt**, which just loads the model. It has its own timeout of 120 seconds (loading is slower than a normal call). It uses Ollama's native endpoint because the OpenAI-style `/v1` endpoint has no `keep_alive` field.

`warmUpBrain(brain)` is the startup call: warm up first if the brain can, then run the health check. For a brain that can't warm up (the mock) the health check *is* the warm-up, since its first request is what loads a real model.

**One catch:** a later `/v1` request resets Ollama's timer to its default of 5 minutes. For a long play session, also set `OLLAMA_KEEP_ALIVE=30m` where Ollama runs (the `ollama` skill says so). The owned server sets that environment value. Spec 350 also invokes warm-up from the worker before health checks; a regression holds warm-up while worker steps continue. The retained [repeat benchmark](../28-performance/00-overview.md#reusing-a-character-prefix) excludes model loading and records actual reply latency without claiming a guaranteed first-decision speedup.

## Token budget (spec 089)

Models have a context window: only so many tokens fit in a prompt. Nothing sends big prompts yet, but the prompt builders will need to trim.

- `estimateTokens(text)` is characters ÷ 4, rounded up. A rough guess is fine for budgeting, and there is no tokenizer dependency.
- `fitToBudget(blocks, budget)` takes named blocks of prompt text, each with a priority (higher = more important). While the total is over budget, it **drops the lowest-priority block**; among equal priorities, the later one goes first. Whole blocks only. It returns what was kept (in the original order), the names dropped (in order), and the token total.

```
rules (10 tokens, priority 10)   memories (20, priority 3)   perception (10, priority 8)   goals (10, priority 5)
budget 35 → drops "memories"           budget 20 → drops "memories", then "goals"
```

It sorts once (O(B log B) for B blocks). Nothing calls it yet; the prompt builders in the next phase will.

Provider-specific concurrency and matching local-server settings are documented in the [performance guide](../28-performance/00-overview.md#explicit-parallel-capacity). The harness intentionally remains serial for replay.

`npm run bench:models -- --models installed-a,installed-b` now sends twenty fixed normal decision contexts to each installed local model. It reports request latency, schema validity after the normal retry and first-attempt validity, with raw logs retained. It makes no quality score; see [the measured table](../28-performance/00-overview.md#twenty-fixed-decisions-per-model).
