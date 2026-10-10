# World Model: Overview

Covers: specs 025–052e (the whole `02-world-model` phase, plus the `052b`–`052e` additions). Last updated: 2026-10-10.

## In one paragraph

The world model is the **data and rules of the village**: what exists (places, objects, villagers), where everything is, what time it is, what has happened, what each villager can see and hear, and when each villager should think next. It contains **no language model** and **no graphics**. It is plain TypeScript that can run in a terminal, and the same starting world with the same seed always behaves the same way. Everything later (actions, memory, the language-model "brain", the game screen) is built on top of it.

Think of it as the **rulebook and the game board** of a board game, before anyone has started playing. The board (the village), the pieces (villagers and objects), the clock, and the "what can a player see from where they sit" rule all exist. The moves (walking, picking things up, talking) are the next phase.

## The big picture

```
 src/content  (DATA)                src/sim  (RULES, no model, no screen)                    readers
┌──────────────────────┐     ┌───────────────────────────────────────────────────┐   ┌──────────────────┐
│ 10 places + paths    │     │                                                   │   │ npm run demo     │
│ 15 objects + where   │ ──▶ │  createWorld ──▶  WorldState  (one plain value)    │ ─▶│ npm run viewer   │
│ 3 villagers          │     │                      │                            │   │ tests            │
└──────────────────────┘     │     functions that take a world and return a      │   │ (later) minds,   │
        validated by          │     NEW world:  tick · scheduleNextThink ·        │   │ game, harness    │
        Zod schemas           │     appendEvent · markPerceived                   │   └──────────────────┘
        that live in sim      │                                                   │
                              │     functions that only READ a world:             │
                              │     perceive · findRoute · inventoryOf ·          │
                              │     locationOf · checkInvariants                  │
                              └───────────────────────────────────────────────────┘
```

Two rules hold everywhere:

1. **Content is data, rules are code.** Adding a place or a villager means editing a data file, not writing new logic.
2. **A function never changes the world it is given.** It returns a new one. That makes runs repeatable and makes it safe to hand a world to a viewer.

## The ten areas

| # | Area | What it answers | Main files in `src/sim/` | Method in one line | Guide |
|---|---|---|---|---|---|
| 1 | Clock | What time is it? What part of the day? | `clock.ts` | Everything becomes "total minutes since Day 1 00:00", so maths is plain addition | [02](02-clock.md) |
| 2 | Locations | Which places exist and how are they joined? | `locations.ts` | A graph stored as a sorted neighbour list per place | [03](03-locations-and-pathing.md) |
| 3 | Pathfinding | What is the shortest way from A to B? | `pathing.ts` | Dijkstra's algorithm with a small priority queue | [03](03-locations-and-pathing.md) |
| 4 | Objects | What things exist and what are they like? | `objects.ts`, `properties.ts` | Tags plus a **closed list** of properties, checked by Zod | [04](04-objects-and-placement.md) |
| 5 | Placement | Where is each thing? What's inside what? | `placement.ts`, `inventory.ts` | One record is the only truth; inventories are *derived* from it | [04](04-objects-and-placement.md), [05](05-villagers.md) |
| 6 | Villagers | Who are they, and what are they like right now? | `actors.ts`, `npc-profile.ts`, `npc-state.ts` | Fixed personality (content) kept apart from changing state | [05](05-villagers.md) |
| 7 | World state | What is the whole simulation? | `world.ts`, `snapshot.ts` | One plain-JSON value, built from content and a seed | [06](06-world-state.md) |
| 8 | Events | What has happened? | `events.ts`, `event-log.ts` | Typed events in a capped, time-ordered log with binary-search queries | [07](07-events.md) |
| 9 | Perception | What can a villager see and hear right now? | `perception.ts`, `perception-text.ts` | Walk the room's containers; a cursor makes speech heard once | [08](08-perception.md) |
| 10 | Time and thinking | Advance time; who should think now? | `scheduler.ts`, `think-schedule.ts`, `invariants.ts` | Due times per villager; a checker that reports impossible states | [09](09-time-and-thinking.md) |

## A worked example: Tom says hello to Mara

This follows one small thing through the code, using the real function names. (Tom and Mara are moved by hand here to keep the example short. Walking now exists, so they could also walk there; see the [walking guide](../03-actions/02-walking.md).)

1. **The world exists.** `createWorld` ([world.ts](../../../src/sim/world.ts)) built it from the content files at Day 1, 06:00. Mara is in her cottage, Tom in his.
2. **Both are placed at the chapel.** Their `location` is changed on a copy of the world (`moveVillager` in the viewer's [dev-actions.ts](../../../tools/viewer/dev-actions.ts)).
3. **Tom speaks.** `appendEvent` ([event-log.ts](../../../src/sim/event-log.ts)) adds a `said` event ("Morning, Mara.") at the chapel, gives it the id `evt:1`, and returns a new world.
4. **Mara looks.** `perceive` ([perception.ts](../../../src/sim/perception.ts)) works out what is in the room (candle, prayer book, reliquary; the relic is hidden inside the locked reliquary), who else is there (Tom), what she carries (the chapel key), and which `said` events at the chapel she has not heard yet.
5. **It becomes text.** `renderPerception` ([perception-text.ts](../../../src/sim/perception-text.ts)) writes it for a future prompt:
   ```
   Time: Day 1, 06:00 (dawn)
   Place: The Chapel
   Here with you: Tom
   You see: Candle, Prayer Book, Reliquary
   You carry: Chapel Key
   You heard:
   - Tom said "Morning, Mara."
   ```
6. **She is marked as having heard it.** `markPerceived` stores "Mara has covered events up to `evt:1`", so the next look shows `You heard: nothing`.
7. **Time passes.** `tick` ([scheduler.ts](../../../src/sim/scheduler.ts)) moves the clock and finishes any walk whose time is up; `dueThinkers` says who is due to think; `scheduleNextThink` sets when each villager thinks again.
8. **Checks run.** After each tick in a dev build, `assertInvariants` ([invariants.ts](../../../src/sim/invariants.ts)) makes sure nothing impossible happened.

## What is *not* built yet

- **Anything that chooses actions on its own.** All seven actions exist (see the [actions guide](../03-actions/00-overview.md)), and a villager can run a plan of up to five, but plans are set by hand until a model proposes them. Nothing in the world changes by itself except the clock (and needs) and actions in progress.
- **Memory, knowledge, and the mystery**: later phases.
- **The language model ("brain") and the villagers' actual thinking**: later phases. The world model only says *who is due to think* and *what they perceive*.
- **The real game screen**: much later. The dev viewer is a temporary stand-in.

## How to explore it yourself

| Command | What it does |
|---|---|
| `npm run viewer` | Opens a browser page with a map you can click and step through time ([guide](../dev-tools/viewer.md)) |
| `npm run demo` | Prints a scripted walkthrough in the terminal ([guide](../dev-tools/demo.md)) |
| `npm test` | Runs all 725 tests (54 files) |
| `npm run check` | Typecheck, lint, and tests together |

## By the numbers

About 3,100 lines of rules in `src/sim` (including the actions), 300 in `src/shared`, 440 lines of content in `src/content`, 1,300 in `tools/`, and roughly 8,000 lines of tests next to them. Each finished spec has a record in [`context/progress/`](../../progress/).

## Where to read next

- **New to the ideas?** [01-core-ideas.md](01-core-ideas.md) explains the methods in plain language.
- **Looking for a specific function?** [12-file-map-and-glossary.md](12-file-map-and-glossary.md).
- **Want to see the actual village?** [10-starter-content.md](10-starter-content.md).
