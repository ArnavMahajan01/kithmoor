# 326 — Settings Store

Persisted settings.

## Implementation

1. `src/ui/settings.ts`: Zod schema + `localStorage` persistence (try/catch; defaults on failure).

## Scope Limits

- no UI

## Check When Done

- corrupt storage falls back to defaults
- `npm run typecheck`, `npm run lint`, and `npm run build` pass.
