# NPC Conversations: Overview

Covers: specs 153–162 (the whole `09-npc-conversations` phase). Last updated: 2026-10-17.

## In one paragraph

Villagers can now **talk to each other** in a real back-and-forth. A conversation starts when a villager's plan says something *to* another villager who is free. From then on neither of them thinks or runs a plan: the conversation's **turns** speak for them. Each turn is one small model call (`turn@1`) that returns a line, a private thought, and whether to stop. Turns alternate, take a game minute each, and every line is an ordinary `said` event, so claims are checked and facts move exactly as in [08-knowledge](../08-knowledge/00-overview.md). A conversation ends when someone chooses to, after 8 lines, when someone leaves or is interrupted, or when it goes quiet. Then each villager in it gets **one** memory of the whole conversation, and anyone who stood nearby keeps one "Overheard …" memory.

## The flow

```
 Mara's plan: say "Morning, Tom." to Tom                                   [01]
        │   performAction → settleConversations
        ▼
 Tom is free and the pair is past its 3-hour cooldown → conversation_started [01]
        │   both marked inConversation, plans put aside,
        │   "On your mind" picked for each (up to 2 memories about others)   [02]
        ▼
 runConversationStep (once a game minute):                                  [02]
        │   next speaker → turn@2 → { say, endConversation, thought }
        │   say → a said event marked with the conversation
        │   new lines → runClaimChecks (listeners and overhearers learn facts)
        ▼
 ends: chose to / 8 lines / someone left / interrupted / quiet 30 min / no reply [01]
        │   conversation_ended; both released and think straight away; cooldown starts
        ▼
 recordObservations: one conversation memory each, one "Overheard …" for others [02]
```

## What each spec added

| Spec | What | Guide |
|---|---|---|
| 153 | `findEncounters`: free pairs at the same place | [01](01-starting-and-ending.md) |
| 154 | The 3-hour cooldown per pair | [01](01-starting-and-ending.md) |
| 155 | `Conversation` and `WorldState.conversations` | [01](01-starting-and-ending.md) |
| 156 | A `say` to a free villager starts (or joins) a conversation | [01](01-starting-and-ending.md) |
| 157 | The `turn@1` prompt and reply schema | [02](02-turns-and-memories.md) |
| 158 | Turn taking: `runConversationStep` | [02](02-turns-and-memories.md) |
| 159 | Ending a conversation | [01](01-starting-and-ending.md) |
| 160 | One memory per participant | [02](02-turns-and-memories.md) |
| 161 | "On your mind": gossip topics | [02](02-turns-and-memories.md) |
| 162 | Overhearing | [02](02-turns-and-memories.md) |

## What is not built

- **Who runs the turns.** The harness calls `runConversationStep` at every 10-minute stop (so its lines are 10 minutes apart); the game's worker calls `runConversationStepOn` every game minute on the live world, so lines come a minute apart as designed ([worker bridge](../13-worker-bridge/01-worker-and-client.md)). Tests call it directly.
- **Nothing uses `findEncounters` yet.** Conversations start only when a villager decides to speak to someone. The finder is ready for whatever later nudges villagers to talk.
- **No distance priority.** Turns are asked at `far` until the performance phase.
- **Scripted answers only.** Whether a small model holds a sensible conversation, stays in character, or ends it at a natural point is unknown.

## Every file

| File | What it holds |
|---|---|
| [sim/conversation/types.ts](../../src/sim/conversation/types.ts) | `Conversation`, `Turn`, `EndReason`, their schemas |
| [sim/conversation/config.ts](../../src/sim/conversation/config.ts) | `CONVERSATION_CONFIG`: cooldown, line limits, idle end, gossip, memory importance |
| [sim/conversation/free.ts](../../src/sim/conversation/free.ts) | `isFreeToTalk` |
| [sim/conversation/encounters.ts](../../src/sim/conversation/encounters.ts) | `findEncounters` |
| [sim/conversation/cooldown.ts](../../src/sim/conversation/cooldown.ts) | `pairKey`, `lastTalked`, `cooledDown`, `recordTalked` |
| [sim/conversation/gossip.ts](../../src/sim/conversation/gossip.ts) | `pickGossip` |
| [sim/conversation/session.ts](../../src/sim/conversation/session.ts) | `startConversation`, `joinConversation`, `speakInConversation`, `endConversation`, `activeConversationOf`, `maxTurnsFor` |
| [sim/conversation/settle.ts](../../src/sim/conversation/settle.ts) | `settleConversations` |
| [sim/memory/conversations.ts](../../src/sim/memory/conversations.ts) | `rememberConversation`, `rememberOverheard`, `conversationMemoryText` |
| [minds/conversation/schema.ts](../../src/minds/conversation/schema.ts) | `TurnReplySchema` (and `PlayerReplySchema`, phase 10) |
| [minds/prompts/turn.ts](../../src/minds/prompts/turn.ts) | `turn@2`: `buildTurnPrompt` (and `reply@2`, phase 10) |
| [minds/prompts/blocks/conversation.ts](../../src/minds/prompts/blocks/conversation.ts) | `onYourMindBlock`, `conversationSoFarBlock` |
| [minds/conversation/turns.ts](../../src/minds/conversation/turns.ts) | `nextSpeaker`, `turnContext`, `askTurn`, `applyLine`, `runConversationStep` |
