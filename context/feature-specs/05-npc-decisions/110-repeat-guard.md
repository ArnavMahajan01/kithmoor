# 110 — Repeat Guard

Stop NPCs looping the same action forever.

## Implementation

1. Track the last 3 intents per NPC.

2. If the same intent repeats 3 times, add a line to the next prompt: "You have been doing this for a while."

## Scope Limits

- no hard block

## Check When Done

- loop warnings appear in a scripted mock test
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
