# 145 — Known Facts Block

Ground the NPC in what it actually knows.

## Implementation

1. Add `knownFactsBlock(world, npc)` listing believed facts, marking secrets as "(you keep this to yourself)".

2. Add the instruction: "Only state things you know or remember. If unsure, say so."

3. Bump `decision@4`.

## Scope Limits

- cap at 10 facts, most important first

## Check When Done

- snapshot test with a secret
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
