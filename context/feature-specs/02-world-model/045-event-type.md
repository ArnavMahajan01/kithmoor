# 045 — World Event Type

Every change is an event.

## Implementation

1. Create `src/sim/events.ts` with a discriminated union `WorldEvent` keyed by `type`: `moved`, `arrived`, `picked_up`, `dropped`, `gave`, `said`, `used`, `property_changed`, `waited`, `action_rejected`, `thought`.

2. Each event has `id`, `time`, `actorId`, `locationId`, and type-specific fields.

3. Add a Zod schema for events (used by saves and the worker later).

## Scope Limits

- don't emit events yet

## Check When Done

- the union is exhaustive in a `switch` test with `never` check
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
