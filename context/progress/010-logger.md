# 010 — Logger Utility

- **Spec:** [010-logger.md](../feature-specs/00-project-setup/010-logger.md)
- **Status:** ✅ Done
- **Date:** 2026-09-26

## What was done

- `src/shared/logger.ts` `createLogger(scope, { level?, sink? })`; level defaults to `LOG_LEVEL`; lines prefixed `[scope]`.
- `no-console` is an error everywhere except `src/shared/logger.ts` and `tools/**`.
- `src/main.ts` logs the boot message through the logger.

## Verified

- `logger.test.ts` covers level filtering.
- A stray `console.log` in `src/sim` fails lint.
