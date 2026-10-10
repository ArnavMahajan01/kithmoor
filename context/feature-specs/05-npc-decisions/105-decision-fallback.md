# 105 — Decision Fallback

What happens when the model fails.

## Implementation

1. On error or timeout, apply a fallback: `wait` 20 minutes with activity from the NPC's routine hint ("pottering about").

2. Emit a `thought` event with text `…` so the transcript shows a failed think.

3. Count fallbacks per NPC in world counters.

## Scope Limits

- no retry beyond the brain's single retry

## Check When Done

- the sim keeps running when every call fails
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
