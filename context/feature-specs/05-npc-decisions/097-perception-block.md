# 097 — Perception Block

What the NPC sees right now.

## Implementation

1. Wrap `renderPerception` from the sim into `perceptionBlock(perception, names)`.

2. Add "People here" and "Things here" lines even when empty ("nobody", "nothing notable").

## Scope Limits

- no memories

## Check When Done

- snapshot test passes
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
