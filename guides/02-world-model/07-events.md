# Events and the Event Log

Covers: specs 045, 046, and 052b (event numbers), plus the `consumed` event, `used.result`, `dropped.to`, and `waited.activity` added with the actions. Files: [events.ts](../../src/sim/events.ts), [event-log.ts](../../src/sim/event-log.ts). Tests: [events.test.ts](../../src/sim/events.test.ts), [event-log.test.ts](../../src/sim/event-log.test.ts). Also `think_started`, `think_finished`, and the extra `thought` fields (spec 107, 111), and `narrated`, `source`, and `memorable` (116, 119). Last updated: 2026-10-16.

## What it is for

An **event** is a record that something happened: "Tom said X at the chapel at 06:05". The rule of the whole project is **every change to the world produces an event**. They are told as sentences by [`describeEvent`](../03-actions/07-needs-and-event-text.md). That way perception ("who heard what"), memory ("what do I remember?"), the transcript, and the screen can all be *derived* from the same record instead of each keeping its own.

**The actions emit events**: walking (`moved`, `arrived`), picking up (`picked_up`), dropping (`dropped`), giving (`gave`), saying (`said`), waiting (`waited`), and using things (`used`, `property_changed`, `consumed`); and the executor adds `action_rejected` when the world says no. See the [actions guides](../03-actions/00-overview.md). Only `thought` is not emitted yet.

## The event types

`WorldEventSchema` ([events.ts](../../src/sim/events.ts)) is a Zod **discriminated union**: every event has a `type` that says which kind it is. Every event also has these four fields:

| Common field | Meaning |
|---|---|
| `id` | `evt:1`, `evt:2`, … (given by the log, never invented) |
| `time` | When it happened (`GameTime`) |
| `actorId` | Who did it (villager or `"player"`) |
| `locationId` | Where the actor was |

And then fields of its own:

| `type` | Own fields | Meaning |
|---|---|---|
| `moved` | `to`, `minutes` | Set off for `to` (`locationId` is where they left from) |
| `arrived` | `from` | Reached the destination (`locationId` is where they now are) |
| `picked_up` | `objectId`, `from` (a placement) | Took an object |
| `dropped` | `objectId`, `to` (a placement) | Put an object down; `to` is where it ended up (on the ground here, or inside a container) |
| `gave` | `objectId`, `recipientId` | Handed something over |
| `said` | `text`, `toId`, optional `conversationId` | Speech anyone at the place can hear; `toId` is `null` when addressed to everyone. `conversationId` marks a line said inside a conversation |
| `used` | `objectId`, `targetId` (or `null`), `result` | Used an object, maybe on something; `result` is what happened, in the user's words |
| `consumed` | `objectId` | The object was used up and is no longer anywhere in the world |
| `property_changed` | `objectId`, `property`, `from`, `to`, optional `source` | A property changed; `property` must be from the closed vocabulary. `source` is `referee` when the referee's judgement did it; use rules leave it out |
| `narrated` | `text` | The referee's one-sentence telling of what happened; reads the same to everyone |
| `waited` | `minutes`, `activity` | Did nothing for a while; `activity` is the label ("fishing") |
| `action_rejected` | `action`, `reason`, optional `memorable` | The world (or the referee) said no. `memorable: true` marks it to be remembered; every refusal sets it |
| `thought` | `text`; for a decision also `intent` and `steps` (each `{ text, ok, reason? }`: how each planned step fared) | A private thought nobody else perceives |
| `think_started` | — | A model call for this villager has gone out |
| `think_finished` | `ok` | The call came back (`ok`), or failed and the villager fell back |
| `conversation_started` | `conversationId`, `participants` | A conversation began; `actorId` started it ([09-npc-conversations](../09-npc-conversations/01-starting-and-ending.md)). Not remembered on its own |
| `conversation_ended` | `conversationId`, `participants`, `reason`, `lineCount`, `lineEventIds`, `playerLines`, `claims` | A conversation ended. Each villager in it gets one memory from this event |
| `accused` | `npcId`, `factIds`, `result` | The player accused a villager ([10-player-in-sim](../10-player-in-sim/01-commands-and-conversations.md)); `result` is how code judged it: `solved`, `suspected` or `wrong` ([11-mystery](../11-mystery/03-accusation-and-ending.md)), absent without a mystery. Everyone there remembers it at importance 9 |
| `scene` | `kind` (`arrive`, `say`, `reveal`), `text`, `speaker`, `source` (`timeline`, `director`) | Something that happens at a place **with no villager as its actor** (a timeline event or a director's nudge, [11-mystery](../11-mystery/02-timeline-and-director.md)). It has no `actorId` at all; everyone there sees it |
| `claim_checked` | `saidEventId`, `category`, `factId` (or `null`), `rumorId` (or `null`), `statement` | One claim in a line of speech, checked against what the speaker holds ([08-knowledge](../08-knowledge/02-checking-claims.md)). Bookkeeping: nobody perceives or remembers it |

Related exports: `WorldEvent` (the type), `EVENT_TYPES` (the list above), and `NewEvent` (an event **without** its id, which is what you hand to the log).

Because it is a closed union, a `switch` on `event.type` that ends in `assertNever` fails to compile if a new type is added and not handled. [events.test.ts](../../src/sim/events.test.ts) has exactly such a switch.

## The log

The log is just `world.events`: a list, oldest first, **always in time order**, capped at `EVENT_LOG_CONFIG.maxEvents` (2000). Older events are dropped because memories ([07-memory](../07-memory/01-memories-and-observations.md)), not the log, keep what matters.

### `appendEvent(world, event, maxEvents?)`

Returns a new world with the event added. In order:

1. Checks the cap is a sensible number.
2. **Refuses an event older than the last one** (`RangeError`). Same minute is fine. This keeps the list sorted, which the searches below depend on.
3. Takes the next id from `world.counters` with `nextId("evt", …)`. So the first event in a world is `evt:1`.
4. Copies the list, **dropping the oldest events** if it would pass the cap, adds the new one, and returns a new world with the new list and counters.

Because the list is copied each time, an append costs up to the cap (2000 items); that is a fixed, small amount and is noted in the code's doc comment.

### Queries

| Function | Returns |
|---|---|
| `eventsSince(world, time)` | Events at or after `time`, in time order |
| `eventsAt(world, locationId, since)` | Those at one place |
| `eventsBy(world, actorId, since)` | Those caused by one actor |
| `eventsAfter(world, number)` | Events numbered **above** `number` (used for the "heard once" cursor) |
| `eventNumber(id)` | The number inside an id: `evt:12` → `12` |

**Method: binary search.** Because the list is sorted (by time, and also by number), the code finds the start by repeatedly halving: look at the middle, decide which half the answer is in, repeat. That takes about 11 steps for 2000 events instead of up to 2000. `eventsSince` and `eventsAfter` do this; the other two filter its result. The tests check a 1000-event log finds the right start.

## Event numbers versus times

Both order events, but they answer different questions:

- **Time** says *when in the game* it happened. Many events can share a minute.
- **Number** says *the order they were added*. Unique and always rising.

Perception uses the **number** to decide what a villager has already heard, precisely because several events can share one minute. See [08-perception.md](08-perception.md).
