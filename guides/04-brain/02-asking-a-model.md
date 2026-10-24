# Asking a Model

Covers: specs 076, 077, 078, 079, 080, 081. Files: [schema.ts](../../src/brain/schema.ts), [parse.ts](../../src/brain/parse.ts), [timeouts.ts](../../src/brain/timeouts.ts), [http.ts](../../src/brain/http.ts), [openai-compatible-client.ts](../../src/brain/openai-compatible-client.ts), [adapter-base.ts](../../src/brain/adapter-base.ts), [adapters/ollama.ts](../../src/brain/adapters/ollama.ts). Tests beside each. Last updated: 2026-10-24.

## What it is for

This is what happens inside one `think` call, from the question to a checked answer. The pieces are small and each does one job.

## One call, step by step

Say Mara's mind asks for a decision, using a schema `{ thought, intent, plan }`:

1. **Cancelled already?** If the caller's signal is already aborted, return `aborted` without calling anything.
2. **Make the schema model-friendly** (`toJsonSchema`). The Zod schema becomes JSON Schema, a standard description of JSON that model servers understand. It is built once per schema and cached.
3. **Build the messages.** The `system` text becomes the first message, then the conversation.
4. **Ask the model** (`Completer`, here the Ollama one): one HTTP request, with a timeout and the caller's cancel switch.
5. **Check the reply** (`parseModelOutput`). Find the JSON in the text and validate it with the original Zod schema.
6. **If it is wrong, ask once more**, showing the model its own bad reply and what was wrong.
7. **Return** the checked value, or a typed error.

Worked example, where the model first answers badly:

| Step | What happens |
|---|---|
| Request | `decision`, priority `near`, system "You are Mara…", user "What now?" |
| Attempt 1 | Ollama answers `Sure! Mara should bake bread.` |
| Check | No `{` in the text → "The reply contains no JSON object." |
| Attempt 2 | Messages are now: system, user, **assistant** "Sure! Mara should bake bread.", **user** "The reply contains no JSON object. Reply with valid JSON only." |
| Reply | `{"thought":"Bread is rising.","intent":"bake","plan":["wait"]}` |
| Result | `ok`, `attempts: 2`, tokens summed over both attempts |

## The pieces

### The schema: `toJsonSchema` (spec 077)

Uses Zod's own `z.toJSONSchema` with options chosen for small local servers: draft-07, describe the *input* side (a field with a default is optional for the model), inline anything used twice, throw on recursion. Then it removes `$schema`, `$id`, `$defs`, `definitions`, and `examples`, and throws if a `$ref` remains. Descriptions, enums, length limits, and `additionalProperties: false` are kept; they help steer the model.

Things JSON Schema cannot express (dates, bigints, sets, maps, `z.custom`) make it throw the first time the schema is used: a mistake in the schema, found early. `.transform` and `.refine` do *not* throw, but the model can't see them, so model schemas should avoid them (the `structured-output` skill says so).

*Why bother?* Servers like Ollama can **constrain** the model's decoding to the schema, so replies are far more likely to be valid. It is a strong hint, not a guarantee, which is why the next step exists anyway.

### Checking the reply: `parseModelOutput` (spec 079)

Small models wrap JSON in code fences, add "Sure! Here you go:", or trail off. It handles that without a repair call:

1. Drop any `<think>…</think>` block (a reasoning model's thinking can contain braces).
2. Start at the **first `{`** and walk forward, tracking nesting and skipping over strings (so a `}` inside `"say": "hi }"` doesn't end it early), until the matching `}`. Everything before and after is ignored.
3. `JSON.parse`, then the schema's `safeParse`.

It returns a `Result<T, string>`. The error is **one short sentence**: "The reply contains no JSON object.", "The reply ends before its JSON object is closed.", "The reply is not valid JSON (…).", or "The JSON does not match the required format: intent: Invalid input: expected string, received number; …" (up to three problems named). It is written so it can go straight back to the model.

### The retry: `createAdapterBrain` (spec 080)

[adapter-base.ts](../../src/brain/adapter-base.ts) is what every real adapter shares. An adapter only supplies a `Completer`: *"given these messages, get me text"*. The base does the rest: schema, timeout, parse, retry, token and latency bookkeeping. That is why the mock behaves exactly like Ollama in tests.

**At most two model calls per `think`**, and the second only when the first reply *parsed badly*. A network error, an HTTP error, a timeout, or a cancel is returned immediately, since asking again right away won't help and the player may be waiting. After two bad replies the result is `invalid_output` with the last text in `raw`.

If the caller doesn't say, the temperature is 0.7 and the reply may be at most 512 tokens (`DEFAULT_TEMPERATURE`, `DEFAULT_MAX_TOKENS`).

The correction message is the problem sentence followed by "Reply with valid JSON only." The bad reply is shown to the model too (as an assistant message, cut at 600 characters) so it can see what is being corrected.

### Timeouts and cancelling (spec 081)

Each model call gets a signal made by `combineSignals(callerSignal, ms)`: `AbortSignal.any([callerSignal, AbortSignal.timeout(ms)])`. Either the caller cancelling or the time running out aborts the call. The limit is **20 seconds by default**, and can be set per priority (`timeoutsMs: { player: 8000 }`).

- The limit applies to **each attempt**, so a retry gets a fresh clock, and time spent waiting in the queue doesn't count.
- When `fetch` rejects, [http.ts](../../src/brain/http.ts) looks at the signal: aborted means `timeout` or `aborted` (decided by the signal's reason), otherwise it is a `network` error.

### The client: `chatCompletion` (spec 076)

One function for anything that speaks the OpenAI chat API: `POST <baseUrl>/chat/completions` with `{ model, messages, temperature?, max_tokens?, response_format? }`. Optional fields are left out when not set. The reply body is checked with a Zod schema too: the text comes from `choices[0].message.content`, token counts from `usage` (zeros if the server doesn't say), and `finish_reason` tells whether the reply was cut off. A body that doesn't look like a chat completion is `bad_response`.

[http.ts](../../src/brain/http.ts) (`postJson`) is the only code that sends these requests. It turns every failure into a `BrainError`: connection trouble → `network`; a non-2xx status → `http` with the status and the start of the body; a non-JSON reply → `bad_response`. It never retries, and `fetch` can be swapped in tests.

### The Ollama adapter: `createOllamaBrain` (spec 078)

Points the client at `<OLLAMA_URL>/v1` with the model from `OLLAMA_MODEL`, and sends the JSON Schema as `response_format: { type: "json_schema", json_schema: { name, strict: true, schema } }` (the name is made from the purpose). Everything else is the adapter base. It also has `warmUp` ([starting up](05-starting-up.md)).

## Cost

All of it is linear in the size of the messages and the reply. The schema conversion is done once per schema (cached in a `WeakMap`). A `think` makes one model call normally, two at most.

## Where to see it

- `npm run brain:ping`, which has been run against a real Ollama ([trying it out](07-trying-it-out.md)).
- The tests: [adapter-base.test.ts](../../src/brain/adapter-base.test.ts) is the clearest tour of retry and timeout behaviour, and [fake-ollama.test.ts](../../src/brain/fake-ollama.test.ts) runs the whole path over real HTTP against a pretend server.


## Dialogue integration (phase 22)

Player replies now also use `chatCompletionStream` and `partialSay`: buffered SSE, provisional speech only, complete-output validation and one retry. The queue and logger retain their existing role. See [dialogue](../22-dialogue/00-overview.md).
