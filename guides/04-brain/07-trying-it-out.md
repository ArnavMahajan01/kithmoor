# Trying It Out (and Setting Up Ollama)

Covers: specs 071–073 (the skills), 078, 091 (the two check scripts). Files: [tools/brain-ping.ts](../../tools/brain-ping.ts), [tools/embed-ping.ts](../../tools/embed-ping.ts), [tools/brain/ping.ts](../../tools/brain/ping.ts), [.env.example](../../.env.example), and the skills in [.claude/skills/](../../.claude/skills). Last updated: 2026-10-10.

## Without Ollama: the tests

Everything in this phase is covered by tests that need no model:

```
npm test                     # everything
npx vitest run src/brain     # just the brain
```

The tests use a scripted mock brain, a stubbed `fetch`, and a pretend Ollama server on this computer. Good places to read them: [adapter-base.test.ts](../../src/brain/adapter-base.test.ts) (retry and timeouts), [queue.test.ts](../../src/brain/queue.test.ts) (ordering), and [replay-world.test.ts](../../tools/brain/replay-world.test.ts) (a whole world reproduced from a log).

## With Ollama: the two check scripts

**These have not been run against a real Ollama yet.** They are the first thing to try.

### One-time setup

1. Install Ollama from its website and make sure it is running (on macOS the app starts the server; otherwise run `ollama serve`).
2. Pull a chat model of 3–8 billion parameters, for example `ollama pull llama3.2` (which model is best is an open question in [the tracker](../../context/progress-tracker.md); this is only a way to start) and an embedding model: `ollama pull nomic-embed-text`.
3. Copy [.env.example](../../.env.example) to `.env` and fill in:

```
BRAIN_PROVIDER=ollama
OLLAMA_URL=http://localhost:11434
OLLAMA_MODEL=llama3.2
EMBED_MODEL=nomic-embed-text
```

The scripts pass `--env-file-if-exists=.env`, so no other setup is needed. (A harmless "`.env not found`" line is printed if the file is missing.)

### `npm run brain:ping`

Loads the model, runs the health check, then asks Mara (a baker) for a greeting as structured JSON. A healthy run looks like this (numbers will differ):

```
Model llama3.2 at http://localhost:11434. Warming up (the first call can take a while)…
Health check ok: llama3.2 answered in 412 ms
Reply (valid JSON, first try): {"greeting":"Good morning! Fresh loaves are out.","mood":"cheerful"}
Took 780 ms, 58 prompt + 21 reply tokens.
Every call is logged to runs/ping-2026-10-10T05-48-12-170Z/calls.jsonl
```

Open that `calls.jsonl` to see exactly what was sent and received ([the log format](04-queue-and-logs.md)). If something is wrong the script says what to try:

| It says | Meaning and fix |
|---|---|
| `BRAIN_PROVIDER is "mock"` | Set `BRAIN_PROVIDER=ollama` in `.env` |
| `OLLAMA_MODEL is not set` | Put the model name in `.env` |
| `network: could not reach the model server` | Ollama isn't running, or `OLLAMA_URL` is wrong |
| `http: … answered 404` | The model isn't pulled: `ollama pull <model>` |
| `timeout` | The model took over 20 seconds: it was loading, or it is too big for this machine |
| `invalid_output` (and "The model said: …") | The model couldn't produce the format even after a retry; try another model, ideally not a "thinking" one |

### `npm run embed:ping`

Embeds two sentences and prints how similar they are:

```
npm run embed:ping
npm run embed:ping -- --a "Mara baked bread" --b "Tom went fishing"
```

(numbers will differ)

```
Embedding two sentences with nomic-embed-text at http://localhost:11434…
Vectors have 768 numbers each.
Cosine similarity: 0.7312  (1 = same meaning, 0 = unrelated)
```

Try a related pair and an unrelated pair: the related pair should score clearly higher. (With the pretend server on this computer the printed number only proves the plumbing, because its vectors are the hash-based mock ones.)

## The skills

Three Claude Code skills were written for this phase so that future sessions work with models the same way: [`ollama`](../../.claude/skills/ollama/SKILL.md) (setup, `keep_alive`, concurrency, CORS, a symptom table), [`openai-compatible-api`](../../.claude/skills/openai-compatible-api/SKILL.md) (the one client and how servers differ), and [`structured-output`](../../.claude/skills/structured-output/SKILL.md) (how to design schemas small models can follow). They explain the *why*; this guide set explains the *code*.
