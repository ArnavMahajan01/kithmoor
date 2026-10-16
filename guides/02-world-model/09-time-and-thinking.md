# Time, Thinking, and the Invariant Checker

Covers: specs 050, 051, 052, and what `tick` does since 056, 067, 068, and 070. Files: [scheduler.ts](../../src/sim/scheduler.ts), [think-schedule.ts](../../src/sim/think-schedule.ts), [invariants.ts](../../src/sim/invariants.ts). Tests: [scheduler.test.ts](../../src/sim/scheduler.test.ts), [think-schedule.test.ts](../../src/sim/think-schedule.test.ts), [invariants.test.ts](../../src/sim/invariants.test.ts). Also the `thinking` rule in `dueThinkers` and the new invariants (107, 112). Last updated: 2026-10-16.

## What it is for

Three small jobs that keep the simulation moving and honest:

1. **Move the clock forward** and free anyone whose action has finished (`tick`).
2. **Say who should think now** (`dueThinkers`) and **decide when each villager thinks next** (`scheduleNextThink`).
3. **Catch impossible states** (`checkInvariants`).

The scheduler **never calls a language model**. It only reports "these villagers are due". Whoever runs the game loop (later: the minds layer) decides what to do with that.

## `tick(world, minutes, options?)`

Advances the world's clock and returns a new world. Steps:

