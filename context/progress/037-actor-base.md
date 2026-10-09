# 037 — Actor Base Type

- **Spec:** [037-actor-base.md](../feature-specs/02-world-model/037-actor-base.md)
- **Status:** ✅ Done
- **Date:** 2026-10-10

## What was done

- `src/sim/actors.ts`: `ActorState { id, location, activity, busyUntil }` as the spec defines it, with readonly fields.
- `ActorId` (`NpcId | "player"`), `PLAYER`, and `ActorIdSchema` moved here from `placement.ts`, since actors are the more basic concept.
- `actorsAt(world, locationId)` returns everyone at a location, sorted by id (villagers before the player). The world argument is just `{ npcs, player }` (`ActorWorld`).
- Also added: `getActor(world, id)`, `isBusy(actor, now)` (busy until the time passes), and `IDLE_ACTIVITY`.
- Scanning all actors is O(A) for the cast size, so no per-location index is kept (it would be a second copy to keep in sync).

## Verified

- `actors.test.ts`: `actorsAt` returns exactly the right actors for a populated, empty, and player-only location, in id order whatever order villagers were added in.
- Also covered: `getActor`, `isBusy` boundaries, `ActorIdSchema`, the id type, and that actor state is plain JSON.
- `npm run check` passes.

## Notes

- No personalities here (per the spec's scope limits); they are in `NpcProfile` (038).
