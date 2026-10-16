# 193 — Replay Mode

Reproduce a run exactly.

## Implementation

1. Add `--replay <runDir>` using the replay brain and the run's config.

2. Verify the final world hash matches the original report.

## Scope Limits

- no partial replays

## Check When Done

- replaying a run reproduces its hash
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