1. Compute the new time with `advanceTime` (negative or fractional minutes throw).
2. **Needs change**: every villager's hunger rises and energy falls (or is restored while sleeping), worked out from their state before anything finishes ([needs](../03-actions/07-needs-and-event-text.md)).
3. **Actions finish**: find every villager and the player whose `busyUntil` is now or earlier. They are handled **in the order they finished** (earliest first, ties by id) by `completeAction`:
   - a **walk** puts them at the destination, frees them, and emits an `arrived` event stamped with the minute the walk ended (not the tick's end time);
   - an actor who is busy with nothing recorded (after picking something up, saying something, using something, or waiting) is simply freed and set back to `"idle"`.
4. **Interruptions**: villagers that those arrivals should interrupt (someone they are watching for) are interrupted ([interruption](../03-actions/06-executor-and-plans.md)). Then conversations are kept in step (`settleConversations`): one ends if someone in it left or it has gone quiet for 30 minutes ([09-npc-conversations](../09-npc-conversations/01-starting-and-ending.md)).
5. **Plans**: each villager who is free and has a plan does their next step(s).
6. **The mystery** ([11-mystery](../11-mystery/02-timeline-and-director.md)), only once a seed is applied: due timeline events happen as scenes (`runTimeline`), today's progress is recorded (`recordProgress`), and the director takes back yesterday's goals and, if the player is stuck, makes a nudge (`runDirector`).
7. **Reflections**: a nightly reflection job is queued for each villager whose bedtime it is (`queueDueReflections`, see [reflection](../07-memory/03-reflection.md)). This only writes a job into the world; the model work happens elsewhere.
8. In a dev build or test, run `assertInvariants` on the result and throw if anything is wrong. `{ checkInvariants: false }` turns that off (the viewer uses this so a hand-broken world can still be stepped and inspected).

Walks emit `arrived`; plan steps emit whatever their actions do. See [walking](../03-actions/02-walking.md) and [executor and plans](../03-actions/06-executor-and-plans.md).

Cost: time O(A log A) for A actors (sorting the finishers), plus the events added, the plan steps run, and the invariant check in dev. The properties tested: deterministic; ticking 20 then 25 minutes equals ticking 45 (needs included); other villagers and the rest of the world are untouched apart from needs.

## `dueThinkers(world)`

Returns nobody once the run has an outcome (`world.outcome`, [11-mystery](../11-mystery/03-accusation-and-ending.md)). Otherwise, the ids of villagers who are **due**, **free**, and not in the middle of a plan:

- due: `nextThinkAt` is now or earlier, and
- free: not busy (`busyUntil` is `null` or already passed), and
- not running a plan: a villager carrying out their own plan does not think until it is over, and
- not `thinking`: a villager whose model call is still pending is not asked again ([the mind loop](../05-npc-decisions/05-the-mind-loop.md)), and
- not in a conversation (`inConversation` is null): the conversation's turns speak for them ([09-npc-conversations](../09-npc-conversations/00-overview.md)).

The result is **sorted by id**, so ties always come out in the same order (determinism). This matters: with three villagers due at once, "who goes first" must never depend on the order they were stored.

## `scheduleNextThink(world, npcId, reason)`

Sets when a villager is next due. The reason decides the gap, and **all gaps live in one config object**, `THINK_SCHEDULE.gapMinutes` ([think-schedule.ts](../../src/sim/think-schedule.ts)):

| Reason | Gap | When it's used |
|---|---|---|
| `thought` | **30 minutes** | The villager has just finished thinking: normal pace |
| `plan_finished` | 0 (now) | Their plan is done: think again right away |
| `spoken_to` | 0 (now) | Someone spoke to them: respond right away |
| `interrupted` | 0 (now) | Something important broke into what they were doing ([interruption](../03-actions/06-executor-and-plans.md)) |
| `conversation_ended` | 0 (now) | Their conversation ended: decide what to do next right away |

So a villager who was spoken to is due immediately, and on the next tick too (unless they're busy). Changing the pace means editing three numbers in one place. It throws a `RangeError` for an unknown villager.

A typical rhythm in the demo and viewer: everyone thinks → `thought` → nobody is due for 30 minutes → time passes → everyone is due again; meanwhile someone gets `spoken_to` → only they are due straight away.

No "think less often when far from the player" yet; that is the performance phase.

## The invariant checker: `checkInvariants(world)`

Returns a list of messages, one per violation. **An empty list means the world is sound.** It only reports; it never repairs. The rules:

| Rule | Example message |
|---|---|
| Every object has exactly one placement, and every placement belongs to an object | `obj:orphan has no placement` · `obj:ghost is placed but is not a known object` |
| No placement cycles | `placement cycle: obj:basket is inside obj:reliquary is inside obj:basket` |
| Placements point at real places, villagers, and containers; containers aren't over capacity | `obj:lantern is held by unknown npc:nobody` |
| Every actor is at a known location | `player is at unknown location loc:atlantis` |
| Each villager's state is stored under its own id | `villager npc:tom has a state with id npc:mara` |
| Nobody carries more than 6 | `npc:tom carries 7 items but the limit is 6` |
| Energy and hunger are numbers within 0–100; no plan has more than 5 steps, no villager more than 5 goals or 3 remembered intents; `fallbacks` is a whole number ≥ 0 | `npc:mara has energy -1, outside 0–100` · `npc:mara has a plan of 6 steps; the most is 5` · `npc:mara has 6 goals; the most is 5` |
| A villager is `thinking` exactly when `thinkingSince` is set | `npc:mara is thinking but thinkingSince disagrees` |
| Referee call counts are whole numbers ≥ 1, for real villagers, on days that have started ([referee guide](../06-referee/00-overview.md)) | `npc:mara has 0 referee calls on day 1; expected a whole number >= 1` |
| A walk in progress is consistent: the actor is busy, still where the walk began, and heading somewhere real | `npc:mara has a pending move but is not busy` · `npc:mara is mid-move from loc:cottage-mara but is at loc:square` · `npc:mara is moving to unknown location loc:atlantis` |
| Event times never go backwards | `event times go backwards: evt:1 at Day 1, 06:40 comes before evt:2 at Day 1, 06:39` |

It reuses `validatePlacements` and `missingPlacements` for the placement rules, counts carried items in one pass, and returns messages in a fixed order so the same broken world always gives the same list.

`assertInvariants(world)` is the throwing version: one error listing all the problems.

Where it runs:

- inside `tick` in dev builds and tests (so the moment something breaks, you know),
- in [invariants.test.ts](../../src/sim/invariants.test.ts), which builds a hand-broken world for each rule,
- on the viewer's **Invariants** panel after every action.
