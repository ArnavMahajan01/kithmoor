# 006 — Vitest

- **Spec:** [006-vitest-setup.md](../feature-specs/00-project-setup/006-vitest-setup.md)
- **Status:** ✅ Done
- **Date:** 2026-09-26

## What was done

- Vitest 5.0.2; `test` (`vitest run`) and `test:watch` (`vitest`) scripts.
- `vite.config.ts` uses `defineConfig` from `vitest/config` with `test.environment: "node"`.
- Placeholder `src/shared/sanity.test.ts` (deleted in 014).

## Verified

- `npm test` passes (1 test); lint, typecheck, build still pass.
