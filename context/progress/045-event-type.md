# 045 — World Event Type

- **Spec:** [045-event-type.md](../feature-specs/02-world-model/045-event-type.md)
- **Status:** ✅ Done
- **Date:** 2026-10-10

## What was done

- `src/sim/events.ts`: `WorldEventSchema`, a Zod discriminated union on `type` with the 11 listed types: `moved`, `arrived`, `picked_up`, `dropped`, `gave`, `said`, `used`, `property_changed`, `waited`, `action_rejected`, `thought`. `WorldEvent` is derived from it.
- Every event has `id` (`evt:N`), `time`, `actorId`, and `locationId`, plus fields of its own. `moved`: `to`, `minutes`. `arrived`: `from`. `picked_up`: `objectId`, `from` (a placement). `dropped`: `objectId`. `gave`: `objectId`, `recipientId`. `said`: `text`, `toId` (null for everyone present). `used`: `objectId`, `targetId` (or null). `property_changed`: `objectId`, `property`, `from`, `to`. `waited`: `minutes`. `action_rejected`: `action`, `reason`. `thought`: `text`.
- `property_changed` only accepts names from the property vocabulary (invariant 9). A `thought` is private and nobody else perceives it.
- `EVENT_TYPES` lists the types, and `NewEvent` is an event without its id (the event log assigns it).
- `GameTimeSchema` was added to `clock.ts` and `PropertyNameSchema` to `properties.ts`.

## Verified

- `events.test.ts`: a `switch` over `WorldEvent` with an `assertNever` default compiles, so the union is exhaustive; `EVENT_TYPES` equals the type union and the spec's list.
- Every type has a valid example that parses unchanged; missing id/time/actor/location, bad ids, bad times, unknown types, extra fields, and unknown property names are rejected.
- `npm run check` passes.

## Notes

- Extended in 058 and 061: `dropped` gained `to` (the placement it ended up in) and `waited` gained `activity` (the label). Both are required.
- Nothing emits events yet (per the spec's scope limits). Which fields each event carries is my reading of what memory and perception will need; adjust it when the actions phase uses them.
