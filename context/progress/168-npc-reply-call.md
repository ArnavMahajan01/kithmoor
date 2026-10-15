# 168 — NPC Reply Call

- **Spec:** [168-npc-reply-call.md](../feature-specs/10-player-in-sim/168-npc-reply-call.md)
- **Status:** ✅ Done
- **Date:** 2026-10-14

## What was done

- `src/minds/conversation/player.ts`: `replyToPlayer` asks `reply@1` at `player` priority (`askReply`), carries out an `offer` (`carryOutOffer`: matched against what the villager carries, a `give` through `performAction`), then says the line. When the conversation ends, its claims are checked first; otherwise claim checks are background work as usual. A failed call ends it with `no_reply`.

## Verified

- `player.test.ts` (minds): player priority and the line in the conversation; a reply with an offer hands the player the rod (spec check); an offer of something not held gives nothing; ending and failure.
- `npm run check` passes.

## Notes

- The spec says "queue a give". It is done straight away instead, because a villager in a conversation runs no plan. The give comes before the line, since speaking keeps the villager busy for a minute.
