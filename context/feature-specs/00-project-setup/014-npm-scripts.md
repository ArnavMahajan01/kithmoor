# 014 — Script Conventions

Lock in the script names from `code-standards.md`.

## Implementation

1. Make sure `dev`, `build`, `typecheck`, `lint`, `test`, `format:check` exist.

2. Add `sim` running `tsx tools/sim-cli/main.ts` (create a stub that prints `sim harness not built yet`).

3. Add `check` that runs typecheck, lint, and test in sequence.

## Scope Limits

- don't add CI yet

## Check When Done

- `npm run check` passes
- `npm run sim` prints the stub message
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
