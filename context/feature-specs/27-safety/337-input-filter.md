# 337 — Player Input Filter

Check what the player types.

## Implementation

1. Run the blocklist on player lines before they reach the sim.

2. Blocked → the line is not sent; show "Your character wouldn't say that."

## Scope Limits

- no account bans

## Check When Done

- blocked line never reaches a prompt
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
