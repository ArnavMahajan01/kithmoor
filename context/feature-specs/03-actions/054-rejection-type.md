# 054 — Rejection Reasons

When the world says no, say why in words an NPC can remember.

## Implementation

1. Add `interface Rejection { code: string; message: string }` with codes like `not_here`, `not_holding`, `too_heavy`, `unreachable`, `not_present`, `hands_full`, `nothing_happens`.

2. `message` is plain English from the actor's point of view ("The relic isn't here.").

## Scope Limits

- no model involvement

## Check When Done

- every code has a message builder
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
