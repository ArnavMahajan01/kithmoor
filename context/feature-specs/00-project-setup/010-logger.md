# 010 — Logger Utility

A tiny leveled logger used everywhere instead of `console.log`.

## Implementation

1. Create `src/shared/logger.ts` exporting `createLogger(scope)` with `debug`, `info`, `warn`, `error`.

2. Level comes from a `LOG_LEVEL` env value (default `info`).

3. Each line is prefixed with the scope (e.g. `[sim]`, `[brain]`).

4. Add an ESLint rule forbidding `console.*` outside `src/shared/logger.ts` and `tools/`.

## Scope Limits

- no log files yet (call logs come later)

## Check When Done

- log level filters work
- lint fails on a stray `console.log` in `src/`
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
