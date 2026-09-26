# 009 — Env Config Loader

Parse environment variables once, with Zod, for both Node tools and the browser.

## Implementation

1. Install `zod`.

2. Create `src/shared/env.ts` with a Zod schema for: `BRAIN_PROVIDER` (`mock|replay|ollama|cloud`), `OLLAMA_URL`, `OLLAMA_MODEL`, `EMBED_MODEL`, `CLOUD_PROXY_URL`, `LOG_LEVEL`.

3. Read from `import.meta.env` (prefix `VITE_`) in the browser and `process.env` in Node, behind one `loadEnv()` function.

4. Add `.env.example` with safe defaults (`BRAIN_PROVIDER=mock`, `OLLAMA_URL=http://localhost:11434`).

## Scope Limits

- no secrets in `.env.example`
- don't read env anywhere else

## Check When Done

- invalid values produce a readable error listing the bad keys
- defaults apply when a key is missing
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
