# 053 — Action Primitive Types

- **Spec:** [053-action-types.md](../feature-specs/03-actions/053-action-types.md)
- **Status:** ✅ Done
- **Date:** 2026-10-10

## What was done

- `src/sim/actions/types.ts`: `ActionSchema`, a Zod discriminated union with the seven actions: `move_to { to }`, `pick_up { objectId }`, `drop { objectId }`, `give { objectId, to }`, `say { text, to? }`, `use { objectId, targetId? }`, `wait { minutes }`. `Action` and `ActionType` are derived from it, and `ACTION_TYPES` lists them.
- The actor who performs an action is not part of the action; it is passed to whatever runs it.
- `ActionResult = Result<ActionOutcome, Rejection>`, where `ActionOutcome` is `{ world, events }`: the new world and the events the action added to the log (with their ids).
- Speech is trimmed and can't be blank; `wait` takes a positive whole number of minutes. Extra fields are rejected.

## Verified

- `types.test.ts`: the schema rejects unknown action types (`fly`, `teleport`, `MOVE_TO`, empty, `null`).
- A valid example of every action parses unchanged; missing fields, extra fields, ids of the wrong kind, blank speech, and bad wait lengths are rejected.
- An exhaustive `switch` with `assertNever` compiles, so the union is closed. `npm run check` passes.

## Notes

- Extended later: 058 added the optional `into` to `drop`, and 061 added the optional `activity` to `wait`.
- No execution here (per the spec's scope limits). 058 will add the optional `into` field to `drop`; 063 and 064 decide what `use` does.
- Written after 054 because `ActionResult` refers to `Rejection`.
