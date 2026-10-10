# 092b — Ollama On Demand

- **Spec:** [092b-ollama-on-demand.md](../feature-specs/04-brain/092b-ollama-on-demand.md)
- **Status:** ✅ Done
- **Date:** 2026-10-11

## What was done

- Installed the Ollama command-line program with Homebrew (`brew install ollama`: about 260 MB with its `mlx` dependency). Not the desktop app, and no `brew services` entry, so nothing starts at login.
- Pulled `qwen2.5:1.5b` (986 MB) and `nomic-embed-text` (274 MB). Models are in `~/.ollama` (1.2 GB). Total on disk: about 1.5 GB.
- Created `.env` (git-ignored): `BRAIN_PROVIDER=ollama`, `OLLAMA_MODEL=qwen2.5:1.5b`, `EMBED_MODEL=nomic-embed-text`.
- `tools/brain/ollama-process.ts`: `ensureOllama`, `runWithOllama`, `stopAllOllama`, `isOllamaUp`. A server it starts is bound to `127.0.0.1`, uses `OLLAMA_KEEP_ALIVE=30m` and `OLLAMA_NUM_PARALLEL=1`, and logs to `runs/ollama-serve.log`. Entry points `tools/with-ollama.ts` and `tools/ollama-stop.ts`.
- Scripts: `viewer:ollama` (viewer with Ollama beside it), `ollama:stop`, and `brain:ping` / `embed:ping` now run through the wrapper.

## Verified

- `ollama-process.test.ts` (15 tests, real child processes and real HTTP against a stand-in `ollama serve`): start and stop; an already-running server is used and left running; missing program, early exit, never-ready, remote URL, and invalid URL each give a clear error; the wrapped command's exit code is passed on and the server is stopped after success, failure, and a command that can't run.
- **Real model:** `npm run brain:ping` gave valid JSON on the first try (health check 295 ms; reply in 528 ms), and `npm run embed:ping` returned 768-number vectors with similarity 0.5488 for a related pair. After each, no `ollama serve` was running and port 11434 was closed.
- **Shutdown cases** (a dev server wrapped like the viewer, run in its own process group): Ctrl-C (`SIGINT` to the group), terminal closed (`SIGHUP`), and `SIGTERM` to the top process all left no Ollama running. Both servers were confirmed up before the signal.
- `npm run ollama:stop` stops a hand-started `ollama serve`, and says so when none is running.
- No login item or launch agent for Ollama exists.

## Notes

- **Not covered:** `kill -9` on the wrapper. A hard-killed process can't clean up, so its Ollama would stay running; `npm run ollama:stop` ends it.
- Running the model directly (`ollama run …`, or the Ollama desktop app if it is ever installed) bypasses the wrapper. Ollama started by hand keeps running until it is stopped by hand.
- `qwen2.5:1.5b` was picked for size, not because it is the best. Whether it can follow the decision format is not yet measured (the minds have never run on a real model). The dev-model question in the tracker stays open.
- The 088 check (the first real decision is not the slowest call) still needs the harness.
