# 085 — Replay Brain

Reproduce a past run exactly.

## Implementation

1. Create `src/brain/adapters/replay.ts` that reads a `calls.jsonl` and returns logged outputs in call order, matched by `purpose`.

2. Report a mismatch error if the requested purpose differs from the next logged one.

## Scope Limits

- no partial replays

## Check When Done

- replaying a mock-generated log reproduces the same world in a test
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
