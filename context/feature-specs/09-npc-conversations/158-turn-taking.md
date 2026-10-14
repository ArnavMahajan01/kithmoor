# 158 — Turn Taking

Alternate speakers.

## Implementation

1. Run turns in the conversation at `near` or `far` priority depending on where the NPCs are (defaults to `far` until the performance phase).

2. Each turn emits a `said` event, which triggers claim extraction as normal.

3. Each turn takes 1 game minute.

## Scope Limits

- no interruptions

## Check When Done

- a 4-turn mock conversation produces 4 `said` events
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
