# 156 — Starting a Conversation

- **Spec:** [156-conversation-start.md](../feature-specs/09-npc-conversations/156-conversation-start.md)
- **Status:** ✅ Done
- **Date:** 2026-10-14

## What was done

- `src/sim/conversation/settle.ts`: `settleConversations`, called by `performAction` after interruptions and by `tick`. A `said` event from a villager to another villager starts a conversation (`startConversation`, with that line first) if the listener is free and the pair is past its cooldown, or joins the listener's conversation at the same place.
- Both are marked `inConversation`, plans put aside, waits cut short; a `conversation_started` event is emitted. `dueThinkers` skips villagers in a conversation.

## Verified

- `session.test.ts`: a say to Tom starts a session with that line first (spec check); both plans paused; speech to nobody or to the player starts nothing; walking, elsewhere, or recent pairs start nothing; a third villager joins.
- `interrupt.test.ts` and the demo were updated: Mara speaking to a waiting Tom now starts a conversation.
- `npm run check` passes.

## Notes

- "Paused" plans are cleared rather than resumed: when the conversation ends the villagers think straight away (spec 159), which would replace a resumed plan anyway.
- A free villager speaking to someone in a conversation joins it; this takes precedence over counting it as an interruption (159).
