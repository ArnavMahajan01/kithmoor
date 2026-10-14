# 152 — Claims in the Transcript

Make grounding visible.

## Implementation

1. Add transcript lines after speech: `✓ fact:x`, `≈ rumor`, `✗ lie`.

2. Count per category in world counters.

## Scope Limits

- no colors

## Check When Done

- snapshot test
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
