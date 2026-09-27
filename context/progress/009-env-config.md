# 009 — Env Config Loader

- **Spec:** [009-env-config.md](../feature-specs/00-project-setup/009-env-config.md)
- **Status:** ✅ Done
- **Date:** 2026-09-26

## What was done

- Zod 4.6.5; `src/shared/env.ts` with `envSchema`, `parseEnv(raw)` and cached `loadEnv()`.
- Node reads `process.env`; the browser reads `VITE_`-prefixed keys from `import.meta.env`.
- Defaults: `BRAIN_PROVIDER=mock`, `OLLAMA_URL=http://localhost:11434`, `LOG_LEVEL=info`; `OLLAMA_MODEL`, `EMBED_MODEL`, `CLOUD_PROXY_URL` optional with no default.
- Blank values count as missing; invalid values throw one error listing every bad key.
- `.env.example` added.

## Verified

- `env.test.ts` passes.
- The production bundle inlines `import.meta.env` correctly.

## Notes

- The dev model is still an open question (see the tracker).
