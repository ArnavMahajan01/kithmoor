# The Referee: Overview

Covers: specs 112–119 (the whole `06-referee` phase). Last updated: 2026-10-25.

## In one paragraph

Most of what a villager plans, the world's rules can settle on their own: "pick up the rope" works if the rope is here and is refused if it isn't. But a model can also propose things the rules have no answer for: wade into the river to look for a ring, or use a prayer book on the altar. The **referee** is a second, narrow model question for those cases: *is this physically possible, and what would happen?* It is slow and costs a model call, so it is **rare** (only when rules cannot answer) and **capped** (six questions per villager per day). Its answer is still only a proposal: the code checks it before anything changes.

Think of it as a **line judge**: the rules handle every ordinary play; the judge is called onto the field only when a play happens that the rulebook doesn't cover, and the judge's call can move the ball only in the ways the rulebook allows (change a listed property of something within reach, or add ordinary steps).

## The flow

```
 a decision comes back, with a plan of named steps                            [05 NPC decisions]
        │
        ▼
 map the plan to actions, pre-check it against the rules                      mapPlan, precheckPlan
        │
        ├── every step understood and possible ──▶ no referee, plan is set
        ├── the rules clearly said no ("rope isn't here") ──▶ no referee, plan is cut there
        ▼
 a step the rules could not settle?  refereeTrigger                           [01]
        │
        ├── villager has no referee calls left today ──▶ "You can't quite manage that."
        ▼
 count the call in the world, ask the referee                                 referee()           [02]
        │   ├── it could not answer ──▶ "You can't quite manage that."
        ▼
 a verdict: possible, reason, up to 3 steps, up to 3 property changes, narration
        │
        ▼
 apply it, safely                                                             applyVerdict        [03]
   possible  → narration line, property changes (only things within reach), extra steps added to the plan
   not       → the refusal is recorded, and the villager remembers it
```

One round for everyone is still one call, `runMindStep` ([the mind loop](../05-npc-decisions/05-the-mind-loop.md)); it now does the steps above for each villager whose plan needs it, one villager at a time in id order so the world is reproducible.

## What is built

| Specs | What | Guide |
|---|---|---|
| 112 | `refereeTrigger`: when to ask; per-day call counts kept in the world | [01](01-when-to-ask.md) |
| 117 | The daily budget per villager (default 6) and what happens over it | [01](01-when-to-ask.md) |
| 113 | The reply format (`RefereeVerdictSchema`) | [02](02-asking-the-referee.md) |
| 114 | The prompt, `referee@1` | [02](02-asking-the-referee.md) |
| 115 | `referee(...)`: the call | [02](02-asking-the-referee.md) |
| 116 | `applyVerdict`: turning a verdict into changes safely; the `narrated` event and the `source` on property changes | [03](03-applying-the-verdict.md) |
| 119 | Refusals are flagged `memorable` so the memory phase can learn from them | [03](03-applying-the-verdict.md) |
| 118 | 22 test cases and `npm run eval:referee` | [04](04-trying-it-out.md) |

## What is *not* built, or not known

- **How good the referee is on a real model is only roughly known.** The first run of the eval against the small `qwen2.5:1.5b` agreed with 16 of 22 expected answers and never produced the property changes the cases expect. See [trying it out](04-trying-it-out.md). Nothing is tuned yet.
- **Memory** now exists ([07-memory](../07-memory/01-memories-and-observations.md)): every refusal becomes a `rejection` memory for the villager who tried.
- **Steps the referee adds are judged at the moment of the question.** The referee sees what is around the villager *now*, so a property change to something at a place the villager has not reached yet is ignored.
- **Distance priority** still does not exist: a referee call uses the priority of the decision, which is `far`.

## Files

| File | Holds |
|---|---|
| [minds/referee/trigger.ts](../../src/minds/referee/trigger.ts) | `refereeTrigger` |
| [minds/referee/budget.ts](../../src/minds/referee/budget.ts) | The daily limit and `refereeCallsLeft` |
| [minds/referee/schema.ts](../../src/minds/referee/schema.ts) | `RefereeVerdictSchema` |
| [minds/referee/request.ts](../../src/minds/referee/request.ts) | What is asked: intent, step, why rules couldn't settle it |
| [minds/prompts/referee.ts](../../src/minds/prompts/referee.ts) | `buildRefereePrompt` |
| [minds/referee/referee.ts](../../src/minds/referee/referee.ts) | `referee()` |
| [minds/referee/apply.ts](../../src/minds/referee/apply.ts) | `applyVerdict`, `verdictActions` |
| [sim/referee-calls.ts](../../src/sim/referee-calls.ts) | The call counts in the world |
| [tools/referee-eval/](../../tools/referee-eval) and [tools/fixtures/referee-cases.json](../../tools/fixtures/referee-cases.json) | The eval |

Safety spec 338 checks verdict text and nested proposed steps before applying them. A blocked verdict becomes a refusal with no steps/property changes or narration.
