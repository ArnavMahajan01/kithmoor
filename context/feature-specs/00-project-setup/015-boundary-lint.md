# 015 — Import Boundary Lint Rules

Enforce the architecture's import directions with lint, not memory.

## Implementation

1. Install `eslint-plugin-import` or `eslint-plugin-boundaries`.

2. Configure rules so that:
   - `src/sim` cannot import `phaser`, `preact`, `@brain/*`, `@minds/*`, `@game/*`, `@ui/*`
   - `src/sim` cannot use `Math.random` or `Date.now` (use `no-restricted-properties`)
   - `src/game` and `src/ui` cannot import `@sim/*` internals except types, and never `@brain/*` or `@minds/*`
   - `src/content` imports only `@shared/*` and sim types

3. Add one intentionally bad import in a scratch file, confirm lint fails, then remove it.

## Scope Limits

- don't restructure folders

## Check When Done

- each forbidden import is reported by `npm run lint`
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
