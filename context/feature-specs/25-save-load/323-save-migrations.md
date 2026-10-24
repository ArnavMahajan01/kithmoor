# 323 — Save Migrations

Old saves keep working.

## Implementation

1. `migrations.ts` with a chain `v1 → v2 …`; unknown future versions are rejected with a clear message.

2. Add a test fixture for v1.

## Scope Limits

- no migration needed yet — just the mechanism

## Check When Done

- v1 fixture loads through the chain
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
