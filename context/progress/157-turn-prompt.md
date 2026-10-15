# 157 — Conversation Turn Prompt

- **Spec:** [157-turn-prompt.md](../feature-specs/09-npc-conversations/157-turn-prompt.md)
- **Status:** ✅ Done
- **Date:** 2026-10-14

## What was done

- `src/minds/prompts/turn.ts`: `turn@1` (`buildTurnPrompt`): persona, feelings about the others, the known-facts block, up to 5 memories about them, on your mind (161), and the last 6 lines (`blocks/conversation.ts`). Player lines only through `quotePlayerText`. Budget 1,500 tokens.
- `src/minds/conversation/schema.ts`: `TurnReplySchema` `{ say ≤240, endConversation, thought ≤120 }`. No plan field.

## Verified

- `turn.test.ts`: version, a snapshot with a secret, memories about Tom, gossip and three lines (spec check), within budget with nothing dropped, only the last six lines shown.
- `npm run check` passes.

## Notes

- Memories about the partners are picked by recency and importance only (no embedding call), to keep a turn cheap.
- No harness exists yet for a `prompt-change` before/after run.
