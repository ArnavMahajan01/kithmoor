# 059 — Give

- **Spec:** [059-give.md](../feature-specs/03-actions/059-give.md)
- **Status:** ✅ Done
- **Date:** 2026-10-10

## What was done

- `checkGive(world, actorId, objectId, recipientId)` and `execGive` in `src/sim/actions/give.ts`.
- The giver must hold the object, the recipient must be someone else who is **at the same place**, and the recipient must have a free hand. The recipient (a villager or the player) always accepts.
- Refusals: `not_holding`, `nothing_happens` (giving to yourself), `not_present` ("That person isn't here."; also for someone who doesn't exist), `recipient_hands_full` ("Their hands are full.", a new code, since "Your hands are full." would be the wrong voice), and `busy`.
- On success the placement moves from the giver to the recipient and a `gave` event is emitted. Giving is instant.

## Verified

- `give.test.ts`: the placement moves from giver to recipient, and both inventories change (the spec's check).
- Also covered: the event's fields, giving to and from the player, giving a container with its contents, and each refusal.
- `npm run check` passes.

## Notes

- The refusal for an absent recipient says "That person" rather than a name, because villager names are content, not world state. The viewer and later text layers can add the name.
- No refusing gifts (per the spec's scope limits; it is an open question in the tracker).
