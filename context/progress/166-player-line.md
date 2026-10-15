# 166 — Player Line Input

- **Spec:** [166-player-line.md](../feature-specs/10-player-in-sim/166-player-line.md)
- **Status:** ✅ Done
- **Date:** 2026-10-14

## What was done

- `playerSay(world, conversationId, text)` → `speakInConversation` for the player: a `said` event, trimmed and cut to 280 characters, with the raw text kept in the conversation's turns. Prompts insert it only through `quotePlayerText`.

## Verified

- `player.test.ts`: the line appears in the session's turns, raw, cut to 280 characters, addressed to Tom (spec check); refused when blank or outside the player's conversation.
- `npm run check` passes.
