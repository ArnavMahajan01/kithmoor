# 008 — Path Aliases

Add import aliases so cross-boundary imports are easy to read and easy to lint.

## Implementation

1. Add `paths` in `tsconfig.json`: `@shared/*`, `@content/*`, `@sim/*`, `@brain/*`, `@minds/*`, `@safety/*`, `@persistence/*`, `@bridge/*`, `@game/*`, `@ui/*`.

2. Mirror the aliases in `vite.config.ts` and the Vitest config.

3. Extend `include` in `tsconfig.json` to cover `tools/`, `vite.config.ts`, and test files (the scaffold only includes `src`).

4. Install `tsx` and confirm Node tools resolve the aliases (use `tsconfig-paths` or tsx's built-in support).

## Scope Limits

- don't move any files

## Check When Done

- an alias import works in Vite, Vitest, and `tsx`
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
