# 033 — World Object Type

Things in the world, described by tags and properties instead of scripted interactions.

## Implementation

1. Create `src/sim/objects.ts` with `interface WorldObject { id: ObjectId; name: string; description: string; tags: string[]; properties: Partial<Record<PropertyName, boolean | number>> }`.

2. Add `ObjectSchema` in Zod that checks property names against the vocabulary and value kinds against the vocabulary kind.

3. Add tests.

## Scope Limits

- no location field on the object itself (spec 034 handles placement)

## Check When Done

- a `wet: 3` value is rejected because `wet` is a flag
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
