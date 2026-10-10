# 078 — Ollama Adapter

- **Spec:** [078-ollama-adapter.md](../feature-specs/04-brain/078-ollama-adapter.md)
- **Status:** 🟡 Built, needs your Ollama check
- **Date:** 2026-10-10

## What was done

- `src/brain/adapters/ollama.ts`: `createOllamaBrain({ url, model, ... })` builds a `Brain` on the adapter base. It calls the OpenAI-compatible client at `<OLLAMA_URL>/v1` and sends the JSON Schema as `response_format` (`json_schema`, `strict`). It also has `warmUp` (see 088).
- `tools/brain-ping.ts` (run with `npm run brain:ping`) is the manual script: it warms up, runs the health check, asks Mara for a greeting as structured JSON, and prints the reply, latency, tokens, and where the call log is. The logic is in `tools/brain/ping.ts` so it can be tested; failures print a hint (is Ollama running? did you `ollama pull`?).
- `src/brain/fake-ollama.ts`: a tiny local stand-in for Ollama (chat, embeddings, model load) used by tests and for trying the scripts without Ollama. Not exported from the index.
- The model name comes from `OLLAMA_MODEL` (read by `loadEnv`).

## Verified

- `ollama.test.ts` (12 tests) with a stubbed `fetch`: request URL and body, schema name, retry, http/network/timeout failures, cancelling, warm-up.
- `fake-ollama.test.ts` and `tools/brain/ping.test.ts` run the adapter and the script over real HTTP against the fake server; I also ran `npm run brain:ping` itself against it: health check ok, a valid JSON reply on the first try, and a call log file written.
- `npm run check` passes.

## Notes

- **Not yet checked against a real Ollama**: it is not installed on this machine. The spec's check is "a manual script gets a valid JSON reply from a local Ollama". To finish it: install Ollama, `ollama pull <a 3–8B instruct model>`, copy `.env.example` to `.env`, set `BRAIN_PROVIDER=ollama` and `OLLAMA_MODEL`, then run `npm run brain:ping`.
- Which model to use is still the open question in the tracker.
