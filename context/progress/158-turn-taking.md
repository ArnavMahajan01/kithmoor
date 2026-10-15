# 158 — Turn Taking

- **Spec:** [158-turn-taking.md](../feature-specs/09-npc-conversations/158-turn-taking.md)
- **Status:** ✅ Done
- **Date:** 2026-10-14

## What was done

- `src/minds/conversation/turns.ts`: `nextSpeaker` (round-robin in joining order, skipping the player), `turnContext`, `askTurn` (at `far` by default), `applyLine`, and `runConversationStep`: one line per due conversation (a game minute after the last), asked together, applied in id order, then `runClaimChecks` on the new lines.
- `speakInConversation` (sim) is the only way a line enters a conversation: a `said` event with `conversationId`. Each line makes the speaker busy for a minute, as any speech.

## Verified

- `turns.test.ts`: a 4-turn mock conversation produces 4 `said` events alternating Tom, Mara, Tom, Mara (spec check); far priority and one line per game minute; next speaker order.
- `npm run check` passes.
