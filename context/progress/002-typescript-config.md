# 002 — TypeScript Strict Config

- **Spec:** [002-typescript-config.md](../feature-specs/00-project-setup/002-typescript-config.md)
- **Status:** ✅ Done
- **Date:** 2026-09-26

## What was done

- `tsconfig.json` sets `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes` explicitly.
- `lib` is `ES2023`, `DOM`, `WebWorker`.
- `typecheck` script added.

## Verified

- `npm run typecheck` passes.
- Assigning `xs[0]` of `number[]` to `number` fails with `number | undefined`.
