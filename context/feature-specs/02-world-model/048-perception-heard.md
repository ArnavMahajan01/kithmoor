# 048 — Perception: What an Actor Heard

Recent speech at the same location.

## Implementation

1. Extend `perceive` with `heard`: `said` events at the actor's location since their last think time.

2. Include speaker id, text, and time.

3. Add tests.

## Scope Limits

- no overhearing across locations

## Check When Done

- speech from another location is not included
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
