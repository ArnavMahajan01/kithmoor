# The Player in the Simulation: Overview

Covers: specs 163–171 (the whole `10-player-in-sim` phase). Last updated: 2026-10-17.

## In one paragraph

The player is now an actor with **no special powers**. They act through the same seven actions as villagers, plus two of their own: **talk** to a villager, and **accuse** one. Talking opens a conversation like the villagers' own ([09-npc-conversations](../09-npc-conversations/00-overview.md)). The player says a line, and the villager answers with one model call at the **highest priority** (`reply@1`), which may also hand the player something they carry. The player's words only ever reach a prompt through the quoting guard. Villagers remember a conversation with the player as one important memory that quotes up to two of the player's lines. The player **learns facts** from valid claims and **hears rumors** like anyone else, and both go into the player's **journal**, where only real clue facts can ever count as clues. There is no screen yet: this is all simulation.

## The flow

```
 applyPlayerCommand({ type: "talk", to: tom })                         [01]
        │   Tom here and free → a conversation [player, Tom]; Tom's plan put aside
        ▼
 playerSay(world, conversationId, "Could I borrow your rod?")           [01]
        │   a said event from the player, raw text kept, cut to 280 characters
        ▼
 replyToPlayer: reply@2 at player priority                              [01]
        │   { say, thought, endConversation, offer: "fishing pole" }
        │   offer → Tom gives the rod (only if he holds it), then says his line
        ▼
 claims checked (background, or straight away when it ends)             [02]
        │   valid → the player learns the fact → a clue goes into the journal
        │   anything else → a rumor the player heard → the journal's rumors
        ▼
 the conversation ends → Tom's memory: importance ≥ 6, two quoted lines  [02]
```

## What each spec added

| Spec | What | Guide |
|---|---|---|
| 163 | The player actor (already in the world since the world model; now shown to work in perception) | [01](01-commands-and-conversations.md) |
| 164 | `PlayerCommand` and `applyPlayerCommand` | [01](01-commands-and-conversations.md) |
| 165 | `talk`: the player starts a conversation | [01](01-commands-and-conversations.md) |
| 166 | `playerSay` | [01](01-commands-and-conversations.md) |
| 167 | The `reply@1` prompt | [01](01-commands-and-conversations.md) |
| 168 | `replyToPlayer`, offers | [01](01-commands-and-conversations.md) |
| 169 | Villagers remember the player | [02](02-what-the-player-learns.md) |
| 170 | The player learns facts and hears rumors | [02](02-what-the-player-learns.md) |
| 171 | The journal | [02](02-what-the-player-learns.md) |

## What is not built

- **No screen or input yet.** Commands are function calls. The worker (13) now takes them as `command` messages through the sim client; the UI phases (19 onward) will send them from the keyboard and panels.
- **Accusing is judged since phase 11** ([11-mystery](../11-mystery/03-accusation-and-ending.md)).
- Spoken player input is checked at the worker/harness boundary since spec 337. Player quoting remains necessary and does not guarantee injection resistance.
- **No streaming.** The reply comes back whole (a later spec decides the streaming format).
- **Scripted answers only.** How a small model answers a real player, and whether the quoting holds up against a player trying to break it, needs real runs.

## Every file

| File | What it holds |
|---|---|
| [sim/player/commands.ts](../../src/sim/player/commands.ts) | `PlayerCommandSchema`, `applyPlayerCommand`, `startPlayerConversation`, `playerSay` |
| [sim/player/journal.ts](../../src/sim/player/journal.ts) | `JournalSchema`, `addClue`, `addHeardRumor`, `addNote` |
| [sim/knowledge/source.ts](../../src/sim/knowledge/source.ts) | `KnowledgeSourceSchema` (moved here so the journal and knowledge map share it) |
| [minds/prompts/turn.ts](../../src/minds/prompts/turn.ts) | `buildReplyPrompt` (`reply@2`), `PLAYER_WORDS_RULE` |
| [minds/conversation/schema.ts](../../src/minds/conversation/schema.ts) | `PlayerReplySchema` |
| [minds/conversation/turns.ts](../../src/minds/conversation/turns.ts) | `askReply` |
| [minds/conversation/player.ts](../../src/minds/conversation/player.ts) | `replyToPlayer`, `carryOutOffer` |
