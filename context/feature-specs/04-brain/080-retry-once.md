# 080 — One Retry on Invalid Output

Give the model one chance to fix bad JSON.

## Implementation

1. In the adapter base, when parsing fails, retry once with an added message: the validation error in one short sentence and "Reply with valid JSON only."

2. After a second failure, return an error result.

## Scope Limits

- never more than one retry

## Check When Done

- the mock brain can simulate bad-then-good output
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
