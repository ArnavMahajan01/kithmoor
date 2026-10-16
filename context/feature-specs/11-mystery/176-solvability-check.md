# 176 — Static Solvability Check

Make sure the clues can reach the player at all.

## Implementation

1. Add `checkSolvable(seed)`: every required fact is either held by some NPC in `initialKnowledge` or discoverable through a `witnessedBy` pattern or a timeline event.

2. Fail content validation otherwise.

## Scope Limits

- no simulation needed

## Check When Done

- removing Tom's knowledge makes the check fail
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
