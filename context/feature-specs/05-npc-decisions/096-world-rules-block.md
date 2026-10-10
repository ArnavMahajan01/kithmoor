# 096 — World Rules Block

Explain the primitives as physics, not as a menu.

## Implementation

1. Add `worldRulesBlock()` describing what a body can do in this world: walk to a named place, pick up, put down, give, say, use one thing on another, wait doing an activity.

2. Include a line that anything can be intended; the plan is how the body does it.

3. List known place names so plans use valid names.

## Scope Limits

- no examples of specific decisions (they bias the model)

## Check When Done

- block stays under 120 words
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
