# Actions: Overview

Covers: specs 053–070, plus the 056b, 061b, and 070b viewer additions (the whole `03-actions` phase). Last updated: 2026-10-10.

## In one paragraph

Actions are the **only ways the world lets anything happen**: a villager can *want* anything, but to make it real it has to be one of a small, fixed set of physical things (walk, pick up, drop, give, say, use, wait). Each action is **checked** against the world's rules and then **carried out**, or the world says no and explains why in plain English. Nothing in this phase involves a language model yet; later, a model's plan will be turned into these actions, and the same rules will apply to it.

Think of it as the **rules of movement and handling in a board game**. The pieces and board already exist ([the world model](../02-world-model/00-overview.md)); this phase is "what moves are legal, how long do they take, and what happens when you make them".

## What is built so far

| Spec | What | Status |
|---|---|---|
| 053 | The seven action types and the shape of a result | Done |
| 054 | Reasons the world refuses, each with a message | Done |
| 055 | Walking: can the actor go there? | Done |
| 056 | Walking: set off, take time, arrive | Done |
| 056b | A **Walk to** button in the viewer, and a walking section in the demo | Done |
| 057 | Pick up | Done |
| 058 | Drop (on the ground or into a container) | Done |
| 059 | Give | Done |
| 060 | Say | Done |
| 061 | Wait | Done |
| 061b | Viewer buttons for all of these, and two more demo sections | Done |
| 062 | The use-rule type and its validation | Done |
| 063 | Matching a rule to an object and target | Done |
| 064 | Doing a use: effects, events, consuming, needs | Done |
| 065 | The 13 starter rules | Done |
| 066 | The executor: one entry point for all actions | Done |
| 067 | Plans: up to 5 queued actions | Done |
| 068 | Interruption | Done |
| 069 | Events as sentences | Done |
| 070 | Needs decay | Done |
| 070b | Viewer: use, plans, and readable events; three more demo sections | Done |

**All seven actions are real**: walk, pick up, drop, give, say, use, and wait. `performAction` is the one entry point that routes any of them ([executor and plans](06-executor-and-plans.md)), and a villager can queue up to five as a **plan**. What does *not* exist yet is anything that chooses actions: plans are set by hand (the viewer, the demo, tests) until a model proposes them in a later phase.

## The pattern every action follows

```
Action (data)  ──▶  check…(world, actor, …)  ──▶  exec…(world, actor, …)  ──▶  ActionResult
 "move_to chapel"     can they? returns a        does it: returns a new       either { world, events }
                      Result: yes (plus what     world and the events         or a Rejection
                      the run needs) or a        it added
                      Rejection
```

- **Check first, then execute.** The check function never changes anything. The execute function runs the check itself, so it can never act on a request the check would refuse.
- **Refusals are values, not errors.** A refused action returns a `Rejection` (`{ code, message }`). It is a normal outcome, and the message is something the villager can remember ("You are already at The Chapel.").
- **The world is never changed on a refusal.**
- **Actions that take time** make the actor *busy until a time*. Two flavours:
  - **The effect comes at the end** (walking): the actor's `pending` records what to do, and the clock's `tick` finishes it ([walking](02-walking.md)).
  - **The effect comes at once, then the actor is busy** (pick up, say, wait): nothing is pending; the busy time is just how long until they can act again, and the tick frees them ([handling things](03-handling-things.md), [speaking and waiting](04-speaking-and-waiting.md)).
- **Every action refuses with `busy`** if the actor is still doing something (speaking is the exception; see [speaking](04-speaking-and-waiting.md)).

## The files

All in [src/sim/actions/](../../../src/sim/actions/), each with a `.test.ts` beside it.

| File | Job | Guide |
|---|---|---|
| [types.ts](../../../src/sim/actions/types.ts) | `ActionSchema`, `Action`, `ActionResult` | [01](01-actions-and-rejections.md) |
| [rejection.ts](../../../src/sim/actions/rejection.ts) | `Rejection`, the codes, the message for each | [01](01-actions-and-rejections.md) |
| [move-to.ts](../../../src/sim/actions/move-to.ts) | `checkMoveTo`, `execMoveTo`, `completeMoveTo` | [02](02-walking.md) |
| [pick-up.ts](../../../src/sim/actions/pick-up.ts) | `checkPickUp`, `execPickUp` | [03](03-handling-things.md) |
| [drop.ts](../../../src/sim/actions/drop.ts) | `checkDrop`, `execDrop` | [03](03-handling-things.md) |
| [give.ts](../../../src/sim/actions/give.ts) | `checkGive`, `execGive` | [03](03-handling-things.md) |
| [say.ts](../../../src/sim/actions/say.ts) | `execSay` (no check: always allowed) | [04](04-speaking-and-waiting.md) |
| [wait.ts](../../../src/sim/actions/wait.ts) | `execWait` | [04](04-speaking-and-waiting.md) |
| [use-rules.ts](../../../src/sim/actions/use-rules.ts), [use-match.ts](../../../src/sim/actions/use-match.ts), [use.ts](../../../src/sim/actions/use.ts) | The use rule type, matching, and `checkUse` / `execUse` | [05](05-using-things.md) |
| [executor.ts](../../../src/sim/actions/executor.ts) | `performAction` | [06](06-executor-and-plans.md) |
| [plan-state.ts](../../../src/sim/actions/plan-state.ts), [plan.ts](../../../src/sim/actions/plan.ts) | `setPlan`, `advancePlan`, `advancePlans` | [06](06-executor-and-plans.md) |
| [interrupt.ts](../../../src/sim/actions/interrupt.ts) | `shouldInterrupt`, `interruptVillager`, `applyInterruptions` | [06](06-executor-and-plans.md) |
| [complete.ts](../../../src/sim/actions/complete.ts) | `completeAction`: finish whatever an actor was doing | [02](02-walking.md) |
| [common.ts](../../../src/sim/actions/common.ts) | Shared helpers: `updateActor`, `requireActor`, `emit`, `checkCanAct`, `startBusy`, `thingPhrase`, `clipText`, `ACTION_MINUTES` | [02](02-walking.md) |

Also outside this folder: the actor state gained `pending` ([actors.ts](../../../src/sim/actors.ts)) and the villager state gained `plan` and `watchFor` ([npc-state.ts](../../../src/sim/npc-state.ts)); `tick` now changes needs, finishes actions, applies interruptions, and runs plans ([scheduler.ts](../../../src/sim/scheduler.ts)); needs are in [needs.ts](../../../src/sim/needs.ts); events become sentences in [event-text.ts](../../../src/sim/event-text.ts); and the invariant checker knows about all of it ([invariants.ts](../../../src/sim/invariants.ts)).

## See it working

- **Viewer:** `npm run viewer`, select a villager, and use **Walk to**, **Pick up**, **Drop**, **Give**, **Use**, **Say**, or **Wait**, optionally queuing them as a plan. A refusal shows the world's message ([viewer guide](../dev-tools/viewer.md)).
- **Demo:** `npm run demo`, sections 10 to 15 ([demo guide](../dev-tools/demo.md)).
