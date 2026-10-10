# 107 — Thinking State

Expose that an NPC is waiting on the model.

## Implementation

1. Add `thinking: boolean` and `thinkingSince: GameTime | null` to `NpcState`.

2. Emit `think_started` and `think_finished` events (add them to the event union).

## Scope Limits

- no bubbles (game phase)

## Check When Done

- events appear in the transcript
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
