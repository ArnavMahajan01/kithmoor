# 008 — Path Aliases

- **Spec:** [008-path-aliases.md](../feature-specs/00-project-setup/008-path-aliases.md)
- **Status:** ✅ Done
- **Date:** 2026-09-26

## What was done

- `paths` for `@shared|content|sim|brain|minds|safety|persistence|bridge|game|ui/*` in `tsconfig.json` (no `baseUrl`).
- Vite and Vitest read them via Vite 8's native `resolve.tsconfigPaths: true`; tsx 4.23 reads them natively.
- `include` is now `src`, `tools`, `vite.config.ts`; `@types/node` added to `types`.
- Temporary ESLint `allowDefaultProject` entries removed (`projectService: true`).

## Verified

- An `@shared/*` alias probe resolved in tsx, Vitest, the Vite build, and tsc (probe files removed).
