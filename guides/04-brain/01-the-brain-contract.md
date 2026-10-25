# The Brain Contract

Covers: spec 074. Files: [types.ts](../../src/brain/types.ts), [errors.ts](../../src/brain/errors.ts), [index.ts](../../src/brain/index.ts). Tests: [index.test.ts](../../src/brain/index.test.ts), [errors.test.ts](../../src/brain/errors.test.ts). Last updated: 2026-10-10.

## What it is for

One agreed shape for "ask a model something", so the rest of the game never depends on *which* model, server, or test double answers. Everything else in this phase is an implementation of this contract or a wrapper around it.

```ts
interface Brain {
  think<T>(request: ThinkRequest<T>): Promise<ThinkResult<T>>;
}
```

## The request

| Field | Meaning |
|---|---|
| `purpose` | What the call is for (`"decision"`, `"health"`). Used to script mocks, match replays, and label logs |
| `promptVersion` | *(optional)* Which version of the prompt built this; goes in the call log |
| `system` | The standing instructions |
| `messages` | The conversation so far: a list of `{ role, content }` where `role` is `user` or `assistant` (the `system` text above is added in front for you) |
| `schema` | A Zod schema for the answer. `T` is the type it produces |
| `priority` | `player`, `near`, `far`, or `background` (most urgent first) |
| `signal` | *(optional)* An `AbortSignal` to cancel the call |
| `temperature`, `maxTokens` | *(optional)* How adventurous the model may be, and the longest reply allowed (defaults: 0.7 and 512 tokens) |

The schema is the heart of it. The caller says *what shape of answer it wants*, and gets back a value of exactly that type or an error. TypeScript knows the type: `brain.think({ schema: DecisionSchema, … })` returns a `ThinkResult<Decision>`.

## The result

`ThinkResult<T>` is a [`Result`](../02-world-model/11-shared-helpers.md): either an error or a `ThinkSuccess<T>`:

| Field | Meaning |
|---|---|
| `value` | The checked answer, of type `T` |
| `raw` | The model's text for the successful attempt, exactly as received |
| `latencyMs` | Time spent on the model calls (the retry included, time waiting in the queue not) |
| `tokens` | `{ prompt, completion }` summed over attempts; zeros if the server doesn't say |
| `model` | The model that answered |
| `attempts` | 1, or 2 if the first reply was invalid and the retry fixed it |

**`think` never throws and never rejects.** Every failure comes back as a value, so a caller can always write `if (!result.ok) { /* fall back */ }`.

## The errors

A `BrainError` is plain data (`kind`, `message`, and sometimes `status` or `raw`) so it can be logged, saved, and replayed. The kinds are a closed list:

| Kind | Meaning | Retried? |
|---|---|---|
| `network` | The server could not be reached (not running, wrong address) | no |
| `http` | The server answered with an error status (`status` says which: 404 usually means the model isn't pulled) | no |
| `timeout` | No answer in time | no |
| `deferred` | Queue admission allowance used; caller retries later without fallback | no |
| `aborted` | The caller cancelled | no |
| `bad_response` | The server's reply wasn't the shape its API promises | no |
| `invalid_output` | The model's text wasn't valid JSON for the schema, even after the one retry (`raw` has the text) | already was, once |
| `config` | Something is set up wrongly: a schema a model can't take, or the mock has no scripted reply | no |
| `replay_mismatch` | A replayed log doesn't match what the game asked | no |
| `internal` | A bug: something that should not throw did | no |

`abortError(signal)` decides between `timeout` and `aborted` by looking at the signal's *reason*: `AbortSignal.timeout` aborts with a `TimeoutError`, and anything else means the caller cancelled. That is how a single signal can carry both.

## Priority

`PRIORITIES = ["player", "near", "far", "background"]`, most urgent first. A player's dialogue is answered before a villager near the player, who comes before a distant villager, who comes before background work such as reflection. The [queue](04-queue-and-logs.md) is what acts on it.

## Why a `Result` and not exceptions

Model calls fail all the time (the server is off, the model rambles, the player is waiting and cancels). Those are *normal outcomes*, not bugs, so they are values, the same rule the actions use for refusals ([core ideas](../02-world-model/01-core-ideas.md), idea 7). The caller is forced by the types to look at the failure.

`src/brain/index.ts` re-exports everything public. The Node-only file call log and the fake Ollama server are deliberately **not** exported there, so the browser build never pulls in `node:fs` or `node:http`.
