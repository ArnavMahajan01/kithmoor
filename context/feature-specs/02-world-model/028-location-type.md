# 028 — Location Type

Places in the world as nodes in a graph.

## Implementation

1. Create `src/sim/locations.ts` with `interface Location { id: LocationId; name: string; description: string; tags: string[]; indoors: boolean }`.

2. Add a Zod schema `LocationSchema` for content validation.

## Scope Limits

- no map coordinates (rendering maps zones to these ids later)

## Check When Done

- the schema rejects an id without the `loc:` prefix
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
