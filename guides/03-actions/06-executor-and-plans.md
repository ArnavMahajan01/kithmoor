# The Executor, Plans, and Interruption

Covers: specs 066, 067, 068. Files: [executor.ts](../../src/sim/actions/executor.ts), [plan-state.ts](../../src/sim/actions/plan-state.ts), [plan.ts](../../src/sim/actions/plan.ts), [interrupt.ts](../../src/sim/actions/interrupt.ts); the tick that drives them is in [scheduler.ts](../../src/sim/scheduler.ts). Tests: [executor.test.ts](../../src/sim/actions/executor.test.ts), [plan.test.ts](../../src/sim/actions/plan.test.ts), [interrupt.test.ts](../../src/sim/actions/interrupt.test.ts). Last updated: 2026-10-14.

## The executor: one front door

Before this, each action had its own `execX` function. `performAction(world, actorId, action)` is the **one entry point**: give it any of the seven actions and it routes to the right one with an exhaustive `switch` (adding an action type without routing it won't compile).

```ts
const outcome = performAction(world, mara, { type: "pick_up", objectId: candle });
// outcome.world       the new world
// outcome.events      the events this added to the log
// outcome.rejection   null if it worked, otherwise why not
```

What it adds on top of the `exec…` functions:

- **A refusal is recorded.** If the world says no, an **`action_rejected`** event is added (with the action type and the rejection's message), so the villager can remember being refused. The world is otherwise unchanged, and the rejection is returned for code that wants to react.
- **Interruption.** After a successful action, villagers it should interrupt are interrupted (see below).
- **Conversations.** Then `settleConversations` starts, joins, or ends conversations to match: a villager saying something *to* another free villager starts one ([09-npc-conversations](../09-npc-conversations/01-starting-and-ending.md)).
- An actor that doesn't exist throws (a bug in the caller).

Plans use it for every step; the viewer's buttons do too.

## Plans: several actions at once

A villager (later: the model) proposes **a list of actions** in one go. That list is the villager's **plan**, stored on the villager (`NpcState.plan`) and capped at **5 steps** (`setPlan` keeps the first five).

### Running a plan

Plans run as the clock moves. In each `tick` the villagers who are **free** (not busy) and have steps left do their next step through `performAction`.

- A step that **takes time** (a walk, a pick up, a wait) leaves the villager busy, so the next step waits for a later tick.
- Steps that take **no time** (drop, give, an instant use) run one after another within the same tick.
- Plan steps start at the tick that notices the previous one finished. Run the clock in small steps if they must follow on at the exact minute.

Example, with Mara at the chapel: plan `[pick up the candle, walk to the square, drop the candle]`.

| Time | What happens |
|---|---|
| 06:01 tick | Pick up the candle (busy 1 minute) |
| 06:02 tick | She's free: set off for the square (8 minutes) |
| 06:10 tick | She arrives, is free: drop the candle (instant). The plan is empty |
| 06:10 | Her next think is set to "now" (`plan_finished`), so she is due as soon as she's free |

### Refusals and the end of a plan

- If the world **refuses** a step, the **rest of the plan is thrown away** (the refusal is already in the log from the executor).
- Whether a plan finishes or is cut short, the villager is set to **think again as soon as they are free**.
- While a plan is running, `dueThinkers` leaves the villager out: they don't think in the middle of their own plan.

## Interruption: breaking in

Some things should stop a villager and make them think. `shouldInterrupt(world, npcId, newEvents)` is true when, in the new events, someone **else**:

| Event | Counts if |
|---|---|
| `said` | it was said to this villager directly (`toId`) and where they are. Speech to everyone, or to someone else, does not count |
| `gave` | the villager is the recipient |
| `arrived` | the arriver is on the villager's `watchFor` list (empty for now) and arrived where the villager is |

A villager's own actions never interrupt them.

When a villager is interrupted (`interruptVillager`):

1. their **plan is cleared**;
2. a wait (or the minute after a pick up) is **cut short**, so they are free to think now;
3. they are set to **think straight away** (reason `interrupted`).

A **walk is not cancelled**: they keep walking and think when they arrive.

Where it is applied: `performAction` calls `applyInterruptions` after every successful action (so a line said *to* Tom, or a gift, interrupts him), and `tick` calls it for the arrivals it produces (for `watchFor`). A plain `execSay` called directly does **not** interrupt anyone; go through the executor.

## How a tick fits together now

```
tick(world, minutes)
  1. advance the clock
  2. change needs (hunger up, energy down or restored while sleeping)
  3. finish every action whose time is up, in finish order  (a walk ends with an `arrived` event)
  4. interrupt villagers those arrivals call for
  5. let each free villager with a plan do their next step(s)
  6. (dev builds) check the invariants
```

Details of steps 2 and 3 are in [needs and event text](07-needs-and-event-text.md) and [walking](02-walking.md).

## Where to see it

- Viewer: tick **Queue the button above as a plan step**, press action buttons to build a plan, then step the clock ([viewer guide](../dev-tools/viewer.md)).
- Demo: sections 13 and 14 ([demo guide](../dev-tools/demo.md)).
- Nothing chooses the plans yet: they are set by hand until the minds phase has a model propose them.
