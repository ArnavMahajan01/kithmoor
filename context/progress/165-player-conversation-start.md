# 165 — Player Starts a Conversation

- **Spec:** [165-player-conversation-start.md](../feature-specs/10-player-in-sim/165-player-conversation-start.md)
- **Status:** ✅ Done
- **Date:** 2026-10-14

## What was done

- `startPlayerConversation`: the villager must be here and free; the player must not be talking already. Uses the same `startConversation` as villagers (villager marked `inConversation`, plan put aside). No cooldown for the player.
- New rejection code `not_free` ("That person is busy right now.").

## Verified

- `player.test.ts`: talk creates a session with the player and Tom and pauses Tom's plan (spec check); refused for someone elsewhere, a second conversation, someone already talking; walking away ends it.
- `npm run check` passes.

## Notes

- Player conversations allow 30 lines (`playerMaxTurns`) instead of 8, and end after 30 quiet minutes (`idle`) so a silent player can't hold a villager.
