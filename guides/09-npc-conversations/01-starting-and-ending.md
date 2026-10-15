# Starting and Ending Conversations

Covers: specs 153–156 and 159. Files: [sim/conversation/](../../src/sim/conversation/). Last updated: 2026-10-14.

## A conversation is plain data (spec 155)

`WorldState.conversations` holds every conversation by id (`conv:N`):

```ts
{
  id, participants,       // at least two different people, in the order they joined
  locationId, startedAt,
  turns,                  // the lines so far: { speaker, text, time, eventId }
  lineCount,              // how many lines in all (kept after it ends)
  status,                 // "active" or "ended"
  endReason?, endedAt?,   // once ended
  onYourMind,             // per villager: up to two things to talk about (spec 161)
}
```

When it ends, `turns` is emptied: the lines live on as `said` events in the log, and what villagers keep is their memory of it ([02](02-turns-and-memories.md)). Ended conversations stay in the world so later code can still tell who was in one.

Each villager also has `inConversation`: the id of the active conversation they are in, or `null`. While it is set, `dueThinkers` leaves them out and they have no plan. The checker makes sure `inConversation` always matches the active conversation they are really in, and that nobody is in two at once.

## Who could talk (specs 153, 154)

`isFreeToTalk(world, npc)`: not busy (walking, waiting, sleeping), not in a conversation, not waiting on a model call.

`findEncounters(world)` lists every pair of free villagers at the same place, sorted by id, that is past its **cooldown**. The cooldown (`CONVERSATION_CONFIG.cooldownMinutes`, 180) keeps the same two from talking nonstop: when a conversation ends, `recordTalked` stamps the time for every pair in it (`conversationCooldowns`, keyed `"npc:mara|npc:tom"`), and `cooledDown` says whether three game hours have passed. There is no limit per villager, and none on the player.

## How one starts (spec 156)

There is no separate "talk" step for villagers. A conversation starts when a villager's plan **says something to another villager**. After every action, `performAction` calls `settleConversations` ([settle.ts](../../src/sim/conversation/settle.ts)), which looks at the new `said` events:

- If the one spoken to is already talking with someone at the same place, the speaker **joins** that conversation.
- Otherwise, if the one spoken to is free and the pair is past its cooldown, `startConversation` begins a new one with that line as its first.
- Speech to nobody in particular, to the player, or to someone elsewhere starts nothing. The player starts conversations with `talk` (phase 10).

Starting one brings each villager in: `inConversation` is set, their **plan is put aside** (cleared; when it ends they think afresh), anything they were waiting out is cut short, and their "On your mind" topics are picked. A `conversation_started` event is emitted.

## How one ends (spec 159)

| Reason | When | Where it's decided |
|---|---|---|
| `finished` | A villager's reply set `endConversation` | the turn runner ([02](02-turns-and-memories.md)) |
| `max_turns` | 8 lines between villagers (30 with the player) | the turn runner |
| `no_reply` | The model gave no usable line | the turn runner |
| `left` | Someone in it is no longer there, or has set off walking | `settleConversations`, after every action and tick |
| `interrupted` | Someone outside it handed one of them something, or the player (or a villager busy in another conversation) spoke to one of them | `settleConversations` |
| `idle` | No line for 30 game minutes | `settleConversations` |

A free villager speaking to someone in a conversation joins it rather than interrupting it.

`endConversation(world, id, reason)` marks it ended, clears its lines, emits `conversation_ended` (with the line ids, up to two of the player's lines, and how its checked claims came out), releases every villager in it (`inConversation: null`, due to think straight away with the new `conversation_ended` think reason), and starts the cooldown for each pair.

## Speaking inside one

`speakInConversation(world, id, speaker, text)` is the only way a line goes into a conversation: an ordinary `say` (so it is trimmed, cut, and makes the speaker busy for a minute), marked with `conversationId`, addressed to the other person when there are two, and recorded as the next turn. It refuses a speaker who is not in it or not there, and a conversation that has ended.
