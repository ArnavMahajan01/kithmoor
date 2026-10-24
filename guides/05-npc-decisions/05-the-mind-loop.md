# The Mind Loop, Thinking, and Transcripts

Covers: specs 106, 107, 111, and the live-world form from 201. Files: [mind-loop.ts](../../src/minds/mind-loop.ts), [world-ref.ts](../../src/minds/world-ref.ts), [thinking.ts](../../src/sim/thinking.ts), [event-text.ts](../../src/sim/event-text.ts). Tests: [mind-loop.test.ts](../../src/minds/mind-loop.test.ts), [mind-run.test.ts](../../src/minds/mind-run.test.ts), [thinking.test.ts](../../src/sim/thinking.test.ts), [event-text.test.ts](../../src/sim/event-text.test.ts). Last updated: 2026-10-25.

## One round: `runMindStep`

`runMindStep(world, brain, { cast, priority?, signal?, onThinking? })` gives every villager who is due one decision. Before anything else, everything that happened since the last round becomes memories for whoever saw it (`recordObservations`, see [memory](../07-memory/01-memories-and-observations.md)). Then, in order:

1. **Who is due?** `dueThinkers(world)`: due, free, not in the middle of a plan, not already thinking, and not in a conversation (`runConversationStep` speaks for them, see [09-npc-conversations](../09-npc-conversations/02-turns-and-memories.md)). They come in id order.
2. **Look and mark.** Each perceives their surroundings, the speech they heard is marked as heard, and they are marked as **thinking** (a `think_started` event).
3. **Ask, all together.** Every `decide` call goes out at once. The brain's queue decides the order the model serves them in (player first, then near, then far).
4. **Apply, one at a time, in id order.** Each villager stops thinking (a `think_finished` event with `ok`), and then their decision is applied, or, if the model gave no usable answer, the fallback is.
5. **The referee, only when needed.** If a decision's plan has a step the rules couldn't settle, the referee is asked about it (one more model call, at the same priority) unless the villager has used their daily calls, and its verdict is applied with the decision. See [the referee](../06-referee/00-overview.md). `runMindStep` takes two more options for this: `referee` (the daily limit) and `logger`.

Last, what the round itself did (speech, steps started, refusals) becomes memories too. Each `decide` recalls the villager's memories first; pass `memory: { vectors, k }` to use memory vectors ([recall](../07-memory/02-recall.md)).

The result is a new world. The model failing never makes it throw.

### On a world that keeps moving: `runMindStepOn` (phase 13)

In the game, the world doesn't wait for the model: the worker ticks it every 100 ms while the calls are out ([worker bridge](../13-worker-bridge/01-worker-and-client.md)). A round that returned a world copied before its calls would undo every tick since. So the round itself is `runMindStepOn(ref, brain, options)`: it reads and writes the world through a `WorldRef` ([world-ref.ts](../../src/minds/world-ref.ts)), a handle with `get()` and `set()`. The thinking marks are written before the calls go out; after the wait, each answer is applied to `ref.get()`, the world as it is then, in one synchronous stretch, and written straight back. If the world moved on in a way the plan no longer fits, the usual pre-checks refuse the steps.

`runMindStep(world, …)` is now a thin wrapper: it gives `runMindStepOn` a private handle (`onPrivateWorld`) and returns the world it leaves. With nobody else changing the world, the two are the same round, so the harness's runs and replays are unchanged (the same mock run gives the same `hashWorld` before and after). The other async minds steps have the same pair: `runConversationStepOn`, `replyToPlayerOn`, `runClaimChecksOn`, `runReflectionsOn`, `runImportanceScoringOn` and `runBackgroundWorkOn`.

### Why the order is fixed

The calls finish whenever the model finishes them, but the answers are applied in **villager id order**, always. So the same answers always give the same world, however the calls happen to finish. A test makes the answers arrive in three different orders and checks the worlds are identical. This is what keeps a run reproducible ([replay](../04-brain/03-mock-and-replay.md)): another test runs a whole simulated day, writes the call log, replays it, and gets exactly the same world.

## The thinking state (spec 107)

A villager waiting on the model has `thinking: true` and `thinkingSince: <time>`. `dueThinkers` leaves them out, so they are never asked twice. `startThinking` and `finishThinking` ([thinking.ts](../../src/sim/thinking.ts)) set and clear the mark and add the events; asking twice, or finishing someone who was not thinking, throws (a bug in the caller). The invariant checker reports a villager who is `thinking` without a `thinkingSince`, or the reverse.

`onThinking(world)` is an option on `runMindStep`: it is called once everyone due has been marked and before any answer comes back. It is how a caller sees who is waiting: the worker uses it to send a `thinking` message straight away, so the game can show a `…` bubble ([worker bridge](../13-worker-bridge/01-worker-and-client.md)); a test uses it to check the marks.

If a game were saved while someone was mid-thought, the saved world would show them still thinking. The save system will need to clear that on load; it is noted in the tracker.

## Reading a decision: transcripts (spec 111)

`describeEvent` ([event-text guide](../03-actions/07-needs-and-event-text.md)) turns events into sentences. A `thought` that came from a decision is shown in full, on indented lines, to the neutral narrator (the transcript) and to the villager themselves; other villagers only see "Mara seemed lost in thought." Each planned step is marked **✓** (the world can do it) or **✗** with the reason.

Here are the first minutes of a real run of the minds against a scripted brain, with a few lines trimmed (the village at 06:00; Mara and Elda have been told to rest, Tom wants to visit the chapel):

```
Elda began to think.
Mara began to think.
Tom began to think.
Elda finished thinking.
Elda thought: "Nothing to do."
  Intent: rest
  Plan:
    ✓ wait 40 minutes, resting
Mara finished thinking.
Mara thought: "Nothing to do."
  Intent: rest
  Plan:
    ✓ wait 40 minutes, resting
Tom finished thinking.
Tom thought: "Time to see the chapel."
  Intent: visit the chapel
  Plan:
    ✓ walk to the chapel
    ✓ pick up candle
Tom said: "Good morning."
Tom set off for The Chapel (21 minutes).
Tom arrived at The Chapel.
Tom picked up the candle.
```

Half an hour later Mara plans the same visit, and the pre-check catches that Tom has taken the candle in the meantime:

```
Mara thought: "Time to see the chapel."
  Intent: visit the chapel
  Plan:
    ✓ walk to the chapel
    ✗ pick up candle (The candle isn't here.)
```

Notice that the ✓/✗ are the world's own verdicts, in its own words. They are also how to see what a model *wanted* but could not do.

## Where to see it

- The test [mind-run.test.ts](../../src/minds/mind-run.test.ts) runs 48 rounds (a day) and checks the world is sound after every one.
- The viewer's event list uses `describeEvent`, so decisions will show there once something calls `runMindStep`; nothing in the viewer does yet.

Runtime controls added in spec 330: optional `allowThink` filters otherwise due villagers, `memory.k` sets decision recall count, and `thinkGapMinutes` selects the empty-plan reschedule gap. Unspecified options preserve the existing behavior. The worker owns minimum time between decision starts outside WorldState.
