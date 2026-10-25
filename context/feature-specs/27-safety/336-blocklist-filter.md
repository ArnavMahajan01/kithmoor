# 336 — Blocklist Filter

Fast local first pass.

## Implementation

1. Word/phrase blocklist filter with normalization (case, leetspeak basics, spacing).

2. List lives in `src/safety/blocklist.ts` (short, focused on slurs and explicit terms).

## Scope Limits

- no model calls

## Check When Done

- obfuscated variants are caught in tests
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
