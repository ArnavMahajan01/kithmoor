# 159 — Ending a Conversation

- **Spec:** [159-conversation-end.md](../feature-specs/09-npc-conversations/159-conversation-end.md)
- **Status:** ✅ Done
- **Date:** 2026-10-14

## What was done

- `endConversation`: marks it ended with a reason, clears its lines, emits `conversation_ended` (line ids, player lines, claim counts), releases every villager (due to think straight away, new think reason `conversation_ended`), and starts the cooldown.
- Reasons: `finished` (a reply set `endConversation`), `max_turns` (8, `CONVERSATION_CONFIG.maxTurns`), `left` and `interrupted` (decided by `settleConversations`), plus `idle` (30 quiet minutes, so a silent player can't hold a villager) and `no_reply` (a failed model call).

## Verified

- `turns.test.ts`: the hard cap works with a mock that never ends (8 lines, 8 calls, both released; spec check); a failed call ends with `no_reply`. `session.test.ts`: release and cooldown, leaving, interruptions by the player and by a gift, idle after 30 minutes.
- `npm run check` passes.

## Notes

- `idle` and `no_reply` are additions beyond the spec's list, so nobody can get stuck in a conversation.
