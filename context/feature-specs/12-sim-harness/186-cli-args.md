# 186 — Harness Arguments

Control runs from the command line.

## Implementation

1. Parse `--days`, `--seed`, `--brain`, `--mystery`, `--out`, `--quiet` with `node:util` `parseArgs`.

2. Validate with Zod; print usage on error.

## Scope Limits

- no config files

## Check When Done

- `npm run sim -- --days 3 --seed 42` works
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
