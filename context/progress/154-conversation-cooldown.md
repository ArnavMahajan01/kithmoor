# 154 — Conversation Cooldown

- **Spec:** [154-conversation-cooldown.md](../feature-specs/09-npc-conversations/154-conversation-cooldown.md)
- **Status:** ✅ Done
- **Date:** 2026-10-14

## What was done

- `WorldState.conversationCooldowns` and `src/sim/conversation/cooldown.ts`: `pairKey`, `lastTalked`, `cooledDown` (3 game hours, `CONVERSATION_CONFIG.cooldownMinutes`), `recordTalked` (stamped for every pair of villagers when a conversation ends).
- Starting a conversation from speech and `findEncounters` both respect it.

## Verified

- `cooldown.test.ts`: the default, the key in either order, never-talked pairs, every pair recorded, a custom value. `encounters.test.ts` checks 179 vs 180 minutes; `session.test.ts` checks a recent pair starts nothing.
- `npm run check` passes.
