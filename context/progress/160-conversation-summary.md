# 160 — Conversation Memory

- **Spec:** [160-conversation-summary.md](../feature-specs/09-npc-conversations/160-conversation-summary.md)
- **Status:** ✅ Done
- **Date:** 2026-10-14

## What was done

- `src/sim/memory/conversations.ts`: `recordObservations` turns each `conversation_ended` event into one `conversation` memory per villager in it (`rememberConversation`): "You talked with Tom at The Chapel (4 lines)." plus up to two things others claimed. Lines said inside a conversation are not remembered by its participants.
- Memories have an optional `conversationId`. Raw lines stay in the event log only.

## Verified

- `session.test.ts` and `turns.test.ts`: each participant gets exactly one memory per conversation (spec check); participants don't remember individual lines; the text with a claim.
- `npm run check` passes.

## Notes

- The spec asks for "each claim category" in the summary. The memory lists what was claimed but not whether it was true, a rumor or a lie, because a listener can't know that (spec 151 says villagers don't know they were lied to). The counts per category are on the `conversation_ended` event instead.
- The line that started a conversation came before it existed, so everyone remembers it as ordinary speech.
