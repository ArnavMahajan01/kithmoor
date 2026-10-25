# 338 — NPC Output Filter

Check what NPCs say before anyone sees it.

## Implementation

1. Run the blocklist on every `say`/thought before emitting events.

2. Blocked → replace with an in-character fallback line from the NPC's profile ("Hmm. Never mind.") and log it.

## Scope Limits

- no model rewrite

## Check When Done

- blocked output never appears in events
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
