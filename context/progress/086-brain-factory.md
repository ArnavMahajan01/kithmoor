# 086 — Brain Factory

- **Spec:** [086-brain-factory.md](../feature-specs/04-brain/086-brain-factory.md)
- **Status:** ✅ Done
- **Date:** 2026-10-10

## What was done

- `src/brain/factory.ts`: `createBrain(env, { runId, logger?, callLog?, replayEntries?, timeoutsMs?, maxConcurrent?, fetch?, now? })` builds the configured brain: the adapter for `BRAIN_PROVIDER` (`mock`, `replay`, `ollama`), wrapped in the call log, wrapped in the queue (so call numbers follow the order the model really saw). The result is a `Brain` that also has `provider`, `model`, `stats()`, `run()` (to share the queue) and, for Ollama, `warmUp`.
- Configuration mistakes throw a clear error at startup: `ollama` without `OLLAMA_MODEL`, `replay` without entries, `cloud` (not built yet), or an unknown provider (the message lists what is allowed).
- `BRAIN_PROVIDER=mock` needs no network and answers only the health check; scripted tests build their own mock.

## Verified

- `factory.test.ts` (14 tests): the mock works with no network, logging with the run id, queue stats, Ollama uses `OLLAMA_URL` and `OLLAMA_MODEL`, timeouts pass through, replay serves a logged health check, and each error message.
- `npm run check` passes.

## Notes

- The call log defaults to the in-memory one; a Node tool passes `createFileCallLog(runId)`.
- No env variable was added for the replay file: the harness will take a path on its command line and pass the entries in.
