# When to Ask, and How Often

Covers: specs 112 and 117. Files: [trigger.ts](../../src/minds/referee/trigger.ts), [budget.ts](../../src/minds/referee/budget.ts), [referee-calls.ts](../../src/sim/referee-calls.ts). Tests beside each, and [mind-referee.test.ts](../../src/minds/mind-referee.test.ts). Last updated: 2026-10-11.

## When the referee is asked (spec 112)

After a decision comes back, its plan is mapped to actions (`mapPlan`) and pre-checked on a throwaway copy of the world (`precheckPlan`); see [names to actions](../05-npc-decisions/03-names-to-actions.md). `refereeTrigger(plan, mapped, checked)` then looks at the outcome:

| What happened to the plan | Ask the referee? |
|---|---|
| Every step was understood and passed the pre-check | **No, never** |
| The world's rules refused a step for a clear reason ("The rope isn't here.", hands full, too heavy…) | **No.** The rules gave the answer, and the plan was cut at that step |
| A step used words the code did not understand (a place or thing it doesn't know) | **Yes**, about the first such step (`unmapped`) |
| A `use` was understood but no use rule says what happens ("Nothing happens.") | **Yes**, about that step (`no_rule`) |

When the answer is yes, it returns the step to judge, its position in the plan, which of the two reasons applies, and the code's own explanation (`problem`). When two things apply, the earlier step wins: a `use` with no rule at step 2 is chosen over an unknown place at step 3.

Two edge cases to know about:

- An unknown name on a step *after* a clear refusal is ignored: the plan stopped at the refusal.
- An empty `say` step counts as "not understood", so it would ask the referee. That is rare, and the referee can simply say it isn't possible.

`refereeTrigger` is a pure function. It asks no model, changes nothing, and counts nothing.

## Counting the calls (spec 112)

How often the referee is asked is kept in the world, so it is saved with it. It is a small record, calls by day and then by villager:

```
refereeCalls: { "1": { "npc:mara": 2, "npc:tom": 1 }, "2": { "npc:mara": 1 } }
```

(The day is text because JSON keys are text.) Three small functions in [referee-calls.ts](../../src/sim/referee-calls.ts): `recordRefereeCall(world, npcId)` (a new world with one more call counted today), `refereeCallsFor(world, day, npcId)`, and `refereeCallsOn(world, day)` (everyone, that day). The spec said "world counters", but the `counters` field holds only the id numbers handed out (`evt:7`), so this is its own field. The invariant checker rejects a count that isn't a whole number of at least 1, a villager who doesn't exist, or a day that hasn't started.

## The daily budget (spec 117)

Every referee call is a model call, so each villager gets a few a day: `maxRefereeCallsPerNpcPerDay`, **6** by default ([budget.ts](../../src/minds/referee/budget.ts)). Pass `{ referee: { maxRefereeCallsPerNpcPerDay: 2 } }` to `runMindStep` to change it; `0` turns the referee off. `refereeCallsLeft(world, npcId, config)` is the limit minus today's calls.

- **Resetting is free.** Counts are stored per day, so a new day simply has no entry yet; there is no reset code to forget. A test steps the clock past midnight and sees the budget whole again.
- **Over budget.** The referee is not asked. The step is refused like any the villager can't manage: an `action_rejected` event with the message **"You can't quite manage that."**, and the thought's transcript shows the step as ✗ with that reason.
- **A call is counted when it is made**, whether or not it works. A call that times out still cost a model call.
- Only a per-villager limit exists. There is no limit across the whole village yet.
