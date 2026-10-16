# The Mystery: Overview

Covers: specs 172–183 (the whole `11-mystery` phase). Last updated: 2026-10-16.

## In one paragraph

The village now has a **mystery**, written as data. A **seed** (`src/content/mysteries`) says what is true and false, who knows and hides what at the start, where things are, what each villager is set on, and the **solution**. `applyMysterySeed` merges it into a new world and refuses one whose needed clues could never reach the player. While the game runs, the **timeline** makes fixed things happen on certain days (the bishop's agent arrives on day 3), and the **director** watches the player's progress: if nothing has moved for two days, it exposes one clue a day **through the world** (a hidden thing comes to light, or a villager who knows something is given a reason to go where the player is), never through anyone's words. The player's **accusation** is judged by code against the solution; a final one ends the run, after which nobody thinks again and a code-built **ending summary** tells what happened. The culprit's prompts say she may deny what she hides, and that the guilt weighs on her.

## The first mystery: the stolen relic

The night before the newcomer arrives, the saint's relic vanishes from the chapel's locked reliquary. **Mara** took it, believing the chapel means to sell it to pay its debts, and hid it under the loose stone of the old well. **Tom** saw a lantern by the well at midnight but not who held it. **Elda** knows Mara argued with the bishop's agent. Everyone knows the chapel key never leaves Mara's belt. Tom's debt, and his being near the chapel that evening, point the wrong way.

To solve it, the player must name Mara **and** hold four facts: the lantern, the argument, the key, and where the relic is.

## The flow

```
 applyMysterySeed(world, STOLEN_RELIC)                                        [01]
        │   facts, secrets, starting knowledge, relic under the well (hidden),
        │   pinned goals, Mara's guilt note; refused if not solvable
        ▼
 villagers decide, talk, lie, as before (decision@6, turn@2, reply@2 carry the note)
        │
        ▼
 every tick:                                                                  [02]
        │   runTimeline     day 3 10:00: the bishop's agent arrives (a scene)
        │   recordProgress  required facts the player holds / 4, per day
        │   runDirector     stuck for 2 days, after day 2, from 07:00:
        │                   one nudge a day (reveal, approach, scene)
        ▼
 the player: accuse { npc, factIds }                                          [03]
        ├─ Mara + all 4 facts held  → solved   ─┐
        ├─ Mara, facts missing      → suspected │ (the game goes on)
        └─ anyone else              → wrong    ─┤
        │   everyone there remembers it (importance 9); wrong: −4 trust
        ▼                                       │
 world.outcome set ◀────────────────────────────┘  (or abandonMystery)
        │   nobody is due to think any more
        ▼
 endingSummary(world, names): the truth, the clues found, the lies that came out
```

## What each spec added

| Spec | What | Guide |
|---|---|---|
| 172 | The seed schema, and the mystery's world state | [01](01-the-seed.md) |
| 173 | `applyMysterySeed`, with invariants after | [01](01-the-seed.md) |
| 174 | The stolen relic seed | [01](01-the-seed.md) |
| 175 | Culprit guardrails: `will_lie`, a pinned goal, the guilt note (`decision@6`, `turn@2`, `reply@2`) | [01](01-the-seed.md) |
| 176 | `checkSolvable` | [01](01-the-seed.md) |
| 177 | Timeline events and the `scene` event | [02](02-timeline-and-director.md) |
| 178 | `mysteryProgress`, recorded daily | [02](02-timeline-and-director.md) |
| 179 | Stall detection | [02](02-timeline-and-director.md) |
| 180 | Nudges | [02](02-timeline-and-director.md) |
| 181 | Judging the accusation | [03](03-accusation-and-ending.md) |
| 182 | The village's reaction | [03](03-accusation-and-ending.md) |
| 183 | The outcome, the ending summary, no more thinking | [03](03-accusation-and-ending.md) |

## What is not built

- **Nothing applies the seed in a real run yet.** The harness (phase 12) should apply `STOLEN_RELIC` to every run and report progress, nudges and the outcome.
- **It all runs on scripted answers.** Whether a small model keeps Mara from confessing on day 1, and whether the clues flow, is measured by the harness and the phase 0 gate (spec 197).
- **No screen.** The accusation is a player command, and the ending is text.
- **The relic isn't marked final yet**, so its facts aren't protected (`ai-workflow-rules.md`); that waits for real-model runs.

## Every file

| File | What it holds |
|---|---|
| [sim/mystery/types.ts](../../src/sim/mystery/types.ts) | `MysterySeedSchema`, `TimelineEventSchema`, `NudgeSchema`, `MysteryState`, `Outcome`, `AccusationResult` |
| [sim/mystery/apply.ts](../../src/sim/mystery/apply.ts) | `applyMysterySeed`, `seedProblems` |
| [sim/mystery/solvable.ts](../../src/sim/mystery/solvable.ts) | `checkSolvable` |
| [sim/mystery/persona.ts](../../src/sim/mystery/persona.ts) | `personaNoteOf` |
| [sim/mystery/scene.ts](../../src/sim/mystery/scene.ts) | `playScene` |
| [sim/mystery/timeline.ts](../../src/sim/mystery/timeline.ts) | `runTimeline`, `dueTimelineEvents` |
| [sim/mystery/progress.ts](../../src/sim/mystery/progress.ts) | `mysteryProgress`, `recordProgress`, `progressOn` |
| [sim/director/config.ts](../../src/sim/director/config.ts) | `DIRECTOR_CONFIG` |
| [sim/director/stall.ts](../../src/sim/director/stall.ts) | `isStalled` |
| [sim/director/nudge.ts](../../src/sim/director/nudge.ts) | `nudge`, `possibleNudges`, `runDirector`, `expireDirectorPins`, `approachGoal` |
| [sim/mystery/accusation.ts](../../src/sim/mystery/accusation.ts) | `judgeAccusation`, `missingEvidence` |
| [sim/mystery/ending.ts](../../src/sim/mystery/ending.ts) | `endingSummary`, `abandonMystery` |
| [sim/mystery/test-support.ts](../../src/sim/mystery/test-support.ts) | `relicWorld`, `tinySeed`, `at`, for tests only |
| [content/mysteries/stolen-relic.ts](../../src/content/mysteries/stolen-relic.ts) | `STOLEN_RELIC` and its fact ids |
| [content/mysteries/index.ts](../../src/content/mysteries/index.ts) | `MYSTERIES` |
