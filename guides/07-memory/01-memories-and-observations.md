# Memories and Observations

Covers: specs 121–125 and 131. Last updated: 2026-10-16.

## A memory

A `MemoryRecord` ([types.ts](../../src/sim/memory/types.ts)) is one thing a villager remembers:

```
{ id: "mem:12", npcId: "npc:tom", time: { day: 1, minute: 400 }, kind: "observation",
  text: "Mara picked up the rope.", importance: 2,
  subjects: ["npc:mara", "obj:rope"], sourceEventIds: ["evt:31"] }
```

- `kind` is `observation` (something seen or heard), `conversation` (phase 09), `reflection` (a belief from the nightly reflection) or `rejection` (their own refused action).
- `importance` is a whole number 1–10. The schema rejects anything else.
- `text` is what goes into prompts, so it is at most 300 characters and never holds raw ids.
- `subjects` are the ids it is about. They are never shown; they decide what may be merged or pruned.
- Two optional fields: `count` for a merged run ("4 times") and `scoredBy: "model"` once the model has scored it.

## Where memories live

`WorldState.memories` maps each villager to their memories, oldest first ([store.ts](../../src/sim/memory/store.ts)). They are plain data, so they are saved, copied and compared with the world, and a snapshot round-trip keeps them. `memoriesOf(world, id)` reads a stream (empty if none). `addMemory(world, record)` gives the memory the next `mem:N` id from the world's counters, appends it, and prunes if the stream went over the cap.

## Events become observations

`recordObservations(world, names)` ([observe.ts](../../src/sim/memory/observe.ts)) handles every event since the cursor `world.observedUpTo`:

1. `think_started`, `think_finished`, `thought` and `claim_checked` are skipped. A thought is private reasoning, not something that happened, and remembering every thought would split runs of the same observation so they could never merge.
2. The **witnesses** are every villager now at the event's place, plus the one who did it (even if they have since left).
3. Each witness gets the event in words from their own point of view, using `describeEvent`: Mara remembers "You picked up the rope.", Tom remembers "Mara picked up the rope.".
4. Their own refusal is a `rejection` ("You could not pick something up: The bell isn't here."). This is where the referee phase's `memorable` flag pays off.
5. **Conversations are different** ([memory/conversations.ts](../../src/sim/memory/conversations.ts), [09-npc-conversations](../09-npc-conversations/02-turns-and-memories.md)): a line said inside a conversation is not remembered by those in it. Each of them gets **one** `conversation` memory when it ends (from the `conversation_ended` event). Anyone else there keeps one "Overheard Tom telling Elda: …" memory for the whole conversation; each later line they hear moves it to the end of the stream with the line's time, so the stream stays in time order.
6. The same witnesses also learn any fact the event shows (`learnWitnessedFacts`, [08-knowledge](../08-knowledge/01-facts-and-knowledge.md)): seeing Mara pick up the relic teaches "Mara had the relic."

`runMindStep` calls it at the start and end of every round. Whoever runs the clock should also call it after every tick, because witnesses are worked out from where people are when it runs.

Cost: O(E × W × K) for E events, W witnesses each and K memories per villager (the stream is copied on each add).

## Merging repeats

A long afternoon of fishing would otherwise be forty identical memories. `rememberObservation` merges a new observation into the villager's latest memory when:

- both are observations with exactly the same text,
- the new one is at most 60 minutes after the last one (`dedupeWindowMinutes`), and
- neither is about the player or a mystery object.

The merged memory takes the newer time, counts one more, keeps the higher importance and keeps the last 10 source events. Because the time moves forward with each repeat, a whole session of 20-minute waits chains into one memory: "You waited 20 minutes, fishing. (12 times)".

## Importance, the cheap way

`heuristicImportance(event, npcId, world)` ([importance.ts](../../src/sim/memory/importance.ts)) starts at 2 and adds:

| Rule | Points |
|---|---|
| The player is involved | +3 |
| A mystery object is involved (an object tagged `mystery`) | +3 |
| Said to this villager directly | +2 |
| A gift this villager gave or got | +2 |
| A refusal | +1 |
| A scene: something from outside the village happened here ([11-mystery](../11-mystery/02-timeline-and-director.md)) | +4 |

An accusation is the exception: it is **9** for everyone who saw it, whatever else applies ([11-mystery](../11-mystery/03-accusation-and-ending.md)). It is kept within 1–10. Observations keep this score. Only conversations and reflections are scored again by the model ([02](02-recall.md)).

**Mystery objects** are marked with the `mystery` tag in content (`MYSTERY_TAG`, `isMysteryObject` in [objects.ts](../../src/sim/objects.ts)). The relic, the reliquary and the chapel key carry it now. The mystery seed (phase 11) may tag more.

## The cap

Each villager keeps at most **400** memories (`maxMemoriesPerNpc`). When a stream goes over, `pruneMemories` ([prune.ts](../../src/sim/memory/prune.ts)) drops the ones worth least:

- **Never dropped:** reflections and anything about a mystery object (`isProtectedMemory`).
- **Dropped first:** observations, lowest `importance × recency` first, then older, then lower id.
- Then other unprotected kinds the same way.

If everything over the cap is protected, the stream stays over rather than losing a belief or a clue. The sort is O(K log K), and it only runs when the cap is reached. A 30-day test run reaches the cap and holds it at exactly 400.

## The checker

The invariant checker now also rejects: a memory in the wrong villager's stream, an id used twice, importance outside 1–10, memories out of time order or from the future, and an observation cursor past the last event handed out.
