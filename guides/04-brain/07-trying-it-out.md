# Trying It Out (and Setting Up Ollama)

Covers: specs 071–073 (the skills), 078, 091 (the two check scripts), 092b (Ollama on demand). Files: [tools/with-ollama.ts](../../tools/with-ollama.ts), [tools/ollama-stop.ts](../../tools/ollama-stop.ts), [tools/brain-ping.ts](../../tools/brain-ping.ts), [tools/embed-ping.ts](../../tools/embed-ping.ts), [tools/brain/ping.ts](../../tools/brain/ping.ts), [.env.example](../../.env.example), and the skills in [.claude/skills/](../../.claude/skills). Last updated: 2026-10-11.

## Without Ollama: the tests

Everything in this phase is covered by tests that need no model:

```
npm test                     # everything
npx vitest run src/brain     # just the brain
```

The tests use a scripted mock brain, a stubbed `fetch`, and a pretend Ollama server on this computer. Good places to read them: [adapter-base.test.ts](../../src/brain/adapter-base.test.ts) (retry and timeouts), [queue.test.ts](../../src/brain/queue.test.ts) (ordering), and [replay-world.test.ts](../../tools/brain/replay-world.test.ts) (a whole world reproduced from a log).

## With Ollama: the two check scripts

Both scripts were run against a real model on the development machine (`qwen2.5:1.5b` and `nomic-embed-text`) and worked. What has *not* been measured is how well a model that small writes villager decisions; that comes with the later phases.

### Ollama only runs while you use it

Nothing in this project installs Ollama as a background service or login item. Instead, `brain:ping`, `embed:ping`, and `viewer:ollama` go through a small wrapper ([tools/with-ollama.ts](../../tools/with-ollama.ts), logic in [tools/brain/ollama-process.ts](../../tools/brain/ollama-process.ts)) that:

1. Checks whether Ollama already answers at `OLLAMA_URL`. If it does, it uses that one and **leaves it running** when done.
2. Otherwise starts `ollama serve` itself (on this machine only, `127.0.0.1`), waits until it answers, and runs your command.
3. When the command ends, however it ends (finished, failed, Ctrl-C, terminal closed), stops the Ollama it started.

So `npm run viewer:ollama` runs the viewer with Ollama beside it, and closing the viewer closes Ollama. (The viewer does not talk to the model yet; later phases will use it.) The server's own output goes to `runs/ollama-serve.log`.

One gap: if something force-kills the wrapper (`kill -9`), it cannot clean up and Ollama stays running. `npm run ollama:stop` ends any `ollama serve` on the machine. Likewise, anything you start by hand (`ollama serve`, `ollama run`) keeps running until you stop it.

### One-time setup

1. Install the command-line program, not the desktop app (the app starts itself at login): `brew install ollama`. About 260 MB.
2. Pull a small chat model and an embedding model. Both together are about 1.3 GB:

```
ollama serve &              # only needed for the pulls
ollama pull qwen2.5:1.5b    # 986 MB
ollama pull nomic-embed-text # 274 MB
npm run ollama:stop         # stop it again
```

   Any 3–8 billion parameter instruct model gives better decisions, and `qwen2.5:1.5b` was chosen purely because it is small. Which model is best is an open question in [the tracker](../../context/progress-tracker.md).
3. Copy [.env.example](../../.env.example) to `.env` and fill in:

```
BRAIN_PROVIDER=ollama
OLLAMA_URL=http://localhost:11434
OLLAMA_MODEL=qwen2.5:1.5b
EMBED_MODEL=nomic-embed-text
```

The scripts pass `--env-file-if-exists=.env`, so no other setup is needed. (A harmless "`.env not found`" line is printed if the file is missing.)

**Switching to a bigger model later:** `ollama pull <name>` and change `OLLAMA_MODEL`. Nothing else changes. `ollama rm <name>` frees the space of one you no longer want. Changing `EMBED_MODEL` is different: vectors from different embedding models can't be compared, so anything already embedded must be redone.

### `npm run brain:ping`

Loads the model, runs the health check, then asks Mara (a baker) for a greeting as structured JSON. A healthy run looks like this (numbers will differ):

```
[ollama] Ollama started. It stops when this command ends.
Model qwen2.5:1.5b at http://localhost:11434. Warming up (the first call can take a while)…
Health check ok: qwen2.5:1.5b answered in 295 ms
Reply (valid JSON, first try): {"greeting":"Good morning! Fresh loaves are out.","mood":"cheerful"}
Took 780 ms, 58 prompt + 21 reply tokens.
Every call is logged to runs/ping-2026-10-10T05-48-12-170Z/calls.jsonl
[ollama] Ollama stopped.
```

Open that `calls.jsonl` to see exactly what was sent and received ([the log format](04-queue-and-logs.md)). If something is wrong the script says what to try:

| It says | Meaning and fix |
|---|---|
| `BRAIN_PROVIDER is "mock"` | Set `BRAIN_PROVIDER=ollama` in `.env` |
| `OLLAMA_MODEL is not set` | Put the model name in `.env` |
| `network: could not reach the model server` | Ollama isn't running (the wrapper normally starts it; see `runs/ollama-serve.log`), or `OLLAMA_URL` is wrong |
| `Could not start Ollama: … Is Ollama installed?` | `brew install ollama` |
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
Cosine similarity: 0.5488  (1 = same meaning, 0 = unrelated)
```

Try a related pair and an unrelated pair: the related pair should score clearly higher. (With the pretend server on this computer the printed number only proves the plumbing, because its vectors are the hash-based mock ones.)

## The skills

Three Claude Code skills were written for this phase so that future sessions work with models the same way: [`ollama`](../../.claude/skills/ollama/SKILL.md) (setup, `keep_alive`, concurrency, CORS, a symptom table), [`openai-compatible-api`](../../.claude/skills/openai-compatible-api/SKILL.md) (the one client and how servers differ), and [`structured-output`](../../.claude/skills/structured-output/SKILL.md) (how to design schemas small models can follow). They explain the *why*; this guide set explains the *code*.
