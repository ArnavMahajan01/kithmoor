# 071 — Skill: Ollama

- **Spec:** [071-skill-ollama.md](../feature-specs/04-brain/071-skill-ollama.md)
- **Status:** ✅ Done
- **Date:** 2026-10-10

## What was done

- `.claude/skills/ollama/SKILL.md`: how to set up Ollama, pick and pull a model, the `/v1` endpoint, structured output with a JSON schema, `keep_alive` and warm-up, `OLLAMA_NUM_PARALLEL`, `OLLAMA_ORIGINS` for browser CORS, the embeddings endpoint, and a symptom → cause table for slow or failing calls. Ends with `## Links`.
- Listed in `.claude/skills/README.md`.
- Looked for an existing skill first (`npx skills find ollama`): nothing relevant came back (cloud-vendor and unrelated skills), so none was kept. Recorded in the skills README.

## Verified

- The skill appears in the session's skill list right after it was created.
- All four `## Links` URLs return 200.
- The claims were checked against the Ollama docs fetched on 2026-10-10: `keep_alive` is documented for `/api/generate` and `/api/chat` only (not among the `/v1` request fields), `OLLAMA_NUM_PARALLEL` defaults to 1, `OLLAMA_MAX_QUEUE` gives a 503, and cross-origin requests are allowed from `127.0.0.1` and `0.0.0.0` unless `OLLAMA_ORIGINS` says more.
- Nothing in it contradicts `code-standards.md` or `architecture-context.md`.

## Notes

- The skill names files that were built later in this phase (`src/brain/adapters/ollama.ts`, `src/brain/schema.ts`, the `brain:ping` and `embed:ping` scripts); all of them exist now.
