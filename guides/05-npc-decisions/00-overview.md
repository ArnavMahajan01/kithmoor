# NPC Decisions: Overview

Covers: specs 093–111 (the whole `05-npc-decisions` phase). Last updated: 2026-10-12.

## In one paragraph

This is where a villager finally **decides what to do**. When a villager is due to think, the game writes them a short prompt (who they are, what they want, what they can see), asks the model what they do next, and gets back a small piece of JSON: a private thought, an intent, maybe something to say aloud, and a plan of up to five steps. But a model's words are only a *proposal*. This phase turns the words into things the world understands (names into ids), checks each step against the world's own rules, keeps the part that can really happen, and records the rest in the transcript. If the model fails, the villager does something simple and the world carries on.

Think of it as a **translator and gatekeeper** between an imaginative actor (the model) and the stage (the simulation). The actor may suggest anything. The translator turns "pick up the rope" into the right object. The gatekeeper says "yes, that can be done" or "no, the rope isn't here". Only what passes the gate is ever carried out, so a model can never put the world into an impossible state ([architecture](../../context/architecture-context.md), invariants 2 and 3).

## The flow for one villager

```
 the clock says: Mara is due to think                          sim: dueThinkers
        │
        ▼
 perceive what is around her, mark the speech as heard         sim: perceive, markPerceived
 mark her "thinking" (a think_started event)                   sim: startThinking
        │
        ▼
 build the prompt: persona, goals, perception, world rules     minds: buildDecisionPrompt        [02]
 ask the brain, which checks the reply against DecisionSchema  brain: think (phase 04)           [01]
        │
        ├── no usable answer ──▶ fallback: wait 20 minutes, or sleep at home at night            [04]
        ▼
 names → ids (rope → obj:rope)                                 minds: mapPlan, resolve-names      [03]
 try the plan on a throwaway copy of the world                 minds: precheckPlan                [03]
        │
        ▼
 keep the part that can work, set it as her plan               minds: applyDecision               [04]
 record the thought, intent, and each step (✓ / ✗) as an event
        │
        ▼
 later ticks of the clock carry the plan out                   sim: tick, advancePlans
```

The whole round, for every due villager, is one call: `runMindStep` ([the mind loop](05-the-mind-loop.md)).

## What is built

| Specs | What | Guide |
|---|---|---|
| 093 | The decision format (`DecisionSchema`, `ProposedStep`) | [01](01-the-decision.md) |
| 094–099 | The prompt: helpers (`block`, `quotePlayerText`), the persona, world-rules, perception, and goals blocks, and the decision prompt with a token budget | [02](02-building-the-prompt.md) |
| 100–102 | Turning names into ids, mapping a plan to actions, pre-checking it | [03](03-names-to-actions.md) |
| 103–105 | Asking (`decide`), applying (`applyDecision`), and the fallback | [04](04-deciding-and-applying.md) |
| 106, 107 | The mind loop and the thinking state | [05](05-the-mind-loop.md) |
| 108, 109 | Routine hints and sleeping at night | [02](02-building-the-prompt.md), [04](04-deciding-and-applying.md) |
| 110 | The repeat guard | [04](04-deciding-and-applying.md) |
| 111 | Readable decision transcripts | [05](05-the-mind-loop.md) |

Several of these changed code in `src/sim` too (new villager fields, two events, a routine on the profile, aliases on places and objects). Those are described in the [world-model guides](../02-world-model/00-overview.md), which were updated in place.

## What is *not* built

- **The referee is a separate phase** ([06-referee](../06-referee/00-overview.md)). In this phase a step the code cannot map is left out and recorded as ✗; the referee phase lets a referee judge such steps.
- **Memory.** Built in the next phase: see [07-memory](../07-memory/00-overview.md). The decision prompt now recalls memories and feelings about the people present.
- **Distance priority.** Every decision is asked at `far` priority.
- **Connection to a game or the harness.** `runMindStep` works, and a test runs a whole day with it, but there is no command that runs it yet (the harness is phase 12).
- **Nothing has been tried with a real model.** All of it is tested with a scripted brain. Whether a small model writes good decisions from these prompts is not known yet; that is what the harness will measure.

## The files

Under [src/minds/](../../src/minds), each with a `.test.ts` beside it.

| File | Job | Guide |
|---|---|---|
| [cast.ts](../../src/minds/cast.ts) | `Cast`: the villagers' fixed profiles, handed to the minds alongside the world | [04](04-deciding-and-applying.md) |
| [decide/schema.ts](../../src/minds/decide/schema.ts) | `DecisionSchema`, `ProposedStepSchema` | [01](01-the-decision.md) |
| [prompts/helpers.ts](../../src/minds/prompts/helpers.ts) | `block`, `joinBlocks`, `quotePlayerText` | [02](02-building-the-prompt.md) |
| [prompts/blocks/](../../src/minds/prompts/blocks) | `personaBlock`, `worldRulesBlock`, `perceptionBlock`, `goalsBlock` | [02](02-building-the-prompt.md) |
| [prompts/decision.ts](../../src/minds/prompts/decision.ts) | `PROMPT_VERSION`, `buildDecisionPrompt` | [02](02-building-the-prompt.md) |
| [resolve-names.ts](../../src/minds/resolve-names.ts) | `resolveObject`, `resolveActor`, `resolveLocation` | [03](03-names-to-actions.md) |
| [decide/map-plan.ts](../../src/minds/decide/map-plan.ts) | `mapPlan`, `buildNameBook`, `describeProposedStep` | [03](03-names-to-actions.md) |
| [decide/precheck.ts](../../src/minds/decide/precheck.ts) | `precheckPlan` | [03](03-names-to-actions.md) |
| [decide/decide.ts](../../src/minds/decide/decide.ts) | `decide` | [04](04-deciding-and-applying.md) |
| [decide/apply.ts](../../src/minds/decide/apply.ts) | `applyDecision` | [04](04-deciding-and-applying.md) |
| [decide/fallback.ts](../../src/minds/decide/fallback.ts) | `applyFallback`, `minutesUntilDawn` | [04](04-deciding-and-applying.md) |
| [decide/repeat-guard.ts](../../src/minds/decide/repeat-guard.ts) | `isRepeating`, `rememberIntent` | [04](04-deciding-and-applying.md) |
| [mind-loop.ts](../../src/minds/mind-loop.ts) | `runMindStep` | [05](05-the-mind-loop.md) |

And in the sim: [thinking.ts](../../src/sim/thinking.ts) (`startThinking`, `finishThinking`), [routine.ts](../../src/sim/routine.ts) (`currentRoutine`), plus changes to [events.ts](../../src/sim/events.ts), [event-text.ts](../../src/sim/event-text.ts), [npc-state.ts](../../src/sim/npc-state.ts), [npc-profile.ts](../../src/sim/npc-profile.ts), [scheduler.ts](../../src/sim/scheduler.ts), and [invariants.ts](../../src/sim/invariants.ts).

## See it working

There is no command yet. The best tour is the test [mind-run.test.ts](../../src/minds/mind-run.test.ts): it runs the real minds for a whole day against a scripted brain, checks the world stays sound at every step, and replays the call log to get the identical world. [The mind loop guide](05-the-mind-loop.md) shows a few minutes of its transcript.
