# 061 — Wait

Do nothing for a while.

## Implementation

1. Add `execWait` setting `busyUntil`. Clamp to 5–240 minutes.

2. Emit `waited` with the activity label passed in (e.g. "fishing", "sleeping").

## Scope Limits

- no sleeping mechanics beyond waiting

## Check When Done

- clamping works in tests
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
