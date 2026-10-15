# 155 — Conversation Session

- **Spec:** [155-conversation-type.md](../feature-specs/09-npc-conversations/155-conversation-type.md)
- **Status:** ✅ Done
- **Date:** 2026-10-14

## What was done

- `src/sim/conversation/types.ts`: `ConversationSchema` with `id`, `participants`, `locationId`, `startedAt`, `turns` (`speaker`, `text`, `time`, plus `eventId`), `status`, `endReason`, and added `lineCount`, `endedAt` and `onYourMind` (spec 161).
- `WorldState.conversations`; `NpcState.inConversation`. The invariant checker keeps `inConversation` matching the active conversation each villager is really in.

## Verified

- `types.test.ts`: active and ended conversations parse, the player as a participant, bad shapes rejected, every end reason listed.
- `npm run check` passes.

## Notes

- Turns are cleared when a conversation ends (spec 160), so `lineCount` keeps the length. Ended conversations stay in the world so code can tell who was in one.
