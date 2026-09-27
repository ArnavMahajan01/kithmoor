# 004 — ESLint

- **Spec:** [004-eslint-config.md](../feature-specs/00-project-setup/004-eslint-config.md)
- **Status:** ✅ Done
- **Date:** 2026-09-26

## What was done

- ESLint 10.11 + `typescript-eslint` 8.70 + `@eslint/js` in flat config (`eslint.config.js`, `defineConfig`).
- `recommendedTypeChecked` with `projectService`; `no-explicit-any` is an error; `lint` script (`eslint .`).
- `.js` files get `disableTypeChecked` (no Node types for `import.meta.dirname`).

## Verified

- `npm run lint` passes.
- An `any` annotation is reported as an error.

## Notes

- Root `*.config.ts` files used `allowDefaultProject` until 008 widened `include`.
