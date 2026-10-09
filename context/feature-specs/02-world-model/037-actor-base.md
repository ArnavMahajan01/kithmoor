# 037 — Actor Base Type

What every NPC and the player share.

## Implementation

1. Create `src/sim/actors.ts` with `interface ActorState { id: NpcId | 'player'; location: LocationId; activity: string; busyUntil: GameTime | null }`.

2. Add helpers `actorsAt(world, locationId)`.

## Scope Limits

- no personalities here

## Check When Done

- `actorsAt` returns the right actors in tests
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
