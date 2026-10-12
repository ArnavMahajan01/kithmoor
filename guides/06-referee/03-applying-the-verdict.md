# Applying the Verdict, and Remembering Refusals

Covers: specs 116 and 119. Files: [referee/apply.ts](../../src/minds/referee/apply.ts), [decide/apply.ts](../../src/minds/decide/apply.ts), [events.ts](../../src/sim/events.ts), [event-text.ts](../../src/sim/event-text.ts), [actions/executor.ts](../../src/sim/actions/executor.ts). Tests beside each. Last updated: 2026-10-12.

A verdict is only a proposal. [applyVerdict](../../src/minds/referee/apply.ts) and [applyDecision](../05-npc-decisions/04-deciding-and-applying.md) turn it into changes, with limits.

## If the referee says yes

- **Steps.** The verdict's steps are mapped with `mapPlan` and pre-checked, exactly like a plan, as if they come after the steps already kept. Only the part that works is added, and the plan still holds five steps in all (a spoken line takes one).
- **Narration.** If there is a narration, a `narrated` event is added: a short sentence like "Mara climbs the bell tower", the same for everyone.
- **Property changes.** Each change is applied only if all of these hold, otherwise it is **ignored and reported** (a warning in the log from the mind loop):
  - the named thing exists (names are understood the same forgiving way as in plans);
  - the villager is **carrying it, or it is visible where they are**;
  - the value is the right kind for the property;
  - it would actually change something (setting `wet` on something already wet adds no event).

  A change that passes becomes a `property_changed` event with `source: "referee"` (events from use rules have no source), and the object's property is updated.
- **Never** creates or deletes anything, and never moves anyone except through the mapped steps. A test checks that the objects, placements, and villagers are untouched apart from properties.

## If the referee says no, or cannot answer

An `action_rejected` event is added with the referee's reason (or **"You can't quite manage that."** when it was not asked or could not answer). Any steps or changes in a "no" are ignored. The steps of the decision *before* the judged step are kept, and the steps *after* it are left out (shown in the transcript as "left until the judged step is done"): the villager will think again.

## In the transcript

The thought event's plan list shows the judged step: **✓ judged possible: <reason>** or **✗ <the referee's reason>**.

```
Mara thought: "I could see everything from above."
  Intent: climb the bell tower
  Plan:
    ✓ walk to the chapel
    ✓ walk to the bell tower (judged possible: A person can climb a bell tower.)
    ✗ wait 10 minutes (left until the judged step is done)
```

## Remembering refusals (spec 119)

Every `action_rejected` event now carries `memorable: true`: from the world's rules (`performAction`) and from the referee. The memory phase turns each one into a memory: a `rejection` for the villager who tried ("You could not pick something up: …") and an observation for anyone watching ([07-memory](../07-memory/01-memories-and-observations.md)). It is optional in the schema so older records without it still load.
