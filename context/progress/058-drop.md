# 058 — Drop

- **Spec:** [058-drop.md](../feature-specs/03-actions/058-drop.md)
- **Status:** ✅ Done
- **Date:** 2026-10-10

## What was done

- `checkDrop(world, actorId, objectId, into?)` returns where the object would end up; `execDrop` does it (`src/sim/actions/drop.ts`).
- Without `into` the object goes on the ground at the actor's place. With `into`, that container must be **here** (visible, or held by the actor), be a container, be **open**, and have room.
- Refusals: `not_holding`, `not_here` (container elsewhere, hidden, or unknown), `not_a_container`, `closed` (closed or locked), `full` (capacity reached), `nothing_happens` (an object into itself), `busy`.
- On success a `dropped` event is emitted. **It now has a `to` field** (a placement) so the event says where the object went; this was added to the event type (045). Dropping is instant.
- `drop` in the action schema gained the optional `into` the spec describes.

## Verified

- `drop.test.ts`: dropping into a closed (locked) container is rejected with "The reliquary is closed." (the spec's check), also when only unlocked but not open; allowed once unlocked and open.
- Also covered: dropping on the ground, into an open container here, into a container the actor holds, a full container (capacity 2), not a container, a container elsewhere or hidden, an object into itself, a container taking its contents with it, not holding, busy, the player, and no change on refusal.
- `npm run check` passes.

## Notes

- Dropping into a container the actor holds is allowed even though the spec only says "here"; a held container is with the actor.
