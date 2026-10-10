# Brains That Aren't a Model: Mock, Replay, and the Pretend Server

Covers: specs 075, 085, and the test helpers added in 078 and 085. Files: [adapters/mock.ts](../../src/brain/adapters/mock.ts), [adapters/replay.ts](../../src/brain/adapters/replay.ts), [fake-ollama.ts](../../src/brain/fake-ollama.ts), [tools/brain/toy-mind.ts](../../tools/brain/toy-mind.ts). Tests: [mock.test.ts](../../src/brain/adapters/mock.test.ts), [replay.test.ts](../../src/brain/adapters/replay.test.ts), [fake-ollama.test.ts](../../src/brain/fake-ollama.test.ts), [replay-world.test.ts](../../tools/brain/replay-world.test.ts). Last updated: 2026-10-10.

## What it is for

Tests must never call a real model (it is slow, gives different answers every time, and may not even be installed). So there are brains that answer *without* a model, and they all obey the same `Brain` contract, so code that works with them works with Ollama.

## The mock brain (spec 075)

`createMockBrain(source)` answers from a **script**: for each `purpose`, a queue of replies used one per model call.

```ts
const brain = createMockBrain({
  decision: [
    { thought: "Bread is rising.", intent: "bake", plan: ["wait"] }, // first call
    { thought: "Time for lunch.", intent: "eat", plan: [] },          // second call
  ],
});
```

- A reply is an object; it is sent as JSON text, so it goes through exactly the same checking as a real reply.
- `mockRaw("Sure! Here you go")` sends exact text, to test invalid JSON, code fences, and chatter.
- `mockFailure(brainError("timeout", "slow"))` simulates a failed call.
- **Bad then good:** `[mockRaw("oops"), goodReply]` shows the retry working: the first reply fails the check, the second call takes the next reply, and the result has `attempts: 2`.
- When a purpose has no replies left the answer is a `config` error that names the purpose, so a test that asks for more than it scripted fails loudly.
- Instead of a script, a **handler function** can decide each reply from the call: `createMockBrain((call) => …)` (return `undefined` for "no reply").
- `brain.calls` lists every model call made (a retry is a second entry), and `brain.remaining(purpose)` says how many scripted replies are left.

It is built on the [adapter base](02-asking-a-model.md), which is why its replies are validated "like a real adapter". `BRAIN_PROVIDER=mock` uses a handler that answers only the health check, so the game can start offline.

## The replay brain (spec 085)

Every call is written to a [call log](04-queue-and-logs.md). `createReplayBrain(entries)` takes those logged entries and answers a new run from them, in order, without any model.

- **Matched by purpose.** If the game asks for `"decision"` and the next logged call was `"decision"`, it gets the logged reply (parsed again with the new request's schema). If the next logged call was a different purpose, or the log has run out, the answer is a **`replay_mismatch`** error that names both purposes. The log isn't used up by a mismatch. The run has diverged, and guessing would make the rest meaningless.
- A call that **failed** in the original run fails the same way, so the game takes the same fallback.
- Entries are sorted by call number first, so a log written in the order calls *finished* still replays in the order they *started*.
- No partial replays: it always starts at the first entry and moves forward.

Because the simulation is deterministic, *same seed + same model replies = same world* (invariant 1). The mock and the replay give you the second half of that equation.

### The proof: a world reproduced

[replay-world.test.ts](../../tools/brain/replay-world.test.ts) is the check the spec asks for. It runs the **toy mind** on the real starter village for 12 rounds with a scripted mock (35 calls: 6 walks, 14 sayings, 15 waits happen), writes the call log, then runs again from the log with the replay brain, and checks the two final worlds are identical. It does this twice: logging in memory, and logging to a real `calls.jsonl` file that is read back from disk.

The **toy mind** ([toy-mind.ts](../../tools/brain/toy-mind.ts)) is a deliberately tiny stand-in for the real minds: each villager who is due asks the brain "walk, say something, or wait?" using the real perception text, and the answer becomes one real action through `performAction`. It's throwaway: the real minds replace it in a later phase. A brain *failure* is not fatal there either: that villager simply does nothing this round.

## The pretend Ollama server

[fake-ollama.ts](../../src/brain/fake-ollama.ts) starts a small server on this computer (a random free port) that answers the three Ollama requests the project uses: chat (it builds a reply from the JSON Schema it is sent: first enum value, `"text"`, `1`, `true`, `[]`), embeddings (the mock embedder's vectors), and model loading. It can be told to be slow or to fail.

It exists so that **the real `fetch`, real timeouts, and real cancelling are tested over real HTTP** without needing Ollama, and so the check scripts can be tried before Ollama is installed. It is *not* a model and proves nothing about a model's behaviour. It lives in `src/brain` for convenience but isn't exported from `index.ts`, so the game never includes it.
