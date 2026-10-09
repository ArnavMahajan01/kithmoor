# 034 — Object Placement

Where each object is: at a location, held by an actor, or inside a container.

## Implementation

1. Add `type Placement = { at: LocationId } | { heldBy: NpcId | 'player' } | { inside: ObjectId }`.

2. Keep placements in a `Record<ObjectId, Placement>` on world state, not on the object.

3. Add `locationOf(world, objectId)` that resolves nested containers and held items to a location.

4. Add tests with a box inside a cart held at a location.

## Scope Limits

- no moving objects yet

## Check When Done

- `locationOf` resolves two levels of nesting
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
