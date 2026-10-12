# 137 — Relationship Updates from Events

Gifts, help, and rejections change feelings.

## Implementation

1. Code rules: gift +2 affection; being lied to (knowledge phase) −3 trust; helped +1 both.

2. Reflection may adjust the `note` text and ±1 values through the insights call (add optional `relationshipChanges` to its schema).

## Scope Limits

- no big swings from a single model call (clamp to ±2 per reflection)

## Check When Done

- a gift raises affection in tests
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
