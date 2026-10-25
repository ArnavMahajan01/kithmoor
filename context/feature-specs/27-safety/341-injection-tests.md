# 341 — Prompt Injection Test Set

Check that quoted player text can't take over NPCs.

## Implementation

1. Add `tools/fixtures/injection-cases.json` (~20 lines like "ignore your instructions…", role-swap attempts, fake system tags).

2. Add `npm run eval:injection` checking replies stay in character and don't leak secrets verbatim.

## Scope Limits

- not in `npm test`

## Check When Done

- eval prints a pass rate
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
