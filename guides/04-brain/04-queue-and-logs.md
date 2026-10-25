# The Queue and the Call Log

Covers: specs 082, 083, 084. Files: [queue.ts](../../src/brain/queue.ts), [call-log.ts](../../src/brain/call-log.ts), [call-log-file.ts](../../src/brain/call-log-file.ts). Tests: [queue.test.ts](../../src/brain/queue.test.ts), [call-log.test.ts](../../src/brain/call-log.test.ts), [call-log-file.test.ts](../../src/brain/call-log-file.test.ts). Last updated: 2026-10-24.

## The queue: taking turns

A local model usually works on **one request at a time**. With three villagers thinking and the player talking, someone has to wait, and it shouldn't be the player. `createQueuedBrain(brain, { maxConcurrent })` wraps any `Brain` in a line that decides who goes next.

**The order:** priority first (`player`, then `near`, then `far`, then `background`), and within one priority, first come first served. A `player` request that arrives while three `far` requests are waiting is started as soon as the current call finishes, ahead of all three.

```
running: far-1
waiting: far-2, far-3        ← new: player-1 arrives
next up: player-1, far-2, far-3
```

- `maxConcurrent` (default **1**) is how many calls run at once. Keep it at or below what the model server can handle in parallel (Ollama's `OLLAMA_NUM_PARALLEL`, default 1).
- **Cancelling:** if a request's `AbortSignal` aborts while it is still waiting, it is dropped immediately with an `aborted` error and never runs. (If it is already running, the signal reaches the model call itself.)
- A call that throws (which would be a bug) becomes an `internal` error and the queue carries on.

### How it works

There is one first-in-first-out line per priority (four lines). Adding a request and starting the next are constant-time (four lines to look at). Cancelling marks the entry as cancelled and it is skipped when its turn comes, so no searching is needed. The line is trimmed now and then so it doesn't grow forever.

`createBrainQueue` is the general version: its `run(job)` queues *any* model work, not only `think` calls. The embedder uses it to wait in the same line at `background` priority ([embeddings](06-embeddings.md)).

### Statistics (spec 083)

`queue.stats()` answers "how backed up is it?":

| Field | Meaning |
|---|---|
| `queued` | Requests waiting, per priority |
| `inFlight` | Requests running now |
| `averageLatencyMs` | Mean run time of the last 50 finished requests (0 before any finish). Queue waiting isn't included |
| `failures` | Requests that finished with an error, since the queue was created |

The average uses a fixed ring of 50 numbers and a running total, so it costs the same however long the game runs. The counters are updated *before* the caller's promise resolves, so code that awaits a result and then reads `stats()` always sees it counted. (A test caught the first version doing it the other way round.)

## The call log: a logbook of every exchange

`withCallLog(brain, log, { runId })` wraps a brain and records one entry per `think`, preserves the validated value and returns the actual logged call ID on successful results:

| Field | Meaning |
|---|---|
| `callId` | `call:1`, `call:2`, … in the order calls reached the log |
| `runId` | Which run this belongs to |
| `purpose`, `promptVersion`, `priority` | What was asked, with which prompt version, and how urgently |
| `model` | The model that answered (null if none did) |
| `messages` | The system message and conversation, as the caller gave them |
| `raw` | The model's text (the last text, if the output was invalid; null if nothing arrived) |
| `parsed` | The checked answer (null on failure) |
| `error` | The `BrainError`, or null |
| `latencyMs`, `tokens`, `attempts` | How long, how many tokens, and 1 or 2 model calls |

A failed call records zero tokens (a failure doesn't report usage). The entry shape is a Zod schema (`CallLogEntrySchema`), so logs read back from disk are checked too. If writing a log entry ever throws (a full disk), a warning is logged and the call result is still returned: a broken log must never break the game.

### Two places to write to

| Log | Where | Good for |
|---|---|---|
| `createMemoryCallLog(limit = 1000)` | In memory, newest 1000 kept | The browser, tests, the default |
| `createFileCallLog(runId)` | One JSON object per line in `runs/<runId>/calls.jsonl` | Node tools: the harness, `brain:ping` |

The file log creates the folder on first use, appends one line per call, and refuses run ids that could escape the folder (`../x`). `runs/` is ignored by git. `readCallLogFile(path)` and `parseCallLog(text)` read a log back, stopping at the first bad line with its number.

The file version lives in its own file because it uses `node:fs`: the browser build imports the rest of `src/brain` and must not pull that in. For the same reason it isn't exported from `index.ts`.

A line looks like this (shortened):

```json
{"callId":"call:2","runId":"ping-2026-10-10T05-48-12-170Z","purpose":"ping","promptVersion":"ping@1","priority":"player",
 "messages":[{"role":"system","content":"You are Mara…"},{"role":"user","content":"A customer walks in…"}],
 "model":"llama3.2","raw":"{\"greeting\":\"Good morning!\",\"mood\":\"cheerful\"}","parsed":{"greeting":"Good morning!","mood":"cheerful"},
 "error":null,"latencyMs":412.7,"tokens":{"prompt":58,"completion":21},"attempts":1}
```

### Where the log sits in the stack

The factory puts the **log inside the queue** (the queue wraps the log, which wraps the adapter). So call numbers follow the order the model *actually saw* the calls, and `latencyMs` is pure model time. That is the order a [replay](03-mock-and-replay.md) needs.


## Dialogue integration (phase 22)

`thinkStream` forwards the reply display callback through the same queue and call logger. Priority, cancellation, latency and final call records remain shared with ordinary calls. See [dialogue](../22-dialogue/00-overview.md).

Phase 28 connects near/far lanes to named simulation locations. See [nearby priorities](../28-performance/00-overview.md). This prioritizes waiting work without interrupting a running call.

Spec 352 adds an optional synchronous `QueueAdmission` policy. The worker uses its game-hour budget to return `deferred` for nonurgent work before the adapter/log runs. Deferred work does not count as a queue failure or consume a slot; minds retain it for later rather than inventing a fallback. Player/near calls stay exempt. See [the budget guide](../28-performance/00-overview.md#a-game-hour-allowance).
