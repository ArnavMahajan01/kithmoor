# 180 — Director: Nudge

Expose a clue through the world, not through dialogue.

## Implementation

1. Add `nudge(world, seed, rng)` choosing one unknown required clue and creating a world event that makes it witnessable. Nudge types in data:
   - make a hidden object visible (the loose well stone shifts after rain)
   - move an NPC who knows the fact toward the player's location via a pinned goal for today
   - add a new witnessable event (Mara visits the well at dusk)

2. Max one nudge per day; log each nudge.

## Scope Limits

- never make an NPC say a line

## Check When Done

- a stalled test world gets a nudge on the next day
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
